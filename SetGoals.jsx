import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { clearAuth, getToken } from "../constants/auth.js";
import Sidebar from "../components/Dashboard/Sidebar";
import UserNavbar from "../components/Dashboard/UserNavbar";

const API = "http://localhost:5000/api";
const CATEGORIES = ["Food","Transport","Shopping","Health","Education","Entertainment","Savings","Travel","Rent","Other"];

export default function SetGoals() {
  const navigate = useNavigate();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title:"", category:"Food", targetAmount:"", currentAmount:"", deadline:"" });
  const token = getToken();
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  const handleLogout = async () => {
    try {
      await axios.post("http://localhost:5000/api/logout", {}, { withCredentials: true });
      toast("You have logged out successfully", { type: "success", autoClose: 1500 });
    } finally { clearAuth(); navigate("/"); }
  };

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/goals`, { headers: authHeader, withCredentials: true });
      setGoals(Array.isArray(res.data) ? res.data : res.data?.goals || []);
    } catch { setGoals([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchGoals(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.targetAmount) { toast("Please fill required fields", {type:"error"}); return; }
    setSubmitting(true);
    try {
      await axios.post(`${API}/goals`, { title:form.title, category:form.category, targetAmount:Number(form.targetAmount), currentAmount:Number(form.currentAmount)||0, deadline:form.deadline }, { headers:authHeader, withCredentials:true });
      toast("Goal created!", {type:"success", autoClose:1500});
      setForm({title:"",category:"Food",targetAmount:"",currentAmount:"",deadline:""});
      setShowForm(false);
      fetchGoals();
    } catch(err) { toast(err?.response?.data?.message||"Failed to create goal", {type:"error"}); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/goals/${id}`, { headers:authHeader, withCredentials:true });
      toast("Goal deleted", {type:"success", autoClose:1000});
      fetchGoals();
    } catch { toast("Failed to delete", {type:"error"}); }
  };

  const getProgress = (cur,tar) => !tar||tar===0 ? 0 : Math.min(100,Math.round((cur/tar)*100));
  const totalGoals = goals.length;
  const completed = goals.filter(g=>g.currentAmount>=g.targetAmount).length;
  const totalSaved = goals.reduce((s,g)=>s+(g.currentAmount||0),0);
  const totalTarget = goals.reduce((s,g)=>s+(g.targetAmount||0),0);

  return (
    <div className="min-h-screen bg-[#dce7d7] text-gray-800 font-sans flex flex-col overflow-hidden">
      <UserNavbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 bg-white relative overflow-y-auto pb-20 ml-64 pt-16">
          <div className="p-10 max-w-[1100px]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-4xl font-bold text-gray-800">Set Goals</h1>
                <p className="text-gray-500 text-sm mt-1">Track your financial goals and stay on target</p>
              </div>
              <button onClick={()=>setShowForm(!showForm)}
                className="flex items-center gap-2 bg-[#3B5A3B] hover:bg-[#2e472e] text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors">
                <span className="text-lg leading-none">+</span>{showForm?"Cancel":"New Goal"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                {label:"Total Goals", value:totalGoals, sub:`${completed} completed`},
                {label:"Total Saved", value:`Rs. ${totalSaved.toLocaleString()}`, sub:"across all goals"},
                {label:"Total Target", value:`Rs. ${totalTarget.toLocaleString()}`, sub:`${totalTarget>0?getProgress(totalSaved,totalTarget):0}% overall`},
              ].map(c=>(
                <div key={c.label} className="bg-[#f0f7f0] rounded-xl p-5 border border-green-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{c.label}</p>
                  <p className="text-3xl font-bold text-[#3B5A3B]">{c.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{c.sub}</p>
                </div>
              ))}
            </div>

            {showForm && (
              <div className="bg-[#f0f7f0] rounded-xl border border-green-100 p-6 mb-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Create New Goal</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Goal Title *</label>
                    <input type="text" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Save for vacation"
                      className="w-full p-3 rounded-lg bg-white border border-green-100 focus:border-[#3B5A3B] focus:outline-none" required/>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}
                      className="w-full p-3 rounded-lg bg-white border border-green-100 focus:border-[#3B5A3B] focus:outline-none">
                      {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Deadline</label>
                    <input type="date" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})}
                      className="w-full p-3 rounded-lg bg-white border border-green-100 focus:border-[#3B5A3B] focus:outline-none"/>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Target Amount (Rs.) *</label>
                    <input type="number" value={form.targetAmount} onChange={e=>setForm({...form,targetAmount:e.target.value})} placeholder="50000" min="0"
                      className="w-full p-3 rounded-lg bg-white border border-green-100 focus:border-[#3B5A3B] focus:outline-none" required/>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Already Saved (Rs.)</label>
                    <input type="number" value={form.currentAmount} onChange={e=>setForm({...form,currentAmount:e.target.value})} placeholder="0" min="0"
                      className="w-full p-3 rounded-lg bg-white border border-green-100 focus:border-[#3B5A3B] focus:outline-none"/>
                  </div>
                  <div className="sm:col-span-2 flex gap-3 justify-end">
                    <button type="button" onClick={()=>setShowForm(false)} className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 text-sm">Cancel</button>
                    <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-lg bg-[#3B5A3B] hover:bg-[#2e472e] text-white font-semibold text-sm">
                      {submitting?"Saving...":"Save Goal"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-[#3B5A3B] border-t-transparent rounded-full animate-spin"/></div>
            ) : goals.length===0 ? (
              <div className="bg-[#f0f7f0] rounded-xl border border-green-100 p-16 text-center">
                <div className="text-5xl mb-4"></div>
                <h3 className="text-lg font-bold text-gray-700 mb-2">No goals yet</h3>
                <p className="text-gray-400 text-sm mb-5">Create your first financial goal to start tracking your progress.</p>
                <button onClick={()=>setShowForm(true)} className="bg-[#3B5A3B] text-white px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-[#2e472e]">+ Create Goal</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {goals.map(goal=>{
                  const prog = getProgress(goal.currentAmount||0, goal.targetAmount||0);
                  const remaining = Math.max(0,(goal.targetAmount||0)-(goal.currentAmount||0));
                  const deadline = goal.deadline ? new Date(goal.deadline).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) : null;
                  return (
                    <div key={goal._id} className="bg-[#f0f7f0] rounded-xl border border-green-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-xs font-medium text-[#3B5A3B] bg-white px-2 py-0.5 rounded-full border border-green-100">{goal.category||"General"}</span>
                          <h3 className="font-bold text-gray-800 mt-2 text-base">{goal.title}</h3>
                        </div>
                        <button onClick={()=>handleDelete(goal._id)} className="text-gray-300 hover:text-red-400 text-xl leading-none ml-2">×</button>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                          <span>Progress</span><span className="font-semibold text-[#3B5A3B]">{prog}%</span>
                        </div>
                        <div className="h-2.5 bg-white rounded-full overflow-hidden border border-green-100">
                          <div className="h-full rounded-full transition-all duration-500" style={{width:`${prog}%`,backgroundColor:prog>=100?"#16a34a":prog>=60?"#3B5A3B":"#86a892"}}/>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white rounded-lg p-3 border border-green-50">
                          <p className="text-xs text-gray-400">Saved</p>
                          <p className="font-bold text-[#3B5A3B] text-sm">Rs. {(goal.currentAmount||0).toLocaleString()}</p>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-green-50">
                          <p className="text-xs text-gray-400">Target</p>
                          <p className="font-bold text-gray-700 text-sm">Rs. {(goal.targetAmount||0).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-green-100">
                        {prog>=100 ? <span className="text-green-600 font-semibold">✓ Completed!</span> : <span>Rs. {remaining.toLocaleString()} remaining</span>}
                        {deadline && <span>Due {deadline}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { clearAuth, getToken } from "../constants/auth.js";
import Sidebar from "../components/Dashboard/Sidebar";
import UserNavbar from "../components/Dashboard/UserNavbar";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer
} from "recharts";

const API = "http://localhost:5000/api";
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const COLORS = ["#3B5A3B","#86a892","#16a34a","#4ade80","#166534","#d1fae5","#bbf7d0","#065f46"];

export default function Report() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const token = getToken();
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  const handleLogout = async () => {
    try {
      await axios.post("http://localhost:5000/api/logout", {}, { withCredentials: true });
      toast("You have logged out successfully", { type: "success", autoClose: 1500 });
    } finally {
      clearAuth();
      navigate("/");
    }
  };

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API}/viewexpenses`, { headers: authHeader, withCredentials: true });
        const data = Array.isArray(res.data) ? res.data : res.data?.expenses || res.data?.data || [];
        setExpenses(data);
      } catch { setExpenses([]); }
      finally { setLoading(false); }
    };
    fetchExpenses();
  }, []);

  const monthlyData = MONTHS.map((month, i) => {
    const inc = expenses.filter(e => { const d = new Date(e.date || e.createdAt); return d.getMonth() === i && d.getFullYear() === selectedYear && e.type === "Income"; });
    const exp = expenses.filter(e => { const d = new Date(e.date || e.createdAt); return d.getMonth() === i && d.getFullYear() === selectedYear && e.type === "Expense"; });
    return { month, Income: inc.reduce((s,e) => s+(e.amount||0),0), Expense: exp.reduce((s,e) => s+(e.amount||0),0) };
  });

  const yearExpenses = expenses.filter(e => { const d = new Date(e.date||e.createdAt); return d.getFullYear()===selectedYear && e.type==="Expense"; });
  const categoryMap = {};
  yearExpenses.forEach(e => { const c = e.category||"Other"; categoryMap[c]=(categoryMap[c]||0)+(e.amount||0); });
  const categoryData = Object.entries(categoryMap).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);

  const totalIncome = monthlyData.reduce((s,m)=>s+m.Income,0);
  const totalExpense = monthlyData.reduce((s,m)=>s+m.Expense,0);
  const netBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netBalance/totalIncome)*100) : 0;
  const bestMonth = [...monthlyData].sort((a,b)=>(b.Income-b.Expense)-(a.Income-a.Expense))[0];
  const worstMonth = [...monthlyData].sort((a,b)=>b.Expense-a.Expense)[0];
  const years = Array.from({length:3},(_,i)=>new Date().getFullYear()-i);

  return (
    <div className="min-h-screen bg-[#dce7d7] text-gray-800 font-sans flex flex-col overflow-hidden">
      <UserNavbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 bg-white relative overflow-y-auto pb-20 ml-64 pt-16">
          <div className="p-10 max-w-[1100px]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-4xl font-bold text-gray-800">Report</h1>
                <p className="text-gray-500 text-sm mt-1">Your financial summary and spending insights</p>
              </div>
              <select value={selectedYear} onChange={e=>setSelectedYear(Number(e.target.value))}
                className="p-2.5 rounded-lg bg-[#f0f7f0] border border-green-200 text-[#3B5A3B] font-semibold text-sm focus:outline-none">
                {years.map(y=><option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              {[
                {label:"Total Income", value:`Rs. ${totalIncome.toLocaleString()}`, color:"text-green-600"},
                {label:"Total Expense", value:`Rs. ${totalExpense.toLocaleString()}`, color:"text-red-500"},
                {label:"Net Balance", value:`Rs. ${netBalance.toLocaleString()}`, color:netBalance>=0?"text-[#3B5A3B]":"text-red-500"},
                {label:"Savings Rate", value:`${savingsRate}%`, color:savingsRate>=0?"text-[#3B5A3B]":"text-red-500"},
              ].map(card=>(
                <div key={card.label} className="bg-[#f0f7f0] rounded-xl p-5 border border-green-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{card.label}</p>
                  <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-[#f0f7f0] rounded-xl border border-green-100 p-6 mb-6">
              <h2 className="text-base font-bold text-gray-800 mb-4">Monthly Income vs Expense — {selectedYear}</h2>
              {loading ? (
                <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-[#3B5A3B] border-t-transparent rounded-full animate-spin"/></div>
              ) : totalIncome===0 && totalExpense===0 ? (
                <div className="text-center py-12"><div className="text-4xl mb-3"></div><p className="text-gray-400 text-sm">No data for {selectedYear}. Add income or expenses from E-wallet.</p></div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={monthlyData} margin={{top:5,right:20,left:0,bottom:5}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb"/>
                    <XAxis dataKey="month" tick={{fontSize:12,fill:"#6b7280"}}/>
                    <YAxis tick={{fontSize:12,fill:"#6b7280"}}/>
                    <Tooltip contentStyle={{borderRadius:"8px",fontSize:13}} formatter={v=>[`Rs. ${v.toLocaleString()}`]}/>
                    <Legend/>
                    <Bar dataKey="Income" fill="#3B5A3B" radius={[4,4,0,0]}/>
                    <Bar dataKey="Expense" fill="#86a892" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#f0f7f0] rounded-xl border border-green-100 p-6">
                <h2 className="text-base font-bold text-gray-800 mb-4">Spending by Category</h2>
                {categoryData.length===0 ? (
                  <div className="text-center py-10"><div className="text-4xl mb-3"></div><p className="text-gray-400 text-sm">No expense categories for {selectedYear}.</p></div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <ResponsiveContainer width={180} height={180}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                          {categoryData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                        </Pie>
                        <Tooltip formatter={v=>`Rs. ${v.toLocaleString()}`}/>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-col gap-2 flex-1">
                      {categoryData.slice(0,6).map((item,i)=>(
                        <div key={item.name} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:COLORS[i%COLORS.length]}}/><span className="text-xs text-gray-600">{item.name}</span></div>
                          <span className="text-xs font-semibold text-gray-700">Rs. {item.value.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[#f0f7f0] rounded-xl border border-green-100 p-6">
                <h2 className="text-base font-bold text-gray-800 mb-4">Insights — {selectedYear}</h2>
                <div className="flex flex-col gap-3">
                  {[
                    {label:"Best Month (highest savings)", value:bestMonth?.month||"—", sub:`Income: Rs. ${(bestMonth?.Income||0).toLocaleString()} · Expense: Rs. ${(bestMonth?.Expense||0).toLocaleString()}`},
                    {label:"Highest Spending Month", value:worstMonth?.month||"—", sub:`Rs. ${(worstMonth?.Expense||0).toLocaleString()} spent`},
                    {label:"Top Spending Category", value:categoryData[0]?.name||"No data yet", sub:categoryData[0]?`Rs. ${categoryData[0].value.toLocaleString()} total`:"Add expenses to see"},
                    {label:"Avg Monthly Expense", value:`Rs. ${Math.round(totalExpense/12).toLocaleString()}`, sub:`across ${selectedYear}`},
                  ].map(insight=>(
                    <div key={insight.label} className="bg-white rounded-lg p-4 border border-green-50">
                      <p className="text-xs text-gray-400 mb-0.5">{insight.label}</p>
                      <p className="font-bold text-[#3B5A3B]">{insight.value}</p>
                      <p className="text-xs text-gray-400">{insight.sub}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

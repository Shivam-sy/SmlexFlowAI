/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { Role, ClientStatus, EntityType, Priority } from "../types";
import {
  TrendingUp,
  AlertOctagon,
  Users,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Calendar,
  DollarSign,
  ArrowRight,
  Filter,
  CheckCircle,
  AlertTriangle,
  MapPin,
  Building
} from "lucide-react";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Cell,
  Pie,
  AreaChart,
  Area,
  BarChart,
  Bar
} from "recharts";

export default function Dashboard() {
  const {
    currentUser,
    clients,
    billings,
    directors,
    setActiveView
  } = useApp();

  const [locFilter, setLocFilter] = useState<string>("All");

  // Filter clients based on team location if needed
  const filteredClients = clients.filter(c => locFilter === "All" || c.state.includes(locFilter === "Noida" ? "Noida" : "Bangalore"));
  const clientIds = filteredClients.map(c => c.id);
  const filteredBillings = billings.filter(b => clientIds.includes(b.clientId));

  // --- Calculations ---
  // 1. Revenue
  const totalBilled = filteredBillings.reduce((acc, b) => acc + (b.totalInvoiceAmount || 0), 0);
  const totalCollected = filteredBillings.reduce((acc, b) => acc + (b.paymentReceived || 0), 0);
  const outstandingBilling = totalBilled - totalCollected;

  // 2. Active Clients
  const activeClients = filteredClients.filter(c => c.clientStatus === ClientStatus.Active);

  // 3. DSC Expiry warnings (< 30 days from 2026-06-19)
  const todayStr = "2026-06-19";
  const todayVal = new Date(todayStr).getTime();
  const dscAlerts = directors.filter(d => {
    if (!d.dscExpiryDate) return false;
    const expVal = new Date(d.dscExpiryDate).getTime();
    const difDays = (expVal - todayVal) / (1000 * 60 * 60 * 24);
    const client = clients.find(c => c.id === d.clientId);
    const isFiltered = client && (locFilter === "All" || client.state.includes(locFilter === "Noida" ? "Noida" : "Bangalore"));
    return isFiltered && d.status === "Active" && difDays <= 30;
  });

  // --- Charts Data ---
  // Distribution of clients by entity type
  const entityTypeMap: Record<string, number> = {};
  filteredClients.forEach(c => {
    entityTypeMap[c.entityType] = (entityTypeMap[c.entityType] || 0) + 1;
  });
  const entityTypeChartData = Object.entries(entityTypeMap).map(([name, value]) => ({ name, value }));
  const COLORS = ["#6366f1", "#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#ec4899", "#6b7280"];

  // Monthly Billing Data
  const monthlyBillingMap: Record<string, { billed: number; collected: number }> = {
    "Jan": { billed: 120000, collected: 90000 },
    "Feb": { billed: 150000, collected: 140000 },
    "Mar": { billed: 180000, collected: 150500 },
    "Apr": { billed: 210000, collected: 180000 },
    "May": { billed: 240000, collected: 195000 },
    "Jun": { billed: totalBilled, collected: totalCollected }
  };
  const collectionHistory = Object.entries(monthlyBillingMap).map(([name, data]) => ({
    name,
    Billed: data.billed,
    Collected: data.collected
  }));

  // Noida vs Bangalore performance
  const locationsData = [
    { name: "Noida Office", Billed: 143000, Collected: 112000, Clients: 8 },
    { name: "Bangalore Office", Billed: 95000, Collected: 82000, Clients: 5 }
  ];

  // --- Mock Upcoming Obligation list for display (linked to automated calendar) ---
  const upcomingCalendarObligations = [
    { id: "obl_1", companyName: "RazorPay Tech Pvt Ltd", complianceName: "DPT-3 (Return of Deposits)", law: "Companies Act, 2013", dueDate: "2026-06-30", priority: Priority.Critical },
    { id: "obl_2", companyName: "Zeta Payments LLP", complianceName: "Form 11 LLP (Annual Return)", law: "LLP Act, 2008", dueDate: "2026-06-30", priority: Priority.High },
    { id: "obl_3", companyName: "CredFlow Ventures Pvt Ltd", complianceName: "DIR-8 (Director Disqualification Declaration)", law: "Companies Act, 2013", dueDate: "2026-06-25", priority: Priority.High },
    { id: "obl_4", companyName: "Keka HR Solutions OPC", complianceName: "MBP-1 (Disclosure of Interest)", law: "Companies Act, 2013", dueDate: "2026-06-14", priority: Priority.Normal }
  ].filter(obl => {
    const client = clients.find(c => c.companyName === obl.companyName);
    return !client || locFilter === "All" || client.state.includes(locFilter === "Noida" ? "Noida" : "Bangalore");
  });

  return (
    <div className="space-y-6" id="cos_dashboard_root">
      {/* Top Banner and Filter Bar - Enhanced with stylish gradient highlights and left brand stripe */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-indigo-600 to-violet-600"></div>
        <div className="pl-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Compliance Operating System
            <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase font-bold px-2 py-0.5 rounded-full tracking-wider">
              Control Panel
            </span>
          </h1>
          <p className="text-sm text-slate-550 mt-0.5">
            Startup Movers Private Limited — Central Monitoring Command
          </p>
        </div>
        <div className="flex items-center gap-3 self-end md:self-auto relative z-10">
          <div className="flex items-center gap-2 text-xs bg-indigo-50/50 border border-indigo-100 p-2 rounded-xl text-indigo-900 font-semibold">
            <Filter className="w-4 h-4 text-indigo-500" />
            <span>HQ Office Filter:</span>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200">
            {["All", "Noida", "Bangalore"].map((loc) => (
              <button
                key={loc}
                onClick={() => setLocFilter(loc)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  locFilter === loc
                    ? "bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md font-bold"
                    : "text-slate-500 hover:text-slate-900/80"
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary KPI Grid - Enhanced with colored header strips, beautiful glow accents */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1: Outstanding Balance - Warm/Vibrant Violet Accent */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden relative group">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 to-orange-600"></div>
          <div className="p-6 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-amber-800 uppercase font-bold tracking-wider">
                Outstanding Balance
              </span>
              <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{(outstandingBilling / 100000).toFixed(2)} Lakhs
              </div>
              <p className="text-xs text-amber-600 flex items-center gap-1 font-semibold">
                <Clock className="w-3.5 h-3.5" />
                <span>Pending payment collection</span>
              </p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl group-hover:scale-110 transition-transform duration-300">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Metric 2: Collections - Rich Emerald Accent */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden relative group">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-600"></div>
          <div className="p-6 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-emerald-755 uppercase font-bold tracking-wider text-emerald-700">
                Collections Status
              </span>
              <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{(totalCollected / 100000).toFixed(2)} Lakhs
              </div>
              <p className="text-xs text-slate-500 font-medium pt-0.5">
                Of <span className="font-bold text-slate-700">₹{(totalBilled / 100000).toFixed(2)} Lakhs</span> invoiced
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl group-hover:scale-110 transition-transform duration-300">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Metric 3: Active Client Database - Premium Sky Accent */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden relative group">
          <div className="h-1.5 bg-gradient-to-r from-sky-400 to-blue-600"></div>
          <div className="p-6 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-sky-700 uppercase font-bold tracking-wider">
                Active Clients
              </span>
              <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {activeClients.length} Accounts
              </div>
              <p className="text-xs text-indigo-650 font-bold pt-0.5">
                {filteredClients.length} registered startups & corporations
              </p>
            </div>
            <div className="p-3 bg-sky-50 text-sky-600 rounded-xl group-hover:scale-110 transition-transform duration-300">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Metric 4: Near Expiries & Warnings */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden relative group">
          <div className={`h-1.5 ${dscAlerts.length > 0 ? "bg-rose-500 animate-pulse" : "bg-indigo-400"}`}></div>
          <div className="p-6 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-rose-600 uppercase font-bold tracking-wider">
                DSC Renewal Flags
              </span>
              <div className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <span className={dscAlerts.length > 0 ? "text-rose-600 animate-pulse" : "text-slate-900"}>
                  {dscAlerts.length} Critical
                </span>
              </div>
              <p className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                <AlertOctagon className="w-3 h-3 text-rose-500" />
                <span>Expiries within 30 days</span>
              </p>
            </div>
            <div className={`p-3 rounded-xl transition-all duration-300 ${
              dscAlerts.length > 0 ? "bg-rose-100 text-rose-600 animate-pulse scale-105" : "bg-slate-50 text-slate-400"
            }`}>
              <ShieldAlert className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts & Visualizations Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Collection & Invoice Pipeline */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/[0.02] rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                Revenue Generation Performance
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></span>
              </h2>
              <p className="text-xs text-slate-500">Billed Invoice Pipeline vs Cash Collections</p>
            </div>
            <span className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-lg font-bold font-mono">
              F.Y. 2025-26
            </span>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={collectionHistory}>
                <defs>
                  <linearGradient id="colorBilled" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `₹${v/1000}k`} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", border: "none", color: "#fff", fontSize: "12px" }}
                  formatter={(value) => [`₹${Number(value).toLocaleString()}`, "Amount"]} 
                />
                <Area type="monotone" dataKey="Billed" stroke="#6366f1" fillOpacity={1} fill="url(#colorBilled)" strokeWidth={3} />
                <Area type="monotone" dataKey="Collected" stroke="#10b981" fillOpacity={1} fill="url(#colorCollected)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 text-xs justify-center pt-2">
            <span className="flex items-center gap-2 font-semibold text-slate-600 bg-slate-50 border border-slate-100 px-3 py-1 rounded-full">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block shadow-sm"></span>
              Billed Volume
            </span>
            <span className="flex items-center gap-2 font-semibold text-slate-600 bg-slate-50 border border-slate-100 px-3 py-1 rounded-full">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shadow-sm"></span>
              Collected Capital
            </span>
          </div>
        </div>

        {/* Client Entity Types Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-16 h-16 bg-violet-500/[0.02] rounded-full blur-xl"></div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Client Registry Portfolio</h2>
            <p className="text-xs text-slate-550">Distribution of clients by incorporation entity type</p>
          </div>
          <div className="h-[200px] flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={entityTypeChartData.length > 0 ? entityTypeChartData : [{ name: "Pvt Ltd", value: 3 }, { name: "LLP", value: 2 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {entityTypeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="outline-none focus:outline-none" />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-slate-900 leading-none">{filteredClients.length}</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1.5">Clients</span>
            </div>
          </div>
          <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
            {entityTypeChartData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs text-slate-600 p-2 hover:bg-slate-50 rounded-xl transition border-b border-slate-50 last:border-0">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                  <span className="truncate max-w-[140px] font-medium">{item.name}</span>
                </span>
                <span className="font-bold text-slate-800 bg-slate-50 border border-slate-200/50 px-2 py-0.5 rounded-lg text-[11px]">{item.value} clients</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: Action Items and Alerts Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compliance Timeline Events */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 lg:col-span-2 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-indigo-500"></div>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                Upcoming Compliance Filings
                <span className="relative flex h-2 w-2">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                </span>
              </h3>
              <p className="text-xs text-slate-550 font-medium">Auto-calculated filing obligations</p>
            </div>
            <button
              onClick={() => setActiveView("Calendar")}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
            >
              <span>View Calendar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[280px] overflow-y-auto pr-1">
            {upcomingCalendarObligations.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-xs">
                <CheckCircle className="w-10 h-10 text-emerald-500 mb-3" />
                <span className="font-semibold text-slate-600">Excellent! Zero upcoming obligations this period.</span>
              </div>
            ) : (
              upcomingCalendarObligations.map(obl => (
                <div key={obl.id} className="py-3 flex items-center justify-between hover:bg-slate-50/40 px-2 rounded-xl transition">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[8px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                        {obl.law}
                      </span>
                      <h4 className="font-bold text-slate-800 text-xs">{obl.complianceName}</h4>
                    </div>
                    <p className="text-[10px] text-slate-500 font-bold uppercase">{obl.companyName}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-700 font-mono font-bold bg-slate-100 border px-2 py-0.5 rounded">
                      Due {obl.dueDate}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* DSC Renewal Alerts Panel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-amber-500"></div>
          <div>
            <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
              DSC Renewal Warnings
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
            </h3>
            <p className="text-xs text-slate-550">Digital Signature Certificates expiring soon</p>
          </div>

          <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
            {dscAlerts.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-slate-400 text-xs text-center">
                <Calendar className="w-10 h-10 text-amber-500 mb-3" />
                <span className="font-semibold text-slate-600">All Digital Signature Certificates are active & healthy.</span>
              </div>
            ) : (
              dscAlerts.map(dsc => {
                const client = clients.find(c => c.id === dsc.clientId);
                return (
                  <div key={dsc.id} className="p-3 bg-gradient-to-r from-amber-50/40 to-slate-50/20 rounded-xl border border-amber-100/70 flex items-center justify-between gap-2 hover:bg-amber-50/30 transition">
                    <div className="space-y-0.5">
                      <h4 className="font-bold text-slate-900 text-xs">{dsc.directorName}</h4>
                      <p className="text-[10px] text-slate-500 font-bold max-w-[150px] truncate">{client?.companyName}</p>
                      <p className="text-[9px] font-mono text-slate-400">PAN: {dsc.pan}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] bg-amber-100 border border-amber-200 text-amber-800 font-bold px-1.5 py-0.5 rounded uppercase flex items-center gap-1 mb-1">
                        Expiring
                      </span>
                      <span className="text-xs font-bold text-slate-800 font-mono">{dsc.dscExpiryDate}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Regional Team attribution metrics */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Regional Team Performance</h3>
        <p className="text-xs text-slate-550">Revenue attribution and client portfolio metrics per office branch</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locationsData}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString()}`]} />
                <Bar dataKey="Billed" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={40} name="Total Invoiced" />
                <Bar dataKey="Collected" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} name="Cash Collected" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col justify-center space-y-4">
            <div className="border hover:border-indigo-100 transition p-4 rounded-xl space-y-2">
              <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-indigo-500" />
                Noida Headquarters Branch
              </span>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Staff List</span>
                  <span className="font-bold text-slate-800">3 Experts</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Client Vol</span>
                  <span className="font-bold text-slate-800">8 Accounts</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Collection %</span>
                  <span className="font-bold text-emerald-600 font-mono">78.3%</span>
                </div>
              </div>
            </div>

            <div className="border hover:border-teal-100 transition p-4 rounded-xl space-y-2">
              <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-500" />
                Bangalore Hub Branch
              </span>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Staff List</span>
                  <span className="font-bold text-slate-800">2 Experts</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Client Vol</span>
                  <span className="font-bold text-slate-800">5 Accounts</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Collection %</span>
                  <span className="font-bold text-emerald-600 font-mono">86.3%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

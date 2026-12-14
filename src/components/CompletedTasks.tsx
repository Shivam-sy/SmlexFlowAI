import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Task, Department } from "../types";
import {
  FileCheck,
  Search,
  Filter,
  Calendar,
  Users,
  Briefcase,
  Layers,
  ArrowRight,
  RefreshCw,
  X,
  PieChart,
  BarChart2,
  TrendingUp,
  Download,
  Building,
  CheckCircle,
  FileSpreadsheet,
  ChevronDown,
  MapPin
} from "lucide-react";

export default function CompletedTasks() {
  const {
    clients,
    users,
    isCloudConnected,
    fetchCompletedTasks
  } = useApp();

  // State
  const [completedTasks, setCompletedTasks] = useState<Task[]>([]);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [locFilter, setLocFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  const filteredTasks = React.useMemo(() => {
    return completedTasks.filter((t) => {
      if (locFilter === "All") return true;

      // 1. Assignee location
      const assignee = users.find((u) => u.id === t.assignedToMakerId);
      if (assignee && assignee.location === locFilter) return true;

      // 2. Client location fallback
      const client = clients.find((c) => c.id === t.clientId);
      if (client) {
        const matchesClientLoc =
          client.state?.toLowerCase().includes(locFilter.toLowerCase()) ||
          (locFilter === "Noida" && client.state?.toLowerCase().includes("delhi")) ||
          users.find((u) => u.id === client.assignedManagerId)?.location === locFilter;
        if (matchesClientLoc) return true;
      }

      return false;
    });
  }, [completedTasks, locFilter, users, clients]);
  
  // Tab for list vs. report grouping view
  const [activeTab, setActiveTab] = useState<"ledger" | "reports">("ledger");

  // Load completed tasks
  const loadInitialTasks = async () => {
    setLoading(true);
    try {
      const filters = {
        clientId: selectedClient || undefined,
        category: selectedCategory || undefined,
        department: selectedDepartment || undefined,
        month: selectedMonth || undefined,
        search: searchQuery || undefined
      };

      const result = await fetchCompletedTasks(50, null, filters);
      setCompletedTasks(result.tasks);
      setLastVisible(result.lastVisible);
      setHasMore(result.hasMore);
    } catch (err) {
      console.error("Error loading completed tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreTasks = async () => {
    if (!lastVisible || loadingMore) return;
    setLoadingMore(true);
    try {
      const filters = {
        clientId: selectedClient || undefined,
        category: selectedCategory || undefined,
        department: selectedDepartment || undefined,
        month: selectedMonth || undefined,
        search: searchQuery || undefined
      };

      const result = await fetchCompletedTasks(50, lastVisible, filters);
      setCompletedTasks(prev => [...prev, ...result.tasks]);
      setLastVisible(result.lastVisible);
      setHasMore(result.hasMore);
    } catch (err) {
      console.error("Error loading more completed tasks:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadInitialTasks();
  }, [selectedClient, selectedCategory, selectedDepartment, selectedMonth, searchQuery]);

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedClient("");
    setSelectedCategory("");
    setSelectedDepartment("");
    setSelectedMonth("");
  };

  // Helper formatting functions
  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.companyName : "Unassigned Client";
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.fullName : "System Agent";
  };

  const getUserDepartment = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.department : "General";
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  const formatMonthName = (yearMonth: string) => {
    try {
      const [year, month] = yearMonth.split("-");
      const d = new Date(parseInt(year), parseInt(month) - 1, 1);
      return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    } catch {
      return yearMonth;
    }
  };

  // Unique lists for filter options
  const uniqueClients = Array.from(new Set(filteredTasks.map(t => t.clientId)))
    .map(id => clients.find(c => c.id === id))
    .filter(Boolean);

  const uniqueCategories = Array.from(new Set(filteredTasks.map(t => t.category || t.taskType).filter(Boolean)));

  // Grouping Metrics for the reports page
  const getGroupingMetrics = () => {
    const departmentMetrics: Record<string, number> = {};
    const monthlyMetrics: Record<string, number> = {};
    const categoryMetrics: Record<string, number> = {};

    filteredTasks.forEach(task => {
      // 1. Department Metric
      const dept = getUserDepartment(task.assignedToMakerId);
      departmentMetrics[dept] = (departmentMetrics[dept] || 0) + 1;

      // 2. Monthly Metric
      if (task.completionDate) {
        const monthKey = task.completionDate.substring(0, 7); // YYYY-MM
        monthlyMetrics[monthKey] = (monthlyMetrics[monthKey] || 0) + 1;
      } else {
        monthlyMetrics["Unknown"] = (monthlyMetrics["Unknown"] || 0) + 1;
      }

      // 3. Category Metric
      const cat = task.category || task.taskType || "Other";
      categoryMetrics[cat] = (categoryMetrics[cat] || 0) + 1;
    });

    return {
      departments: Object.entries(departmentMetrics).map(([name, count]) => ({ name, count })),
      months: Object.entries(monthlyMetrics).map(([name, count]) => ({ name, count })).sort((a, b) => b.name.localeCompare(a.name)),
      categories: Object.entries(categoryMetrics).map(([name, count]) => ({ name, count }))
    };
  };

  const metrics = getGroupingMetrics();

  // Export CSV Helper
  const exportToCSV = () => {
    const headers = ["Task Name", "Client Company", "Primary Assignee (Maker)", "Approving Manager", "Completion Date", "Category", "Status"];
    const rows = filteredTasks.map(t => [
      t.taskName,
      getClientName(t.clientId),
      getUserName(t.assignedToMakerId),
      getUserName(t.approverId || t.checkerId || ""),
      t.completionDate || "N/A",
      t.category || t.taskType || "",
      t.taskStatus || "Completed"
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Completed_Compliance_Tasks_${new Date().toISOString().substring(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6" id="cos_completed_tasks_view">
      
      {/* View Header with Statistics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-sm gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Archival Logbook
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Permanent compliance ledger of all successfully completed, filed, and manager-approved operations.
            </p>
          </div>
        </div>

        {/* Action Buttons & Tab Switchers */}
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center">
            <button
              onClick={() => setActiveTab("ledger")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${activeTab === "ledger" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              <Layers className="w-3.5 h-3.5" />
              Dense Ledger
            </button>
            <button
              onClick={() => setActiveTab("reports")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${activeTab === "reports" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              Monthly Grouping Reports
            </button>
          </div>

          <button
            onClick={exportToCSV}
            disabled={filteredTasks.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100/85 text-indigo-700 rounded-xl text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Dynamic Filter Deck */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div 
          onClick={() => setShowFilters(!showFilters)}
          className="p-5 flex items-center justify-between cursor-pointer border-b border-slate-50 hover:bg-slate-50/50 transition"
        >
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold uppercase text-slate-600 tracking-wider">Search & Indexing Filters</span>
            {(searchQuery || selectedClient || selectedCategory || selectedDepartment || selectedMonth) && (
              <span className="px-2 py-0.5 text-[10px] bg-emerald-500 text-white font-bold rounded-full">
                Active
              </span>
            )}
          </div>
          <button className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <ChevronDown className={`w-4 h-4 transform transition-transform duration-200 ${showFilters ? "rotate-180" : ""}`} />
          </button>
        </div>

        {/* Expanded filter selectors */}
        <div className={`p-5 space-y-4 bg-slate-50/25 border-b border-slate-50 transition-all duration-300 ${showFilters ? "block" : "hidden md:block"}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            
            {/* Instant Search by Client Name */}
            <div className="space-y-1.5 col-span-1 sm:col-span-2">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Instant client / task Search</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type client company or task title..."
                  className="w-full text-xs border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-white font-medium text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>

            {/* Filter by Client */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Client database</label>
              <select
                value={selectedClient}
                onChange={(e) => setSelectedClient(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-emerald-500 transition"
              >
                <option value="">All Clients</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>

            {/* Filter by Department */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Regional Desk</label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-emerald-500 transition"
              >
                <option value="">All Desks</option>
                {Object.values(Department).map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            {/* Filter by Office Location */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Office Location</label>
              <select
                value={locFilter}
                onChange={(e) => setLocFilter(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-emerald-500 transition"
              >
                <option value="All">All Locations</option>
                <option value="Noida">Noida Desk</option>
                <option value="Bangalore">Bangalore Desk</option>
              </select>
            </div>

            {/* Filter by Month */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Completion Month</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white font-medium text-slate-700 outline-none focus:border-emerald-500 transition"
              />
            </div>

          </div>

          {/* Reset Action */}
          {(searchQuery || selectedClient || selectedCategory || selectedDepartment || selectedMonth || locFilter !== "All") && (
            <div className="flex justify-end pt-1">
              <button
                onClick={() => {
                  clearFilters();
                  setLocFilter("All");
                }}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg border border-rose-100 transition"
              >
                <X className="w-3 h-3" />
                Clear Active Ledger Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Area based on active view type */}
      {activeTab === "ledger" ? (
        
        /* ledger grid layout */
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            /* skeleton loader */
            <div className="p-8 space-y-4">
              <div className="h-8 bg-slate-100 rounded-lg w-full animate-pulse"></div>
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="h-12 bg-slate-50/50 rounded-lg w-full animate-pulse"></div>
              ))}
            </div>
          ) : filteredTasks.length === 0 ? (
            /* empty state */
            <div className="p-16 text-center max-w-md mx-auto">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm">No Archival Tasks Located</h3>
              <p className="text-xs text-slate-500 mt-1">
                There are no completed or approved operations matched to this specific ledger slice in this context.
              </p>
              {(searchQuery || selectedClient || selectedCategory || selectedDepartment || selectedMonth || locFilter !== "All") && (
                <button
                  onClick={() => {
                    clearFilters();
                    setLocFilter("All");
                  }}
                  className="mt-4 px-4 py-2 bg-emerald-650 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Reset Filtering Criteria
                </button>
              )}
            </div>
          ) : (
            /* ledger data table */
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Client Company</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task Details</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Primary Assignee</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Approving Manager</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completion Date</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Status Badge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredTasks.map((task) => {
                    const clientName = getClientName(task.clientId);
                    const makerName = getUserName(task.assignedToMakerId);
                    const approverName = getUserName(task.approverId || task.checkerId || "");
                    const makerDept = getUserDepartment(task.assignedToMakerId);

                    return (
                      <tr key={task.id} className="hover:bg-slate-50/40 transition group">
                        
                        {/* Client Company Column */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-indigo-50/50 flex items-center justify-center text-indigo-650 font-bold text-xs">
                              {clientName.charAt(0)}
                            </div>
                            <div>
                              <span className="font-bold text-slate-800 text-xs block truncate max-w-[150px]">
                                {clientName}
                              </span>
                              <span className="text-[9px] text-slate-400 font-bold block">
                                CLIENT ID: {task.clientId.substring(0,6)}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Task Details Column */}
                        <td className="px-6 py-4">
                          <div>
                            <span className="text-xs font-bold text-slate-850 block max-w-[220px] truncate group-hover:text-indigo-600 transition">
                              {task.taskName}
                            </span>
                            <span className="text-[10px] text-slate-500 font-semibold truncate block max-w-[220px]">
                              {task.taskDescription || "No detailed compliance remarks logged"}
                            </span>
                          </div>
                        </td>

                        {/* Category Column */}
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {task.category || task.taskType}
                          </span>
                        </td>

                        {/* Primary Assignee Column */}
                        <td className="px-6 py-4">
                          <div>
                            <span className="text-xs font-bold text-slate-700 block">
                              {makerName}
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">
                              {makerDept} Desk
                            </span>
                          </div>
                        </td>

                        {/* Approving Manager Column */}
                        <td className="px-6 py-4">
                          <span className="text-xs font-semibold text-slate-600">
                            {approverName || "System Auto-Approved"}
                          </span>
                        </td>

                        {/* Completion Date Column */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-mono font-bold">
                            <Calendar className="w-3.5 h-3.5 text-slate-300" />
                            {formatDate(task.completionDate || task.closureDate)}
                          </div>
                        </td>

                        {/* Status Badge Column */}
                        <td className="px-6 py-4 text-right">
                          {task.reviewStatus === "approved" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle className="w-3 h-3" />
                              Approved Filing
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <CheckCircle className="w-3 h-3" />
                              Filed Complete
                            </span>
                          )}
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {hasMore && (
            <div className="p-4 border-t border-slate-50 flex justify-center bg-slate-50/20">
              <button
                onClick={loadMoreTasks}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 shadow-sm transition disabled:opacity-60"
              >
                {loadingMore ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    Loading next batch...
                  </>
                ) : (
                  <>
                    <span>Load More Compliance Records</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

      ) : (

        /* summary reports grouping metrics view */
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* 1. Monthly Performance Grouping Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-50">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">Monthly Throughput Reports</h3>
              </div>
              
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                {metrics.months.length === 0 ? (
                  <span className="text-xs text-slate-400 font-medium block">No completed records with timestamps</span>
                ) : (
                  metrics.months.map(({ name, count }) => (
                    <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-indigo-50/30 transition">
                      <span className="text-xs font-bold text-slate-700">
                        {name === "Unknown" ? "Unscheduled Completion" : formatMonthName(name)}
                      </span>
                      <span className="text-xs font-bold bg-indigo-50 border border-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg">
                        {count} filing{count > 1 ? "s" : ""}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 2. Departmental Desk Grouping Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-50">
                <Users className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-sm">Regional Desk Load Shares</h3>
              </div>
              
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                {metrics.departments.length === 0 ? (
                  <span className="text-xs text-slate-400 font-medium block">No associated employee data</span>
                ) : (
                  metrics.departments.map(({ name, count }) => (
                    <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-emerald-50/30 transition">
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">{name} Desk</span>
                        <span className="text-[9px] text-slate-400 font-bold block">AUDITED WORKSPACE CAPACITY</span>
                      </div>
                      <span className="text-xs font-bold bg-emerald-50 border border-emerald-100 text-emerald-700 px-2.5 py-1 rounded-lg">
                        {count} unit{count > 1 ? "s" : ""}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Category/Task-Type Grouping Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-50">
                <Layers className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-slate-800 text-sm">Filing Operations Breakdown</h3>
              </div>
              
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
                {metrics.categories.length === 0 ? (
                  <span className="text-xs text-slate-400 font-medium block">No classified categories</span>
                ) : (
                  metrics.categories.map(({ name, count }) => (
                    <div key={name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-amber-50/20 transition">
                      <span className="text-xs font-bold text-slate-700 block truncate max-w-[150px]">{name}</span>
                      <span className="text-xs font-bold bg-amber-50 border border-amber-100 text-amber-700 px-2.5 py-1 rounded-lg">
                        {count} complete
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

          {/* Quick Metrics Visual Summary */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 rounded-2xl border border-slate-850 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-indigo-200 tracking-wider uppercase block">Executive Operations Summary</h3>
                <h2 className="text-xl font-bold mt-1 text-white">Archived Filing Success Metrics</h2>
                <p className="text-[11px] text-indigo-300 mt-0.5">Statistical breakdown of the entire workspace throughput logs.</p>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-center sm:text-right">
                  <span className="block text-[10px] text-indigo-300 uppercase font-bold tracking-wider">Total Operations Archival Logged</span>
                  <span className="text-2xl font-black text-emerald-400 font-mono">{filteredTasks.length}</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}

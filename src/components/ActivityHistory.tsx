import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { ActivityLog } from "../types";
import {
  History,
  Search,
  Filter,
  Calendar,
  User as UserIcon,
  Clock,
  ArrowRight,
  RefreshCw,
  X,
  FileText,
  Trash2,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  MapPin
} from "lucide-react";

export default function ActivityHistory() {
  const {
    tasks,
    users,
    isCloudConnected,
    fetchActivityLogs
  } = useApp();

  // Logs state
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Filters state
  const [selectedTask, setSelectedTask] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedAction, setSelectedAction] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [locFilter, setLocFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  // Stats
  const [totalLoaded, setTotalLoaded] = useState(0);

  const filteredLogs = React.useMemo(() => {
    return logs.filter((log) => {
      if (locFilter === "All") return true;
      const user = users.find((u) => u.id === log.userId || u.email?.toLowerCase() === log.userEmail?.toLowerCase());
      return user && user.location === locFilter;
    });
  }, [logs, locFilter, users]);

  // Fetch initial batch
  const loadInitialLogs = async () => {
    setLoading(true);
    try {
      const filters = {
        taskId: selectedTask || undefined,
        userId: selectedUser || undefined,
        actionType: selectedAction || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      };

      const result = await fetchActivityLogs(50, null, filters);
      setLogs(result.logs);
      setLastVisible(result.lastVisible);
      setHasMore(result.hasMore);
      setTotalLoaded(result.logs.length);
    } catch (err) {
      console.error("Error loading logs:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch next batch (pagination)
  const loadMoreLogs = async () => {
    if (!lastVisible || loadingMore) return;
    setLoadingMore(true);
    try {
      const filters = {
        taskId: selectedTask || undefined,
        userId: selectedUser || undefined,
        actionType: selectedAction || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      };

      const result = await fetchActivityLogs(50, lastVisible, filters);
      setLogs(prev => [...prev, ...result.logs]);
      setLastVisible(result.lastVisible);
      setHasMore(result.hasMore);
      setTotalLoaded(prev => prev + result.logs.length);
    } catch (err) {
      console.error("Error loading more logs:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  // Re-fetch whenever filters change
  useEffect(() => {
    loadInitialLogs();
  }, [selectedTask, selectedUser, selectedAction, startDate, endDate]);

  const clearFilters = () => {
    setSelectedTask("");
    setSelectedUser("");
    setSelectedAction("");
    setStartDate("");
    setEndDate("");
  };

  // Helper to format date nicely
  const formatTimestamp = (timestampStr: string) => {
    try {
      const d = new Date(timestampStr);
      if (isNaN(d.getTime())) return "Just now";
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      });
    } catch {
      return "Recently";
    }
  };

  // Map actionTypes to colored badges
  const getActionBadge = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes("created")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
          <PlusCircle className="w-3.5 h-3.5" />
          {action}
        </span>
      );
    } else if (act.includes("deleted")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-100">
          <Trash2 className="w-3.5 h-3.5" />
          {action}
        </span>
      );
    } else if (act.includes("shifted") || act.includes("status")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-100">
          <RefreshCw className="w-3.5 h-3.5" />
          {action}
        </span>
      );
    } else if (act.includes("subtask") || act.includes("toggle")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-100">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {action}
        </span>
      );
    } else if (act.includes("billing") || act.includes("invoice")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100">
          <FileText className="w-3.5 h-3.5" />
          {action}
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
          <History className="w-3.5 h-3.5" />
          {action}
        </span>
      );
    }
  };

  const uniqueActionTypes = [
    "Task Created",
    "Status Shifted",
    "Task Modified",
    "SubTask Added",
    "SubTask Toggled",
    "Billing Logged",
    "Client Saved",
    "Deleted"
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6" id="cos_activity_history_view">
      
      {/* View Header with Statistics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-sm gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-indigo-50 text-indigo-650 rounded-xl">
            <History className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Workspace Audit Ledger
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Real-time secure historic verification log of compliance operations.
            </p>
          </div>
        </div>

        {/* Live status & loaded logs metrics */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-center">
            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Entries Displayed</span>
            <span className="text-base font-bold text-indigo-600 font-mono">{totalLoaded}</span>
          </div>
          <div className="hidden sm:block px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-center">
            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Database Channel</span>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wide flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse inline-block"></span>
              Live Synced
            </span>
          </div>
        </div>
      </div>

      {/* Control Panel: Filters & Searches */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div 
          onClick={() => setShowFilters(!showFilters)}
          className="p-5 flex items-center justify-between cursor-pointer border-b border-slate-50 hover:bg-slate-50/50 transition"
        >
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold uppercase text-slate-600 tracking-wider">Audit Filtering & Controls</span>
            {(selectedTask || selectedUser || selectedAction || startDate || endDate) && (
              <span className="px-2 py-0.5 text-[10px] bg-indigo-500 text-white font-bold rounded-full">
                Active
              </span>
            )}
          </div>
          <button className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <ChevronDown className={`w-4 h-4 transform transition-transform duration-200 ${showFilters ? "rotate-180" : ""}`} />
          </button>
        </div>

        {/* Filters Panel Content */}
        <div className={`p-5 space-y-4 bg-slate-50/20 transition-all duration-300 ${showFilters ? "block" : "hidden md:block"}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            
            {/* Filter by Task */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Associated Task</label>
              <div className="relative">
                <select
                  value={selectedTask}
                  onChange={(e) => setSelectedTask(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-indigo-500 transition"
                >
                  <option value="">All Tasks</option>
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>{t.taskName}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter by Office Location */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Office Location</label>
              <select
                value={locFilter}
                onChange={(e) => setLocFilter(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-indigo-500 transition"
              >
                <option value="All">All Locations</option>
                <option value="Noida">Noida Desk</option>
                <option value="Bangalore">Bangalore Desk</option>
              </select>
            </div>

            {/* Filter by User */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Action Executed By</label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-indigo-500 transition"
              >
                <option value="">All Team Members</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.fullName}</option>
                ))}
              </select>
            </div>

            {/* Filter by Action Type */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Action Category</label>
              <select
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-indigo-500 transition"
              >
                <option value="">All Actions</option>
                {uniqueActionTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Filter by Start Date */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">From Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white font-medium text-slate-700 outline-none focus:border-indigo-500 transition"
                />
              </div>
            </div>

            {/* Filter by End Date */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">To Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white font-medium text-slate-700 outline-none focus:border-indigo-500 transition"
                />
              </div>
            </div>

          </div>

          {/* Active filters clear button */}
          {(selectedTask || selectedUser || selectedAction || startDate || endDate) && (
            <div className="flex justify-end pt-2">
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg border border-rose-100 transition"
              >
                <X className="w-3 h-3" />
                Clear Active Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Audit Feed View */}
      <div className="space-y-4">
        
        {loading ? (
          /* Sleek Skeleton Loading state */
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 animate-pulse">
                <div className="w-24 h-4 bg-slate-200 rounded"></div>
                <div className="flex-1 space-y-2">
                  <div className="w-48 h-4 bg-slate-200 rounded"></div>
                  <div className="w-full h-3 bg-slate-100 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          /* Elegant Empty State */
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-100 shadow-sm max-w-md mx-auto">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <History className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm">No Audit Records Located</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              No activity matching the selected filters is available in this workspace context. Try resetting filters.
            </p>
            {(selectedTask || selectedUser || selectedAction || startDate || endDate || locFilter !== "All") && (
              <button
                onClick={() => {
                  clearFilters();
                  setLocFilter("All");
                }}
                className="mt-4 px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          /* Elegant Vertical Timeline Feed */
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-6 md:left-[172px] top-6 bottom-6 w-0.5 bg-indigo-100"></div>

            <div className="space-y-6">
              {filteredLogs.map((log) => {
                const associatedTask = tasks.find(t => t.id === log.taskId);
                
                return (
                  <div key={log.id} className="relative flex flex-col md:flex-row items-start gap-4 md:gap-8 group">
                    
                    {/* Timeline Dot Anchor */}
                    <div className="absolute left-[20px] md:left-[168px] top-4 w-2.5 h-2.5 rounded-full border-2 border-indigo-600 bg-white group-hover:bg-indigo-600 transition z-10 shadow-sm"></div>

                    {/* Left Panel: Timestamp in Mono */}
                    <div className="pl-12 md:pl-0 md:w-36 text-left shrink-0 md:pt-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
                        <Clock className="w-3 h-3 text-slate-300" />
                        {log.timestamp ? new Date(log.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) : "Just now"}
                      </span>
                      <span className="block text-[10px] text-slate-500 font-bold mt-0.5">
                        {log.timestamp ? new Date(log.timestamp).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : ""}
                      </span>
                    </div>

                    {/* Right Panel: Content Card */}
                    <div className="flex-1 bg-white p-5 rounded-2xl border border-slate-100 hover:border-indigo-100 shadow-sm hover:shadow-md transition ml-12 md:ml-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      
                      {/* Main description and action */}
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {getActionBadge(log.actionType)}
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded border border-slate-200 uppercase tracking-wide">
                            BY: {log.userName}
                          </span>
                        </div>
                        
                        <p className="text-slate-700 text-xs font-semibold leading-relaxed">
                          {log.description}
                        </p>

                        {/* Metadata Row (Client or Task Details) */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {log.clientName && (
                            <span className="inline-flex items-center text-[10px] bg-indigo-50/50 text-indigo-700 border border-indigo-100/50 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                              Client: {log.clientName}
                            </span>
                          )}
                          {associatedTask && (
                            <span className="inline-flex items-center text-[10px] bg-slate-50 text-slate-500 border border-slate-200/60 px-2 py-0.5 rounded font-bold font-mono">
                              Task: {associatedTask.taskName}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Small visual action indicator */}
                      <div className="hidden sm:block text-slate-300 group-hover:text-indigo-400 transition pr-2">
                        <ArrowRight className="w-4 h-4" />
                      </div>

                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Paginated Load More Button */}
        {hasMore && (
          <div className="text-center pt-8">
            <button
              onClick={loadMoreLogs}
              disabled={loadingMore}
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 shadow-sm hover:shadow transition disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                  Loading More Entries...
                </>
              ) : (
                <>
                  <History className="w-4 h-4 text-slate-400" />
                  Load More Audit Entries
                </>
              )}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

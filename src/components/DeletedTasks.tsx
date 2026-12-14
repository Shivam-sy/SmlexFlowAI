import React, { useState, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { Task, ActivityLog, Department } from "../types";
import {
  Trash2,
  Search,
  Filter,
  Calendar,
  User as UserIcon,
  Clock,
  RotateCcw,
  RefreshCw,
  X,
  AlertTriangle,
  FileText,
  UserCheck,
  ChevronDown,
  Building,
  ArrowRight,
  Info,
  MapPin
} from "lucide-react";

export default function DeletedTasks() {
  const {
    tasks,
    clients,
    users,
    isCloudConnected,
    fetchActivityLogs,
    saveTask,
    deleteTask
  } = useApp();

  // State
  const [deletedLogs, setDeletedLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [locFilter, setLocFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  // Load deleted action logs
  const loadDeletedLogs = async () => {
    setLoading(true);
    try {
      // Fetch "Deleted" action types from audit logs
      const result = await fetchActivityLogs(100, null, {
        actionType: "Deleted"
      });
      // We want to filter for task-related deletions specifically
      const taskDeletions = result.logs.filter(l => 
        l.description.toLowerCase().includes("task") || l.taskId
      );
      setDeletedLogs(taskDeletions);
    } catch (err) {
      console.error("Error loading deleted logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeletedLogs();
  }, [tasks]); // Reload logs if tasks change (e.g. after a restore)

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedUser("");
    setSelectedClient("");
  };

  // Handle restoring a soft-deleted task
  const handleRestoreTask = async (task: Task) => {
    setRestoringId(task.id);
    try {
      const updated: Task = {
        ...task,
        deleted: false,
        isCompleted: false,
        updatedAt: new Date().toISOString()
      };
      await saveTask(updated);
    } catch (err) {
      console.error("Error restoring task:", err);
    } finally {
      setRestoringId(null);
    }
  };

  // Handle permanent delete of soft-deleted task
  const handlePermanentDelete = async (taskId: string) => {
    if (!window.confirm("Are you absolutely sure you want to permanently delete this task? This action cannot be undone.")) {
      return;
    }
    setDeletingId(taskId);
    try {
      await deleteTask(taskId);
      // Reload logs to reflect current state
      await loadDeletedLogs();
    } catch (err) {
      console.error("Error permanently deleting task:", err);
    } finally {
      setDeletingId(null);
    }
  };

  // Helper: Format date
  const formatTimestamp = (timestampStr: string) => {
    try {
      const d = new Date(timestampStr);
      if (isNaN(d.getTime())) return "Recently";
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
    } catch {
      return "Recently";
    }
  };

  // Helper: Parse task name from description if task is permanently deleted
  const parseTaskName = (log: ActivityLog, matchingTask?: Task) => {
    if (matchingTask) return matchingTask.taskName;
    
    // Attempt parsing from description, e.g. "Deleted task: "Task A" (soft delete)" or "Deleted task: "Task A""
    const match = log.description.match(/Deleted task:\s*"(.*?)"/i);
    if (match && match[1]) return match[1];
    
    return "Unknown Deleted Task";
  };

  // Filtered List
  const filteredRows = deletedLogs.filter(log => {
    const matchingTask = tasks.find(t => t.id === log.taskId);
    const taskName = parseTaskName(log, matchingTask).toLowerCase();
    const clientName = log.clientName.toLowerCase();
    const query = searchQuery.toLowerCase().trim();

    // Search query matching
    if (query) {
      if (!taskName.includes(query) && !clientName.includes(query)) {
        return false;
      }
    }

    // Filter by user who deleted
    if (selectedUser && log.userId !== selectedUser) {
      return false;
    }

    // Filter by Client
    if (selectedClient && matchingTask?.clientId !== selectedClient && log.clientName !== selectedClient) {
      // Try to find the actual client name
      const actualClientObj = clients.find(c => c.id === selectedClient);
      if (actualClientObj) {
        if (!clientName.includes(actualClientObj.companyName.toLowerCase())) return false;
      } else {
        return false;
      }
    }

    // Location based filter
    if (locFilter !== "All") {
      // 1. User who deleted location match
      const user = users.find((u) => u.id === log.userId || u.email?.toLowerCase() === log.userEmail?.toLowerCase());
      let matchedLoc = user && user.location === locFilter;

      // 2. Task location fallback (assignedMaker location or Client location)
      if (!matchedLoc) {
        const taskMeta = log.taskMetadata;
        if (taskMeta) {
          if (taskMeta.assignedToMakerId) {
            const assignee = users.find((u) => u.id === taskMeta.assignedToMakerId);
            if (assignee && assignee.location === locFilter) matchedLoc = true;
          }
          if (taskMeta.clientId) {
            const client = clients.find((c) => c.id === taskMeta.clientId);
            if (client) {
              const matchesClientLoc =
                client.state?.toLowerCase().includes(locFilter.toLowerCase()) ||
                (locFilter === "Noida" && client.state?.toLowerCase().includes("delhi")) ||
                users.find((u) => u.id === client.assignedManagerId)?.location === locFilter;
              if (matchesClientLoc) matchedLoc = true;
            }
          }
        }
      }

      if (!matchedLoc) return false;
    }

    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6" id="cos_deleted_tasks_view">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-white p-6 rounded-2xl border border-slate-100 shadow-sm gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-rose-50 text-rose-600 rounded-xl">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Compliance Deletion Registry
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Real-time audit log of deleted task operations, featuring deletion user metadata and instant restoration vault.
            </p>
          </div>
        </div>

        {/* Total stats */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-center">
            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Registry Records</span>
            <span className="text-base font-bold text-rose-600 font-mono">{filteredRows.length}</span>
          </div>
          <div className="hidden sm:block px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-center">
            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Vault Mode</span>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wide flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse inline-block"></span>
              Failsafe Enabled
            </span>
          </div>
        </div>
      </div>

      {/* Control Panel: Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div 
          onClick={() => setShowFilters(!showFilters)}
          className="p-5 flex items-center justify-between cursor-pointer border-b border-slate-50 hover:bg-slate-50/50 transition"
        >
          <div className="flex items-center gap-2.5">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold uppercase text-slate-600 tracking-wider">Audit Controls & Filters</span>
            {(searchQuery || selectedUser || selectedClient || locFilter !== "All") && (
              <span className="px-2 py-0.5 text-[10px] bg-rose-500 text-white font-bold rounded-full">
                Active
              </span>
            )}
          </div>
          <button className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <ChevronDown className={`w-4 h-4 transform transition-transform duration-200 ${showFilters ? "rotate-180" : ""}`} />
          </button>
        </div>

        {/* Filters Body */}
        <div className={`p-5 space-y-4 bg-slate-50/20 transition-all duration-300 ${showFilters ? "block" : "hidden md:block"}`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            {/* Search */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Search client / task</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type client name or task description..."
                  className="w-full text-xs border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-rose-500 transition"
                />
              </div>
            </div>

            {/* User Filter */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Deleted By User</label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-rose-500 transition"
              >
                <option value="">All Team Members</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.fullName}</option>
                ))}
              </select>
            </div>

            {/* Client Filter */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Associated Client</label>
              <select
                value={selectedClient}
                onChange={(e) => setSelectedClient(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-rose-500 transition"
              >
                <option value="">All Clients</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>

            {/* Filter by Office Location */}
            <div className="space-y-1.5">
              <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">Office Location</label>
              <select
                value={locFilter}
                onChange={(e) => setLocFilter(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white font-medium text-slate-700 outline-none focus:border-rose-500 transition"
              >
                <option value="All">All Locations</option>
                <option value="Noida">Noida Desk</option>
                <option value="Bangalore">Bangalore Desk</option>
              </select>
            </div>

          </div>

          {/* Reset Filters */}
          {(searchQuery || selectedUser || selectedClient || locFilter !== "All") && (
            <div className="flex justify-end pt-1">
              <button
                onClick={() => {
                  clearFilters();
                  setLocFilter("All");
                }}
                className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg border border-rose-100 transition"
              >
                <X className="w-3 h-3" />
                Clear active filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Safety info notice */}
      <div className="bg-rose-50/40 border border-rose-100 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-rose-950">Administrative Audit Trail</h4>
          <p className="text-[11px] text-rose-700 leading-relaxed font-semibold">
            This secure register logs every task removal action. Soft-deleted tasks are stored in the safety vault and can be restored immediately. Permanently deleted or purged items remain in the ledger as compliance audit trails but cannot be restored.
          </p>
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          /* Skeleton loading */
          <div className="p-8 space-y-4">
            <div className="h-8 bg-slate-100 rounded-lg w-full animate-pulse"></div>
            {[1, 2, 3].map(i => (
              <div key={i} className="h-12 bg-slate-50 rounded-lg w-full animate-pulse"></div>
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          /* Empty state */
          <div className="p-16 text-center max-w-md mx-auto">
            <div className="w-14 h-14 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm">No Deleted Task Logs Located</h3>
            <p className="text-xs text-slate-500 mt-1">
              There are no recorded task deletions that match the selected search or filter criteria.
            </p>
          </div>
        ) : (
          /* Data Grid */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Client Name</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Task Details</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Deleted By (User Details)</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Deletion Timestamp</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Deletion Method</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredRows.map((log) => {
                  const matchingTask = tasks.find(t => t.id === log.taskId);
                  const isSoftDeleted = matchingTask && matchingTask.deleted === true;
                  const taskName = parseTaskName(log, matchingTask);
                  
                  // Lookup deleter department / role
                  const deleterUser = users.find(u => u.id === log.userId);
                  const deleterDept = deleterUser ? deleterUser.department : "General";

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/40 transition group">
                      
                      {/* Client Name Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-650 font-bold text-xs">
                            {log.clientName ? log.clientName.charAt(0) : "U"}
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 text-xs block">
                              {log.clientName || "Unassigned"}
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold block">
                              METADATA SOURCE: LOG
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Task Details Column */}
                      <td className="px-6 py-4">
                        <div>
                          <span className="text-xs font-bold text-slate-800 block truncate max-w-[200px]">
                            {taskName}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold block truncate max-w-[200px]">
                            {matchingTask?.taskDescription || log.description}
                          </span>
                        </div>
                      </td>

                      {/* Deleted By Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                            <UserIcon className="w-3 h-3" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-700 block">
                              {log.userName}
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">
                              {deleterDept} Desk
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Deletion Timestamp Column */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-mono font-bold">
                          <Clock className="w-3.5 h-3.5 text-slate-300" />
                          {formatTimestamp(log.timestamp)}
                        </div>
                      </td>

                      {/* Deletion Method / Vault Status */}
                      <td className="px-6 py-4">
                        {isSoftDeleted ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Soft Deleted (In Vault)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Permanently Purged
                          </span>
                        )}
                      </td>

                      {/* Actions Column */}
                      <td className="px-6 py-4 text-right">
                        {isSoftDeleted ? (
                          <div className="flex items-center justify-end gap-2" id={`actions_for_${matchingTask!.id}`}>
                            <button
                              onClick={() => handleRestoreTask(matchingTask!)}
                              disabled={restoringId === matchingTask!.id || deletingId === matchingTask!.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 hover:text-indigo-800 text-indigo-700 rounded-lg text-xs font-bold transition disabled:opacity-50"
                              title="Restore Task"
                            >
                              {restoringId === matchingTask!.id ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <RotateCcw className="w-3 h-3" />
                              )}
                              <span>Restore</span>
                            </button>
                            <button
                              onClick={() => handlePermanentDelete(matchingTask!.id)}
                              disabled={restoringId === matchingTask!.id || deletingId === matchingTask!.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 border border-rose-100 hover:bg-rose-100 hover:text-rose-800 text-rose-700 rounded-lg text-xs font-bold transition disabled:opacity-50"
                              title="Delete Permanently"
                            >
                              {deletingId === matchingTask!.id ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <Trash2 className="w-3 h-3" />
                              )}
                              <span>Purge</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 block pr-2">
                            Audited Only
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
      </div>

    </div>
  );
}

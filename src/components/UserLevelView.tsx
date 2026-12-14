import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";
import { Task, TaskStatus, User, Client, Priority } from "../types";
import {
  Users,
  User as UserIcon,
  CheckCircle,
  Clock,
  AlertCircle,
  Tag,
  Building,
  ClipboardList,
  Layers,
  FileCheck,
  Search,
  SlidersHorizontal,
  Mail,
  MapPin,
  Briefcase
} from "lucide-react";

export default function UserLevelView() {
  const { tasks, clients, users } = useApp();

  // State
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Sort users alphabetically for the selector
  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [users]);

  // Set initial selected user if none selected
  React.useEffect(() => {
    if (!selectedUserId && sortedUsers.length > 0) {
      setSelectedUserId(sortedUsers[0].id);
    }
  }, [sortedUsers, selectedUserId]);

  const selectedUser = useMemo(() => {
    return users.find((u) => u.id === selectedUserId);
  }, [users, selectedUserId]);

  // Active / Pending Tasks for this user
  const activeTasks = useMemo(() => {
    if (!selectedUserId) return [];
    return tasks.filter((t) => {
      if (t.deleted) return false;
      
      // Marked as Maker, Checker, or Approver
      const isAllocated =
        t.assignedToMakerId === selectedUserId ||
        t.checkerId === selectedUserId ||
        t.approverId === selectedUserId;

      if (!isAllocated) return false;

      // Active status only (not Completed or Closed)
      const isActive =
        t.taskStatus !== TaskStatus.FiledCompleted &&
        t.taskStatus !== TaskStatus.Closed &&
        t.isCompleted !== true;

      // Optional text filter
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const clientObj = clients.find((c) => c.id === t.clientId);
        const cName = clientObj ? clientObj.companyName.toLowerCase() : "";
        const tName = t.taskName.toLowerCase();
        const tDesc = (t.taskDescription || "").toLowerCase();
        const subCat = (t.subCategory || "").toLowerCase();
        const cat = (t.category || "").toLowerCase();
        return (
          cName.includes(query) ||
          tName.includes(query) ||
          tDesc.includes(query) ||
          subCat.includes(query) ||
          cat.includes(query)
        );
      }

      return isActive;
    });
  }, [tasks, selectedUserId, searchQuery, clients]);

  // Completed Tasks for this user (Last 10)
  const last10CompletedTasks = useMemo(() => {
    if (!selectedUserId) return [];
    const completed = tasks.filter((t) => {
      if (t.deleted) return false;
      
      const isAllocated =
        t.assignedToMakerId === selectedUserId ||
        t.checkerId === selectedUserId ||
        t.approverId === selectedUserId;

      if (!isAllocated) return false;

      const isComp =
        t.taskStatus === TaskStatus.FiledCompleted ||
        t.taskStatus === TaskStatus.Closed ||
        t.isCompleted === true;

      return isComp;
    });

    // Sort by completion date or updatedAt descending
    return [...completed]
      .sort((a, b) => {
        const dateA = a.completionDate || a.updatedAt || "";
        const dateB = b.completionDate || b.updatedAt || "";
        return dateB.localeCompare(dateA);
      })
      .slice(0, 10);
  }, [tasks, selectedUserId]);

  // Clients where this user is assigned as Manager or POC
  const managedClients = useMemo(() => {
    if (!selectedUserId) return [];
    return clients.filter((c) => {
      return (
        c.clientStatus !== "Inactive" &&
        (c.assignedManagerId === selectedUserId || c.clientPocId === selectedUserId)
      );
    });
  }, [clients, selectedUserId]);

  return (
    <div className="space-y-6" id="user_level_view_container">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-indigo-600" />
            User Level View
          </h2>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Access, compile, and visualize all tasks and client mappings allocated to any team member in real-time.
          </p>
        </div>

        {/* User Select Dropdown */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">
            Select Member:
          </label>
          <div className="relative">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-bold text-slate-800 transition shadow-xs cursor-pointer min-w-[220px]"
            >
              {sortedUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.role})
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Selected User Profile Summary Mini-card */}
      {selectedUser && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-indigo-950/40 grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
          <div className="flex items-center gap-4 col-span-2">
            <div className="w-14 h-14 rounded-full bg-indigo-500/20 border-2 border-indigo-400 flex items-center justify-center font-black text-lg text-indigo-200 uppercase shadow-inner">
              {selectedUser.fullName.substring(0, 2)}
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-tight text-white">{selectedUser.fullName}</h3>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <span className="px-2.5 py-0.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 rounded text-[10px] font-bold uppercase tracking-wider">
                  {selectedUser.role}
                </span>
                <span className="px-2.5 py-0.5 bg-slate-800 border border-slate-700 text-slate-300 rounded text-[10px] font-bold uppercase tracking-wider">
                  {selectedUser.department}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-indigo-200 border-t md:border-t-0 md:border-l border-indigo-900/50 pt-4 md:pt-0 md:pl-6">
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-semibold text-white/90">{selectedUser.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-semibold text-white/90">{selectedUser.location} Desk</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center border-t md:border-t-0 md:border-l border-indigo-900/50 pt-4 md:pt-0 md:pl-6">
            <div className="bg-indigo-950/45 p-2.5 rounded-xl border border-indigo-900/30">
              <span className="block text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Active</span>
              <span className="text-lg font-black text-white">{activeTasks.length}</span>
            </div>
            <div className="bg-indigo-950/45 p-2.5 rounded-xl border border-indigo-900/30">
              <span className="block text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Clients</span>
              <span className="text-lg font-black text-white">{managedClients.length}</span>
            </div>
            <div className="bg-indigo-950/45 p-2.5 rounded-xl border border-indigo-900/30">
              <span className="block text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Completed</span>
              <span className="text-lg font-black text-white">{last10CompletedTasks.length}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Allocation Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Active Allocated Tasks Column - Span 2 */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            
            {/* Table Header Controls */}
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <h3 className="font-extrabold text-sm text-slate-900 tracking-tight">
                  Active Task Allocations ({activeTasks.length})
                </h3>
              </div>

              {/* Quick Search inside allocations */}
              <div className="relative max-w-xs w-full">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <Search className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  placeholder="Filter allocations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                />
              </div>
            </div>

            {/* Active Allocations Row Form (Table format) */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 font-bold uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3.5">Client</th>
                    <th className="px-5 py-3.5">Filing Name / Details</th>
                    <th className="px-5 py-3.5">Nature / Subcategory</th>
                    <th className="px-5 py-3.5">Your Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {activeTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400 font-semibold">
                        <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        No active task allocations found for this user.
                      </td>
                    </tr>
                  ) : (
                    activeTasks.map((task) => {
                      const client = clients.find((c) => c.id === task.clientId);
                      const isOverdue =
                        task.dueDate < new Date().toISOString().split("T")[0] &&
                        task.taskStatus !== TaskStatus.FiledCompleted &&
                        task.taskStatus !== TaskStatus.Closed;

                      // Identify selected user's role on this task
                      let allocatedRole = "Participant";
                      if (task.assignedToMakerId === selectedUserId) {
                        allocatedRole = "Maker";
                      } else if (task.checkerId === selectedUserId) {
                        allocatedRole = "Checker";
                      } else if (task.approverId === selectedUserId) {
                        allocatedRole = "Approver";
                      }

                      // Determine if it is a retainer client task
                      const isRetainer = !!task.scope;

                      return (
                        <tr key={task.id} className="hover:bg-slate-50/55 transition duration-150">
                          {/* Client Company */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <div className={`p-1.5 rounded-lg shrink-0 ${isRetainer ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-700"}`}>
                                {isRetainer ? <Briefcase className="w-3.5 h-3.5" /> : <Building className="w-3.5 h-3.5" />}
                              </div>
                              <div>
                                <span className="font-extrabold text-slate-900 block max-w-[150px] truncate" title={client?.companyName || "N/A"}>
                                  {client ? client.companyName : "Startup Movers Client"}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 tracking-wider">
                                  {isRetainer ? "RETAINER" : "STANDARD"}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Task Name / description */}
                          <td className="px-5 py-4">
                            <div className="space-y-0.5">
                              <span className="font-bold text-slate-800 block line-clamp-1" title={task.taskName}>
                                {task.taskName}
                              </span>
                              {task.taskDescription && (
                                <span className="text-slate-400 text-[10px] block line-clamp-1" title={task.taskDescription}>
                                  {task.taskDescription}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Subcategory / Category */}
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-650 rounded text-[10px] font-bold uppercase">
                              <Tag className="w-2.5 h-2.5 text-slate-400" />
                              {task.subCategory || task.taskType || "Others"}
                            </span>
                          </td>

                          {/* User Role */}
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                allocatedRole === "Maker"
                                  ? "bg-blue-50 text-blue-700 border border-blue-100"
                                  : allocatedRole === "Checker"
                                  ? "bg-amber-50 text-amber-700 border border-amber-100"
                                  : "bg-purple-50 text-purple-700 border border-purple-100"
                              }`}
                            >
                              {allocatedRole}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-full font-bold text-[10px] border border-slate-200">
                              <span className={`w-1.5 h-1.5 rounded-full ${isOverdue ? "bg-rose-500 animate-pulse" : "bg-slate-400"}`}></span>
                              {task.taskStatus}
                            </span>
                          </td>

                          {/* Due Date */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1 text-slate-600 font-mono font-bold">
                              <Clock className={`w-3.5 h-3.5 ${isOverdue ? "text-rose-600" : "text-slate-400"}`} />
                              <span className={isOverdue ? "text-rose-600 font-black" : ""}>
                                {task.dueDate}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>

        {/* Client Accounts & POC Assignments Column - Span 1 */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden flex flex-col h-full min-h-[400px]">
            
            <div className="p-5 border-b border-slate-100 flex items-center gap-2">
              <Building className="w-4 h-4 text-indigo-600" />
              <h3 className="font-extrabold text-sm text-slate-900 tracking-tight">
                Client Base Mappings ({managedClients.length})
              </h3>
            </div>

            <div className="p-4 flex-1 overflow-y-auto max-h-[500px] space-y-3">
              {managedClients.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 text-slate-400">
                  <Users className="w-8 h-8 text-slate-300 mb-2 stroke-[1.5]" />
                  <p className="text-xs font-semibold">No direct client mappings assigned.</p>
                  <p className="text-[10px] text-slate-400 mt-1 px-4">
                    This member is not marked as the main Client Manager or Client POC in the Client Database.
                  </p>
                </div>
              ) : (
                managedClients.map((client) => {
                  const isManager = client.assignedManagerId === selectedUserId;
                  const isPoc = client.clientPocId === selectedUserId;

                  return (
                    <div
                      key={client.id}
                      className="p-3.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-200/60 rounded-xl transition flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <h4 className="font-bold text-xs text-slate-800 line-clamp-1">{client.companyName}</h4>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                          <span>{client.entityType}</span>
                          <span>•</span>
                          <span>{client.state}</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        {isManager && (
                          <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-150 text-indigo-700 rounded text-[9px] font-extrabold uppercase text-center">
                            Manager
                          </span>
                        )}
                        {isPoc && (
                          <span className="px-2 py-0.5 bg-teal-50 border border-teal-150 text-teal-700 rounded text-[9px] font-extrabold uppercase text-center">
                            POC
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>

      </div>

      {/* Down Side: Last 10 Completed Tasks of selected user */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        
        <div className="p-5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/40">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <h3 className="font-extrabold text-sm text-slate-900 tracking-tight">
            Last 10 Completed Tasks
          </h3>
          <span className="text-[10px] font-bold font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
            History Ledger
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/30 border-b border-slate-100 font-bold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3.5">Client Name</th>
                <th className="px-5 py-3.5">Task Name / Filing Details</th>
                <th className="px-5 py-3.5">Subcategory</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Filing SRN / ARN</th>
                <th className="px-5 py-3.5">Completed On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {last10CompletedTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400 font-semibold">
                    <FileCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No completed tasks found in history for this user.
                  </td>
                </tr>
              ) : (
                last10CompletedTasks.map((task) => {
                  const client = clients.find((c) => c.id === task.clientId);
                  const isRetainer = !!task.scope;

                  return (
                    <tr key={task.id} className="hover:bg-slate-50/40 transition duration-150">
                      {/* Client */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 block max-w-[160px] truncate" title={client?.companyName || "N/A"}>
                            {client ? client.companyName : "Startup Movers Client"}
                          </span>
                          {isRetainer && (
                            <span className="text-[8px] bg-amber-50 text-amber-700 font-extrabold px-1 py-0.2 rounded border border-amber-100 uppercase shrink-0">
                              Ret
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Task Name */}
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-slate-700 line-clamp-1" title={task.taskName}>
                          {task.taskName}
                        </span>
                      </td>

                      {/* Subcategory */}
                      <td className="px-5 py-3.5">
                        <span className="text-slate-500 font-medium">
                          {task.subCategory || task.taskType || "Others"}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full font-bold text-[10px]">
                          {task.taskStatus}
                        </span>
                      </td>

                      {/* Filing SRN/ARN */}
                      <td className="px-5 py-3.5">
                        <span className="font-mono font-bold text-slate-500">
                          {task.filingSrnArn || "—"}
                        </span>
                      </td>

                      {/* Completed Date */}
                      <td className="px-5 py-3.5">
                        <span className="text-slate-650 font-semibold">
                          {task.completionDate || task.filingDate || task.updatedAt?.split("T")[0] || "Completed"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}

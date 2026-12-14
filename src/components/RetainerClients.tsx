/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";
import { Role, Task, TaskStatus, Priority, Dependency, EscalationLevel, Client } from "../types";
import {
  Briefcase,
  Plus,
  Search,
  CheckCircle,
  Calendar,
  X,
  ChevronDown,
  Check,
  Users,
  MapPin,
  Sparkles,
  Building,
  Clock,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Trash2,
  Download,
  RotateCcw
} from "lucide-react";

// --- Custom Searchable Select Dropdown with Typing Search ---
interface SearchableSelectProps {
  users: any[];
  selectedValue: string;
  onChange: (value: string) => void;
  placeholder: string;
}

function SearchableSelect({ users, selectedValue, onChange, placeholder }: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedUser = users.find((u) => u.id === selectedValue);

  const filteredUsers = useMemo(() => {
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          setSearchQuery("");
        }}
        className="w-full text-left bg-white border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 flex items-center justify-between shadow-2xs transition"
      >
        <span className="truncate">{selectedUser ? selectedUser.fullName : placeholder}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg p-2 space-y-2 max-h-60 overflow-y-auto">
          <input
            type="text"
            placeholder="Search member name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-2.5 py-1.5 border border-slate-150 rounded-lg text-xs outline-none focus:border-indigo-500 bg-slate-50 focus:bg-white transition"
            autoFocus
          />
          <div className="space-y-0.5">
            {filteredUsers.length === 0 ? (
              <div className="p-2 text-center text-xs text-slate-400">No members found</div>
            ) : (
              filteredUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    onChange(u.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-between ${
                    u.id === selectedValue
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="truncate">{u.fullName}</span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase shrink-0 ml-2">
                    {u.role}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// --- Main RetainerClients Component ---
export default function RetainerClients() {
  const { clients, users, tasks, currentUser, saveTask, deleteTask } = useApp();

  // Selected view filter/search
  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [selectedGroupScope, setSelectedGroupScope] = useState<string>("");

  // Creation panel slide-over open
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Custom Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {}
  });

  // Create Task Form State
  const [newTaskName, setNewTaskName] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [newInternalDueDate, setNewInternalDueDate] = useState("");
  const [newCategory, setNewCategory] = useState("ROC");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [createSearchQuery, setCreateSearchQuery] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const isHeadOrAdmin = useMemo(() => {
    return (
      currentUser?.role === Role.Head ||
      currentUser?.role === Role.Manager ||
      currentUser?.email?.toLowerCase() === "avinashcstool@gmail.com"
    );
  }, [currentUser]);

  // Filter Retainer tasks from active pool
  const retainerTasks = useMemo(() => {
    return tasks.filter(
      (t) =>
        !t.deleted &&
        (t.category === "Retainer" || t.scope?.startsWith("ret_gp_"))
    );
  }, [tasks]);

  // Group task instances by scope (retainerGroupId)
  const groupedTasks = useMemo(() => {
    const groups: Record<
      string,
      {
        scope: string;
        taskName: string;
        dueDate: string;
        internalDueDate: string;
        category: string;
        createdAt: string;
        tasksList: Task[];
      }
    > = {};

    retainerTasks.forEach((t) => {
      const scope = t.scope || "";
      if (!scope) return;

      if (!groups[scope]) {
        groups[scope] = {
          scope,
          taskName: t.taskName,
          dueDate: t.dueDate,
          internalDueDate: t.internalDueDate || "",
          category: t.category || "Retainer",
          createdAt: t.createdAt,
          tasksList: []
        };
      }
      groups[scope].tasksList.push(t);
    });

    const sorted = Object.values(groups).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    
    return sorted;
  }, [retainerTasks]);

  // Automatically select the first retainer task group if none is selected, or if current was deleted
  useEffect(() => {
    if (groupedTasks.length > 0) {
      const exists = groupedTasks.some((g) => g.scope === selectedGroupScope);
      if (!selectedGroupScope || !exists) {
        setSelectedGroupScope(groupedTasks[0].scope);
      }
    } else {
      setSelectedGroupScope("");
    }
  }, [groupedTasks, selectedGroupScope]);

  // Tasks belonging to the selected retainer group
  const activeGroupTasks = useMemo(() => {
    return retainerTasks.filter((t) => t.scope === selectedGroupScope);
  }, [retainerTasks, selectedGroupScope]);

  // Client list directory for bottom row form listing
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchSearch =
        c.companyName.toLowerCase().includes(clientSearchQuery.toLowerCase()) ||
        c.pan.toLowerCase().includes(clientSearchQuery.toLowerCase()) ||
        c.clientSpocName.toLowerCase().includes(clientSearchQuery.toLowerCase());
      return matchSearch;
    });
  }, [clients, clientSearchQuery]);

  // List of active/whitelisted clients for create task assignment
  const creatableClients = useMemo(() => {
    return clients.filter((c) =>
      c.companyName.toLowerCase().includes(createSearchQuery.toLowerCase())
    );
  }, [clients, createSearchQuery]);

  // Toggle company checkbox in creation form
  const handleToggleClientSelection = (clientId: string) => {
    if (selectedClientIds.includes(clientId)) {
      setSelectedClientIds(selectedClientIds.filter((id) => id !== clientId));
    } else {
      setSelectedClientIds([...selectedClientIds, clientId]);
    }
  };

  const handleSelectAllClients = () => {
    setSelectedClientIds(clients.map((c) => c.id));
  };

  const handleDeselectAllClients = () => {
    setSelectedClientIds([]);
  };

  // Create Tasks Action
  const handleCreateRetainerTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!newTaskName.trim()) {
      setFormError("Please enter a task name.");
      return;
    }
    if (!newDueDate) {
      setFormError("Please set a valid final due date.");
      return;
    }
    if (!newInternalDueDate) {
      setFormError("Please set a valid internal due date.");
      return;
    }
    if (selectedClientIds.length === 0) {
      setFormError("Please select at least one company to apply this task.");
      return;
    }

    // Block duplicate streams: same normalised name + same due date for an overlapping company
    const normaliseName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
    const duplicateTasks = retainerTasks.filter(
      (t) =>
        normaliseName(t.taskName) === normaliseName(newTaskName) &&
        t.dueDate === newDueDate &&
        selectedClientIds.includes(t.clientId)
    );
    if (duplicateTasks.length > 0) {
      const overlappingCompanies = Array.from(
        new Set(
          duplicateTasks.map(
            (t) => clients.find((c) => c.id === t.clientId)?.companyName || "Unknown Company"
          )
        )
      );
      setFormError(
        `Duplicate blocked: "${newTaskName.trim()}" with due date ${newDueDate} already exists for ${overlappingCompanies.join(", ")}. Please change the task name or due date, or remove those companies from the selection.`
      );
      return;
    }

    try {
      const retainerGroupId = `ret_gp_${Date.now()}`;
      const nowString = new Date().toISOString();

      // Create a task object for each selected client
      for (const clientId of selectedClientIds) {
        const taskId = `task_ret_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        
        const newTask: Task = {
          id: taskId,
          matterId: "retainer_matter",
          clientId: clientId,
          taskName: newTaskName.trim(),
          taskType: newCategory as any,
          taskDescription: newTaskDescription.trim(),
          taskStatus: TaskStatus.Open,
          priority: Priority.Normal,
          isCriticalFiling: false,
          dueDate: newDueDate,
          internalDueDate: newInternalDueDate,
          assignedToMakerId: "", // unassigned initially
          checkerId: "", // unassigned initially
          approverId: currentUser?.id || "user_head_1",
          createdBy: currentUser?.id || "user_head_1",
          assignedDate: new Date().toISOString().split("T")[0],
          dependency: Dependency.None,
          escalationLevel: EscalationLevel.None,
          category: "Retainer",
          scope: retainerGroupId,
          createdAt: nowString,
          updatedAt: nowString
        };

        await saveTask(newTask);
      }

      setFormSuccess("Retainer tasks successfully propagated for selected companies!");
      
      // Clear form
      setNewTaskName("");
      setNewTaskDescription("");
      setNewDueDate("");
      setNewInternalDueDate("");
      setSelectedClientIds([]);
      setCreateSearchQuery("");
      
      // Select the newly created task group
      setSelectedGroupScope(retainerGroupId);

      // Close panel after short delay
      setTimeout(() => {
        setIsCreateOpen(false);
        setFormSuccess("");
      }, 1500);

    } catch (err: any) {
      console.error("Retainer creation failed", err);
      setFormError("Failed to save retainer tasks. Please check connectivity.");
    }
  };

  // Toggle individual task completed status in matrix.
  // NOTE: never pass `undefined` values to saveTask — Firestore setDoc rejects them,
  // which previously made unchecking (undo) silently fail. Omit the keys instead.
  const handleToggleTaskCompletion = async (task: Task, isChecked: boolean) => {
    const { completionDate: _oldCompletionDate, reviewStatus: _oldReviewStatus, ...rest } = task;
    const updatedTask: Task = {
      ...rest,
      isCompleted: isChecked,
      taskStatus: isChecked
        ? TaskStatus.FiledCompleted
        : task.assignedToMakerId
          ? TaskStatus.InProgress
          : TaskStatus.Open,
      updatedAt: new Date().toISOString()
    };
    if (isChecked) {
      updatedTask.completionDate = new Date().toISOString().split("T")[0];
      if (task.reviewStatus !== undefined) {
        updatedTask.reviewStatus = task.reviewStatus;
      }
    }
    // When unchecking, completionDate and reviewStatus stay omitted (cleared),
    // so a wrongly-completed row returns to Pending and can be reworked/reviewed.
    await saveTask(updatedTask);
  };

  // Update Maker (Assignee)
  const handleUpdateMaker = async (task: Task, makerId: string) => {
    const updatedTask: Task = {
      ...task,
      assignedToMakerId: makerId,
      taskStatus: task.taskStatus === TaskStatus.Open ? TaskStatus.Assigned : task.taskStatus,
      updatedAt: new Date().toISOString()
    };
    await saveTask(updatedTask);
  };

  // Update Checker (Reviewer)
  const handleUpdateChecker = async (task: Task, reviewerId: string) => {
    const updatedTask: Task = {
      ...task,
      checkerId: reviewerId,
      updatedAt: new Date().toISOString()
    };
    await saveTask(updatedTask);
  };

  // Delete Entire Stream
  const handleDeleteEntireGroup = (groupScope: string) => {
    const tasksToDelete = retainerTasks.filter((t) => t.scope === groupScope);
    const streamName =
      groupedTasks.find((g) => g.scope === groupScope)?.taskName ||
      tasksToDelete[0]?.taskName ||
      "this stream";
    setConfirmModal({
      isOpen: true,
      title: "Delete Retainer Stream?",
      message: `Are you sure you want to delete the stream "${streamName}"? This will permanently delete ${tasksToDelete.length} task(s) across ${tasksToDelete.length} compan${tasksToDelete.length === 1 ? "y" : "ies"}. This cannot be undone.`,
      onConfirm: async () => {
        try {
          // Execute all deletions in parallel for maximum responsiveness
          await Promise.all(tasksToDelete.map((t) => deleteTask(t.id)));
          setSelectedGroupScope("");
        } catch (err) {
          console.error("Failed to delete retainer tasks group:", err);
        } finally {
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Delete Specific Task
  const handleDeleteSingleTask = (taskId: string) => {
    const taskToDelete = retainerTasks.find((t) => t.id === taskId);
    const companyName =
      clients.find((c) => c.id === taskToDelete?.clientId)?.companyName || "Unknown Company";
    const streamName = taskToDelete?.taskName || "this stream";
    setConfirmModal({
      isOpen: true,
      title: "Delete Task Instance?",
      message: `Are you sure you want to delete "${streamName}" for ${companyName}? This removes only this company's row from the stream and cannot be undone.`,
      onConfirm: async () => {
        try {
          await deleteTask(taskId);
        } catch (err) {
          console.error("Failed to delete task instance:", err);
        } finally {
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Export the selected stream's matrix (or all retainer rows if none selected) as CSV
  const handleExportCSV = () => {
    const rowsToExport =
      selectedGroupScope && activeGroupTasks.length > 0 ? activeGroupTasks : retainerTasks;
    if (rowsToExport.length === 0) return;

    const escapeCsv = (value: string) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "Company",
      "PAN",
      "Stream/Task Name",
      "Final Due Date",
      "Internal Due Date",
      "Status",
      "Maker",
      "Checker"
    ];
    const rows = rowsToExport.map((t) => {
      const client = clients.find((c) => c.id === t.clientId);
      const isDone = t.isCompleted || t.taskStatus === TaskStatus.FiledCompleted;
      return [
        client?.companyName || "Unknown Company",
        client?.pan || "",
        t.taskName || "",
        t.dueDate || "",
        t.internalDueDate || "",
        isDone ? "Completed" : "Pending",
        users.find((u) => u.id === t.assignedToMakerId)?.fullName || "Unassigned",
        users.find((u) => u.id === t.checkerId)?.fullName || "Unassigned"
      ];
    });

    // UTF-8 BOM so Excel opens the file with correct encoding
    const csvContent =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const streamName =
      selectedGroupScope && activeGroupTasks.length > 0
        ? groupedTasks.find((g) => g.scope === selectedGroupScope)?.taskName || "stream"
        : "all-streams";
    const safeStreamName =
      streamName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "stream";
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `retainer-${safeStreamName}-${new Date().toISOString().substring(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto" id="retainer_clients_desk">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-650 rounded-xl">
              <Briefcase className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Retainer Clients Workspace
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 max-w-xl">
            Streamlined recurring compliance engine. Group-create regulatory tasks across multiple
            companies, oversee completion matrix logs, and allocate execution teams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={retainerTasks.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100/85 text-indigo-700 rounded-xl text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
            title={
              selectedGroupScope
                ? "Export the selected stream as CSV"
                : "Export all retainer tasks as CSV"
            }
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {isHeadOrAdmin && (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/15 transition duration-200 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Retainer Task</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION 1: Top created tasks in row form */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Active Retainer Task Streams
            </h3>
          </div>
          <span className="text-[10px] bg-slate-100 font-bold px-2.5 py-1 rounded-full text-slate-600">
            {groupedTasks.length} Active Streams
          </span>
        </div>

        {groupedTasks.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm text-center">
            <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-3" />
            <p className="text-xs font-semibold text-slate-700">No retainer tasks logged yet</p>
            <p className="text-[10px] text-slate-400 mt-1 max-w-xs mx-auto">
              {isHeadOrAdmin
                ? 'Click "Create Retainer Task" above to mass-launch compliance requirements for multiple companies.'
                : "Active operations will show up here once configured by the Head Desk."}
            </p>
          </div>
        ) : (
          <div className="flex items-stretch gap-4 overflow-x-auto pb-3 pt-1 scrollbar-thin scrollbar-thumb-slate-200">
            {groupedTasks.map((g) => {
              const isActive = selectedGroupScope === g.scope;
              const completedCount = g.tasksList.filter((t) => t.isCompleted).length;
              const totalCount = g.tasksList.length;
              const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

              return (
                <button
                  key={g.scope}
                  onClick={() => setSelectedGroupScope(g.scope)}
                  className={`w-72 text-left p-4.5 rounded-2xl border transition-all duration-200 flex flex-col justify-between shrink-0 relative ${
                    isActive
                      ? "bg-slate-900 border-indigo-500 shadow-md shadow-indigo-500/10 text-white translate-y-[-2px]"
                      : "bg-white border-slate-100 hover:border-slate-250 text-slate-800 shadow-sm"
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-3.5 right-3.5 h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  )}

                  <div className="space-y-1">
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        isActive ? "bg-indigo-500/20 text-indigo-300" : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {g.category}
                    </span>
                    <h4 className="font-bold text-xs line-clamp-1 mt-2.5">{g.taskName}</h4>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between text-[10px] font-medium opacity-80">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-indigo-400" />
                        <span>Due: {g.dueDate}</span>
                      </div>
                      <span className="font-mono">
                        {completedCount}/{totalCount} Completed
                      </span>
                    </div>

                    {/* Simple Progress Bar */}
                    <div className="w-full bg-slate-200/40 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          progressPct === 100 ? "bg-emerald-500" : "bg-indigo-500"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      ></div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: Active task details - Three Columns Matrix */}
      {selectedGroupScope && activeGroupTasks.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden space-y-0">
          {/* Active Matrix Header */}
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-650" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Execution & Assignment Matrix
                </h3>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Currently tracking:{" "}
                <span className="font-bold text-slate-700">
                  {groupedTasks.find((g) => g.scope === selectedGroupScope)?.taskName}
                </span>{" "}
                across {activeGroupTasks.length} companies.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
              <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-xl">
                Final Due: {activeGroupTasks[0]?.dueDate}
              </span>
              <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-xl">
                Internal Due: {activeGroupTasks[0]?.internalDueDate || "N/A"}
              </span>
              {isHeadOrAdmin && (
                <button
                  type="button"
                  onClick={() => handleDeleteEntireGroup(selectedGroupScope)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 border border-rose-100 hover:bg-rose-100/80 text-rose-700 rounded-xl text-xs font-bold transition duration-150"
                  title="Delete Entire Retainer Stream"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Stream</span>
                </button>
              )}
            </div>
          </div>

          {/* Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/20 text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                  <th className="py-3 px-5">Company Name / Desk</th>
                  <th className="py-3 px-5 w-44 text-center">Status (Done)</th>
                  <th className="py-3 px-5 w-60">Executed By (Maker)</th>
                  <th className="py-3 px-5 w-60">Reviewer Name (Checker)</th>
                  {isHeadOrAdmin && <th className="py-3 px-5 w-16 text-center">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {activeGroupTasks.map((t) => {
                  const client = clients.find((c) => c.id === t.clientId);
                  const isDone = t.isCompleted || t.taskStatus === TaskStatus.FiledCompleted;

                  return (
                    <tr
                      key={t.id}
                      className={`hover:bg-slate-50/50 transition duration-150 ${
                        isDone ? "bg-emerald-50/15" : ""
                      }`}
                    >
                      {/* Client row identifier */}
                      <td className="py-4.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 bg-slate-100 text-slate-650 rounded-lg shrink-0">
                            <Building className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-xs block">
                              {client ? client.companyName : "Unknown Company"}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium block">
                              PAN: {client?.pan || "N/A"} | State: {client?.state || "N/A"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Column 1: Checkbox */}
                      <td className="py-4.5 px-5 text-center">
                        <div className="flex items-center justify-center">
                          <label className="relative flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isDone}
                              onChange={(e) => handleToggleTaskCompletion(t, e.target.checked)}
                              className="sr-only peer"
                            />
                            <div className="w-5 h-5 bg-white border-2 border-slate-200 peer-focus:outline-none rounded-md transition peer-checked:bg-emerald-500 peer-checked:border-emerald-500 flex items-center justify-center hover:border-slate-350 shadow-2xs">
                              {isDone && <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" />}
                            </div>
                            <span className="ml-2 text-xs font-semibold text-slate-600 select-none hidden sm:inline">
                              {isDone ? "Completed" : "Pending"}
                            </span>
                          </label>
                          {isDone && (
                            <button
                              type="button"
                              onClick={() => handleToggleTaskCompletion(t, false)}
                              className="ml-2 inline-flex items-center gap-1 px-2 py-1 bg-amber-50 border border-amber-100 hover:bg-amber-100/80 text-amber-700 rounded-lg text-[10px] font-bold transition"
                              title="Undo completion and move this row back to Pending"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reopen</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Column 2: Searchable Maker Dropdown */}
                      <td className="py-4.5 px-5">
                        <SearchableSelect
                          users={users}
                          selectedValue={t.assignedToMakerId}
                          onChange={(val) => handleUpdateMaker(t, val)}
                          placeholder="Select Maker..."
                        />
                      </td>

                      {/* Column 3: Searchable Reviewer Dropdown */}
                      <td className="py-4.5 px-5">
                        <SearchableSelect
                          users={users}
                          selectedValue={t.checkerId}
                          onChange={(val) => handleUpdateChecker(t, val)}
                          placeholder="Select Reviewer..."
                        />
                      </td>

                      {/* Column 4: Actions (Delete individual task) */}
                      {isHeadOrAdmin && (
                        <td className="py-4.5 px-5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteSingleTask(t.id)}
                            className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition"
                            title="Delete this task instance"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: Retainer Clients List Directory (Row form) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Retainer Clients Directory
            </h3>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Comprehensive list of retainer client profiles recorded in active operational rotation.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </span>
            <input
              type="text"
              placeholder="Filter by company name, PAN, SPOC..."
              value={clientSearchQuery}
              onChange={(e) => setClientSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-xl text-xs font-medium outline-none bg-slate-50/50 focus:bg-white transition"
            />
          </div>
        </div>

        {filteredClients.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <Building className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-xs font-semibold">No clients match your filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                  <th className="py-3 px-5">Company Name</th>
                  <th className="py-3 px-5">Incorporation Details</th>
                  <th className="py-3 px-5">Primary SPOC Info</th>
                  <th className="py-3 px-5 text-right">Relationship Desk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredClients.map((c) => {
                  const manager = users.find((u) => u.id === c.assignedManagerId);

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/30 transition duration-150">
                      {/* Name of Client in Row Form */}
                      <td className="py-4.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-indigo-50/60 rounded-xl flex items-center justify-center text-indigo-650 shrink-0 font-bold text-xs border border-indigo-100">
                            {c.companyName.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-xs block">
                              {c.companyName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                              {c.entityType} • {c.primaryCategory}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4.5 px-5">
                        <div className="space-y-0.5 text-xs">
                          <div className="font-medium text-slate-700">CIN: {c.cinLlpin}</div>
                          <div className="text-[10px] text-slate-400 font-semibold">
                            Inc. Date: {c.incorporationDate}
                          </div>
                        </div>
                      </td>

                      <td className="py-4.5 px-5">
                        <div className="space-y-0.5 text-xs">
                          <div className="font-semibold text-slate-800">{c.clientSpocName}</div>
                          <div className="text-[10px] text-slate-500">{c.clientSpocEmail}</div>
                        </div>
                      </td>

                      <td className="py-4.5 px-5 text-right">
                        <div className="inline-flex flex-col items-end">
                          <span className="text-xs font-bold text-slate-700">
                            {manager ? manager.fullName : "Unassigned"}
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-indigo-400" />
                            {manager ? manager.location : "HQ Noida"} Desk
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over Side Panel for Creating Tasks (Multiple Companies) */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs transition duration-300">
          <div className="w-full max-w-xl bg-white h-full flex flex-col justify-between shadow-2xl animate-slide-in relative border-l border-slate-100">
            
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm tracking-tight">Create Retainer Task Matrix</h3>
                  <p className="text-[10px] text-slate-400">Launch a task with custom due dates for multiple companies</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleCreateRetainerTask} className="flex-1 overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2.5 animate-bounce">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold rounded-xl flex items-center gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* Task Name */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  Task Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. FY 2025-26 Annual Secretarial Filing"
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 transition font-medium text-slate-800"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  Operational Guidelines (Description)
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide scope, guidelines or checklist references for execution teams..."
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 transition font-medium text-slate-800"
                />
              </div>

              {/* Category, Due dates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Task Type
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none focus:border-indigo-500 transition bg-white"
                  >
                    <option value="ROC">ROC</option>
                    <option value="FEMA">FEMA</option>
                    <option value="Legal">Legal</option>
                    <option value="Secretarial">Secretarial</option>
                    <option value="Billing">Billing</option>
                    <option value="ClientFollowUp">Follow-up</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Final Due Date *
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 transition font-medium text-slate-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Internal Due Date *
                  </label>
                  <input
                    type="date"
                    value={newInternalDueDate}
                    onChange={(e) => setNewInternalDueDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 transition font-medium text-slate-700"
                  />
                </div>
              </div>

              {/* Companies selector */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Target Companies ({selectedClientIds.length} Selected) *
                  </label>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={handleSelectAllClients}
                      className="text-indigo-600 hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={handleDeselectAllClients}
                      className="text-rose-600 hover:underline"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Filter target companies list..."
                  value={createSearchQuery}
                  onChange={(e) => setCreateSearchQuery(e.target.value)}
                  className="w-full text-xs px-3.5 py-2 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 transition font-medium text-slate-800 bg-slate-50/50 focus:bg-white mb-2"
                />

                <div className="border border-slate-100 rounded-xl max-h-56 overflow-y-auto divide-y divide-slate-50 p-2 bg-slate-50/20">
                  {creatableClients.map((c) => {
                    const isChecked = selectedClientIds.includes(c.id);

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleToggleClientSelection(c.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition ${
                          isChecked
                            ? "bg-indigo-50/40 text-indigo-700"
                            : "text-slate-650 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate mr-3">
                          <div className="w-4.5 h-4.5 bg-white border border-slate-200 rounded flex items-center justify-center">
                            {isChecked && (
                              <Check className="w-3.5 h-3.5 text-indigo-600 stroke-[3]" />
                            )}
                          </div>
                          <span className="truncate">{c.companyName}</span>
                        </div>
                        <span className="text-[9px] text-slate-400 uppercase font-bold shrink-0">
                          {c.state}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>

            {/* Footer Buttons */}
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3.5">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-4.5 py-2.5 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateRetainerTask}
                className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/10 transition"
              >
                Create Tasks Group
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 flex-1">
                <h3 className="text-base font-bold text-slate-900">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition duration-150"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm();
                }}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/10 transition duration-150"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

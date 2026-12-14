import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";
import {
  Task,
  TaskStatus,
  User,
  Role
} from "../types";
import {
  CheckCircle,
  AlertCircle,
  X,
  ShieldAlert,
  Briefcase,
  Users,
  MessageSquare,
  Building2,
  Clock,
  Check,
  RotateCcw,
  CheckSquare,
  Bookmark,
  ArrowRight,
  DollarSign,
  UserCheck,
  Sparkles,
  MapPin
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function ManagerApprovalWindow() {
  const {
    tasks,
    users,
    clients,
    currentUser,
    saveTask,
    saveClient,
    subtasks,
    setActiveView
  } = useApp();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [locFilter, setLocFilter] = useState("All");
  const [pocSelections, setPocSelections] = useState<Record<string, string>>({});
  const [pocSaveFlags, setPocSaveFlags] = useState<Record<string, boolean>>({});
  const [pocAssigningId, setPocAssigningId] = useState<string | null>(null);
  const [pocMessage, setPocMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // 1. Role Gate: Restrict entire view on load.
  // Allowed: admin, head, manager
  const hasAccess = useMemo(() => {
    if (!currentUser) return false;
    const roleLower = currentUser.role?.toLowerCase() || "";
    const emailLower = currentUser.email?.toLowerCase() || "";
    
    return (
      roleLower === "head" ||
      roleLower === "manager" ||
      roleLower === "admin" ||
      currentUser.role === Role.Head ||
      currentUser.role === Role.Manager ||
      emailLower === "avinashcstool@gmail.com" ||
      emailLower === "avinashrao333@gmail.com" ||
      emailLower === "casambhavmehrotra@gmail.com"
    );
  }, [currentUser]);

  // 2. Pipeline Filtering:
  // Show only tasks where:
  // - status is "Review pending", "Completed billing pending", or "Completed"
  // - AND task.reviewStatus === 'reviewed' (cleared TL review)
  // - AND !task.deleted
  // - AND !task.isCompleted
  const managerQueueTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (task.deleted) return false;
      if (task.isCompleted) return false;
      if (task.reviewStatus !== "reviewed") return false;

      // Location Filter
      if (locFilter !== "All") {
        const assignee = users.find((u) => u.id === task.assignedToMakerId);
        if (!assignee || assignee.location !== locFilter) return false;
      }

      const status = task.taskStatus;
      const isReviewPending =
        status === TaskStatus.UnderReview ||
        status?.toLowerCase() === "review pending" ||
        status?.toLowerCase() === "under review";

      const isBillingPending =
        status === TaskStatus.OnHold ||
        status?.toLowerCase() === "completed billing pending" ||
        status?.toLowerCase() === "on hold";

      const isCompleted =
        status === TaskStatus.FiledCompleted ||
        status === TaskStatus.Closed ||
        status?.toLowerCase() === "completed" ||
        status?.toLowerCase() === "filed-completed" ||
        status?.toLowerCase() === "closed";

      return isReviewPending || isBillingPending || isCompleted;
    });
  }, [tasks, users, locFilter]);

  // POC Missing queue: calendar-generated tasks whose company has no
  // Secretarial POC yet. Manager/Head assigns a maker from here.
  const pocMissingTasks = useMemo(() => {
    return tasks.filter(
      (task) =>
        (task as any).assignmentQueue === "POC_MISSING" &&
        !task.assignedToMakerId &&
        !task.deleted
    );
  }, [tasks]);

  // 3. Live Pending Load Indicator (Top-Right):
  // Display active managers and count of tasks assigned to them within this queue.
  // Suppress any manager with a count of 0. Highlight "Unassigned" in soft amber.
  const activeManagersLoad = useMemo(() => {
    // Managers are users with Manager, Head, Admin roles
    const managerUsers = users.filter((u) => {
      const r = u.role?.toLowerCase();
      return r === "manager" || r === "head" || r === "admin" || u.role === Role.Manager || u.role === Role.Head;
    });

    const managerCounts: Record<string, { user: User; count: number }> = {};
    managerUsers.forEach((mu) => {
      managerCounts[mu.id] = { user: mu, count: 0 };
    });

    let unassignedCount = 0;

    managerQueueTasks.forEach((task) => {
      if (task.approverId && managerCounts[task.approverId]) {
        managerCounts[task.approverId].count += 1;
      } else {
        unassignedCount += 1;
      }
    });

    const list = Object.values(managerCounts).filter((item) => item.count > 0);

    return {
      managersWithTasks: list,
      unassignedCount
    };
  }, [users, managerQueueTasks]);

  // Handlers
  const handleSelectTask = (task: Task) => {
    setSelectedTask(task);
    setRejectReason("");
    setMessage(null);
  };

  const handleClosePanel = () => {
    setSelectedTask(null);
    setRejectReason("");
    setMessage(null);
  };

  // Assign a maker to a POC-missing task, optionally saving that person
  // as the client's Secretarial POC for future calendar tasks.
  const handleAssignPocMissing = async (task: Task) => {
    const makerId = pocSelections[task.id];
    if (!makerId) {
      setPocMessage({ type: "error", text: "Please select a maker first." });
      return;
    }
    setPocAssigningId(task.id);
    setPocMessage(null);
    try {
      // Omit assignmentQueue entirely (never pass undefined to Firestore).
      const { assignmentQueue: _removedQueue, ...taskWithoutQueue } = task as any;
      const updatedTask: Task = {
        ...taskWithoutQueue,
        assignedToMakerId: makerId,
        taskStatus:
          task.taskStatus === TaskStatus.Open ? TaskStatus.Assigned : task.taskStatus,
        updatedAt: new Date().toISOString()
      };
      await saveTask(updatedTask);

      const saveAsPoc = pocSaveFlags[task.id] !== false;
      const client = clients.find((c) => c.id === task.clientId);
      if (saveAsPoc && client) {
        await saveClient({ ...client, secretarialPocId: makerId } as any);
      }

      const maker = users.find((u) => u.id === makerId);
      setPocMessage({
        type: "success",
        text: `Assigned to ${maker?.fullName || "selected maker"}${saveAsPoc && client ? ` and saved as Secretarial POC for ${client.companyName}` : ""}.`
      });
    } catch (err: any) {
      setPocMessage({ type: "error", text: err.message || "Failed to assign task." });
    } finally {
      setPocAssigningId(null);
    }
  };

  // Action A: Approve and Close Task
  const handleApproveAndClose = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      const timestamp = new Date().toLocaleDateString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      });
      const noteHeader = `\n[Final Approval & Close by Manager: ${currentUser?.fullName || "Manager"} on ${timestamp}]`;
      const appendedRemarks = rejectReason.trim()
        ? `${noteHeader}\nClosing Notes: ${rejectReason.trim()}\n${selectedTask.remarks || ""}`
        : `${noteHeader}\nTask approved and officially closed.\n${selectedTask.remarks || ""}`;

      const updatedTask: Task = {
        ...selectedTask,
        taskStatus: TaskStatus.Closed,
        isCompleted: true,
        reviewStatus: "approved",
        remarks: appendedRemarks,
        updatedAt: new Date().toISOString()
      };

      await saveTask(updatedTask);
      setMessage({ type: "success", text: "Task officially approved and closed!" });
      
      setTimeout(() => {
        handleClosePanel();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to close task." });
    } finally {
      setSubmitting(false);
    }
  };

  // Action B: Approve and Send to Billing
  const handleApproveAndBilling = async () => {
    if (!selectedTask) return;
    setSubmitting(true);
    try {
      const timestamp = new Date().toLocaleDateString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      });
      const noteHeader = `\n[Approved & Routed to Billing by Manager: ${currentUser?.fullName || "Manager"} on ${timestamp}]`;
      const appendedRemarks = rejectReason.trim()
        ? `${noteHeader}\nBilling Comments: ${rejectReason.trim()}\n${selectedTask.remarks || ""}`
        : `${noteHeader}\nSent to billing department queue.\n${selectedTask.remarks || ""}`;

      const updatedTask: Task = {
        ...selectedTask,
        taskStatus: TaskStatus.OnHold, // Represents "completed billing pending"
        reviewStatus: "approved",
        remarks: appendedRemarks,
        updatedAt: new Date().toISOString()
      };

      await saveTask(updatedTask);
      setMessage({ type: "success", text: "Task routed to the Billing Desk successfully." });

      setTimeout(() => {
        handleClosePanel();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to route to billing." });
    } finally {
      setSubmitting(false);
    }
  };

  // Action C: Send back to Team Leader/Assignee with Feedback
  const handleSendBack = async () => {
    if (!selectedTask) return;
    if (!rejectReason.trim()) {
      setMessage({ type: "error", text: "Please specify rejection notes or feedback to guide correction." });
      return;
    }
    setSubmitting(true);
    try {
      const timestamp = new Date().toLocaleDateString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      });
      const noteHeader = `\n[Rejected & Returned by Manager: ${currentUser?.fullName || "Manager"} on ${timestamp}]`;
      const appendedRemarks = `${noteHeader}\nManager Rejection Notes: ${rejectReason.trim()}\n${selectedTask.remarks || ""}`;

      const updatedTask: Task = {
        ...selectedTask,
        taskStatus: TaskStatus.InProgress, // Reset back to In Progress
        reviewStatus: "rejected", // Mark review status back to rejected
        remarks: appendedRemarks,
        updatedAt: new Date().toISOString()
      };

      await saveTask(updatedTask);
      setMessage({ type: "success", text: "Task returned back to assignee queue with feedback." });

      setTimeout(() => {
        handleClosePanel();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to return task." });
    } finally {
      setSubmitting(false);
    }
  };

  // Helper context fetcher
  const getTaskContext = (task: Task) => {
    const client = clients.find((c) => c.id === task.clientId);
    const assignee = users.find((u) => u.id === task.assignedToMakerId);
    const manager = users.find((u) => u.id === task.approverId);
    const taskSubs = subtasks.filter((s) => s.taskId === task.id);
    const completedSubsCount = taskSubs.filter((s) => s.isCompleted).length;
    const completionPercent = taskSubs.length > 0 
      ? Math.round((completedSubsCount / taskSubs.length) * 100) 
      : 0;

    return { client, assignee, manager, taskSubs, completedSubsCount, completionPercent };
  };

  // Elegant Access Denied Screen
  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 max-w-lg mx-auto text-center" id="manager_gate_access_denied">
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 mb-6 shadow-sm">
          <ShieldAlert className="w-12 h-12" />
        </div>
        <h3 className="font-bold text-slate-900 text-lg tracking-tight mb-2">
          Manager Desk Restricted Area
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed mb-6">
          You are currently logged in with a role that is unauthorized to view the ultimate executive sign-off pipeline. Please request Managerial, Head, or Admin credentials if this is an error.
        </p>
        <button
          onClick={() => setActiveView("Dashboard")}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          <span>Return to Dashboard</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="manager_approval_window_root">
      {/* Header section with live manager indicators */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Briefcase className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-slate-900 text-sm tracking-tight">
              Executive Sign-Off & Manager Pipeline
            </h3>
            {managerQueueTasks.length > 0 && (
              <span className="text-[10px] font-mono bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full font-bold">
                {managerQueueTasks.length} Cleared Audit
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Perform final QA verification, trigger billing pipelines, and grant ultimate official completion clearances.
          </p>
        </div>

        {/* Location & Workloads Combined Area */}
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6 shrink-0">
          {/* Location Filter */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>HQ Desk:</span>
            </div>
            <div className="inline-flex rounded-xl p-0.5 bg-slate-100 border border-slate-200">
              {["All", "Noida", "Bangalore"].map((loc) => (
                <button
                  key={loc}
                  onClick={() => setLocFilter(loc)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                    locFilter === loc
                      ? "bg-slate-900 text-white shadow-xs font-bold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {/* Live Pending Load Indicator Row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mr-1 block">
              Queue Workloads:
            </span>
          
          {/* Active Manager work counts */}
          {activeManagersLoad.managersWithTasks.map(({ user, count }) => (
            <div
              key={user.id}
              className="flex items-center gap-1.5 bg-indigo-50/80 border border-indigo-100/70 rounded-full pl-1.5 pr-2.5 py-1 text-[11px] text-indigo-900 font-semibold"
            >
              {user.photoUrl ? (
                <img
                  src={user.photoUrl}
                  alt={user.fullName}
                  className="w-4 h-4 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-4 h-4 rounded-full bg-indigo-200 text-indigo-700 text-[8px] flex items-center justify-center font-bold">
                  {user.fullName.substring(0, 2)}
                </div>
              )}
              <span>{user.fullName.split(" ")[0]}</span>
              <span className="bg-indigo-600 text-white rounded-full text-[9px] w-4 h-4 flex items-center justify-center font-bold">
                {count}
              </span>
            </div>
          ))}

          {/* Unassigned count indicator */}
          {activeManagersLoad.unassignedCount > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200/80 rounded-full px-2.5 py-1 text-[11px] text-amber-800 font-semibold">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              <span>Unassigned Approvals</span>
              <span className="bg-amber-600 text-white rounded-full text-[9px] w-4 h-4 flex items-center justify-center font-bold">
                {activeManagersLoad.unassignedCount}
              </span>
            </div>
          )}

          {activeManagersLoad.managersWithTasks.length === 0 && activeManagersLoad.unassignedCount === 0 && (
            <span className="text-[10px] text-slate-400 italic">No workloads active in manager queue</span>
          )}
        </div>
        </div>
      </div>

      {/* POC Missing queue: calendar tasks waiting for a maker because
          the company has no Secretarial POC. Manager/Head only (this
          whole view is already role-gated above). */}
      {pocMissingTasks.length > 0 && (
        <div className="mx-6 mt-6 border border-amber-300 bg-amber-50/70 rounded-2xl p-5" id="poc_missing_queue_panel">
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </span>
            <h4 className="font-bold text-slate-900 text-sm tracking-tight">
              POC Missing — Needs Assignment
            </h4>
            <span className="text-[10px] font-mono bg-amber-600 text-white px-2.5 py-0.5 rounded-full font-bold">
              {pocMissingTasks.length}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mb-4">
            These calendar tasks could not be auto-assigned because the company has no Secretarial POC. Pick a maker for each task.
          </p>

          {pocMessage && (
            <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2.5 mb-4 ${
              pocMessage.type === "success"
                ? "bg-emerald-50 border-emerald-100 text-emerald-800"
                : "bg-rose-50 border-rose-100 text-rose-800"
            }`}>
              {pocMessage.type === "success" ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{pocMessage.text}</span>
            </div>
          )}

          <div className="space-y-3">
            {pocMissingTasks.map((task) => {
              const client = clients.find((c) => c.id === task.clientId);
              const selectedMakerId = pocSelections[task.id] || "";
              const saveAsPoc = pocSaveFlags[task.id] !== false;
              return (
                <div
                  key={task.id}
                  className="bg-white border border-amber-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-4"
                  id={`poc_missing_task_${task.id}`}
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-700 truncate">
                        {client?.companyName || "Unknown Company"}
                      </span>
                    </div>
                    <h5 className="font-bold text-xs text-slate-900 leading-snug">
                      {task.taskName}
                    </h5>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>Due {task.dueDate || "Not set"}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                    <select
                      value={selectedMakerId}
                      onChange={(e) =>
                        setPocSelections((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      className="px-3 py-2 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold text-slate-700 transition cursor-pointer"
                      aria-label="Select maker"
                    >
                      <option value="">Select Maker...</option>
                      {[...users]
                        .sort((a, b) => a.fullName.localeCompare(b.fullName))
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} ({u.role})
                          </option>
                        ))}
                    </select>

                    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={saveAsPoc}
                        onChange={(e) =>
                          setPocSaveFlags((prev) => ({ ...prev, [task.id]: e.target.checked }))
                        }
                        className="w-4 h-4 rounded border-slate-300 accent-indigo-600 cursor-pointer"
                      />
                      <span>Also save as client's Secretarial POC</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => handleAssignPocMissing(task)}
                      disabled={!selectedMakerId || pocAssigningId === task.id}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{pocAssigningId === task.id ? "Assigning..." : "Assign"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid container of review tasks */}
      <div className="p-6">
        {managerQueueTasks.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl bg-slate-50/30">
            <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h4 className="font-bold text-slate-700 text-xs">Manager Pipeline Empty</h4>
            <p className="text-[10.5px] text-slate-400 mt-1 max-w-sm mx-auto">
              There are no tasks that have passed Team Leader clearance waiting for final managerial validation.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {managerQueueTasks.map((task) => {
              const { client, assignee, manager, taskSubs, completedSubsCount, completionPercent } = getTaskContext(task);
              return (
                <div
                  key={task.id}
                  onClick={() => handleSelectTask(task)}
                  className="group cursor-pointer bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-sm rounded-xl p-4 transition-all duration-150 relative flex flex-col justify-between space-y-3"
                  id={`manager_task_card_${task.id}`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] bg-slate-100 border border-slate-200 text-slate-600 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wide">
                        {task.taskType}
                      </span>
                      <span className="text-[9px] bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wide flex items-center gap-1">
                        <Check className="w-2.5 h-2.5 text-emerald-600" />
                        TL Reviewed
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] font-bold text-slate-700 truncate max-w-[150px]">
                          {client?.companyName || "Unassigned Client"}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-indigo-700 transition leading-snug">
                        {task.taskName}
                      </h4>
                      {task.subCategory && (
                        <span className="text-[9.5px] text-indigo-600 font-semibold block">
                          {task.subCategory}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {taskSubs.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[9px] text-slate-500 font-semibold">
                          <span>Verified Checklist ({completedSubsCount}/{taskSubs.length})</span>
                          <span className="font-mono">{completionPercent}%</span>
                        </div>
                        <div className="w-full bg-slate-150 h-1 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-1 rounded-full transition-all duration-200"
                            style={{ width: `${completionPercent}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-1.5">
                        {assignee?.photoUrl ? (
                          <img
                            src={assignee.photoUrl}
                            alt={assignee.fullName}
                            className="w-5 h-5 rounded-full object-cover border border-slate-200"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold text-[8px] flex items-center justify-center border border-slate-200">
                            {assignee?.fullName.substring(0, 2) || "MX"}
                          </div>
                        )}
                        <span className="text-[10px] text-slate-600 font-bold truncate max-w-[100px]">
                          {assignee?.fullName || "Unassigned"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Due {task.dueDate}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ultimate Manager Approval and Sign-Off Sliding Panel */}
      <AnimatePresence>
        {selectedTask && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex justify-end">
            <div className="absolute inset-0 cursor-pointer" onClick={handleClosePanel}></div>

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden z-10"
              id="manager_approval_side_panel"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Ultimate Sign-Off Panel</h3>
                    <p className="text-[10px] text-slate-400">Perform manager sign-offs or trigger invoice routines.</p>
                  </div>
                </div>
                <button
                  onClick={handleClosePanel}
                  className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Panel Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {message && (
                  <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 ${
                    message.type === "success"
                      ? "bg-emerald-50 border-emerald-100 text-emerald-800"
                      : "bg-rose-50 border-rose-100 text-rose-800"
                  }`}>
                    {message.type === "success" ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{message.text}</span>
                  </div>
                )}

                {/* Primary Task & Client Specs */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3.5">
                  <div>
                    <div className="flex items-center gap-2 mb-1 text-slate-400">
                      <Building2 className="w-4 h-4 text-slate-400" />
                      <span className="text-[11px] font-bold text-slate-700">
                        {clients.find((c) => c.id === selectedTask.clientId)?.companyName || "Unassigned Client"}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 leading-snug">
                      {selectedTask.taskName}
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-[11px]">
                    <div>
                      <span className="text-slate-400 font-semibold block">Task Sub-Category</span>
                      <span className="font-bold text-indigo-700">{selectedTask.subCategory || "None"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Task Status</span>
                      <span className="font-bold text-slate-700 uppercase">{selectedTask.taskStatus}</span>
                    </div>
                  </div>
                </div>

                {/* TL Clearances Indicator */}
                <div className="bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-100 flex items-center gap-3">
                  <span className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                    <UserCheck className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="text-xs font-bold text-emerald-900">Passed Team Leader Audit Stage</span>
                    <p className="text-[10px] text-emerald-700">This item has cleared check-points and verified deliverables.</p>
                  </div>
                </div>

                {/* Subtask Review */}
                <div className="space-y-2.5">
                  <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-indigo-650" />
                    Completed Deliverables
                  </h5>
                  <div className="bg-slate-50/60 border border-slate-150 p-3.5 rounded-xl space-y-2">
                    {subtasks.filter((s) => s.taskId === selectedTask.id).length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">No checklist items registered.</p>
                    ) : (
                      subtasks
                        .filter((s) => s.taskId === selectedTask.id)
                        .map((sub) => (
                          <div key={sub.id} className="flex items-center gap-2.5 text-[11.5px] font-semibold text-slate-700">
                            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>{sub.subtaskName}</span>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                {/* Feedback Input */}
                <div className="space-y-2">
                  <label className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider block">
                    Manager Remarks / Feedback Notes
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Specify final feedback notes, billing adjustments, or custom instructions..."
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold placeholder-slate-400 transition"
                  ></textarea>
                </div>

                {/* History Logs */}
                {selectedTask.remarks && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-indigo-600" />
                      Auditing Trail History
                    </h5>
                    <div className="bg-slate-50 p-3 rounded-lg max-h-[140px] overflow-y-auto border border-slate-150 text-[10.5px] text-slate-600 space-y-1.5 whitespace-pre-line font-medium leading-relaxed">
                      {selectedTask.remarks}
                    </div>
                  </div>
                )}
              </div>

              {/* Three High-Contrast Action Buttons */}
              <div className="p-6 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleSendBack}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-3 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold rounded-xl shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Send Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleApproveAndBilling}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Send to Billing</span>
                </button>

                <button
                  type="button"
                  onClick={handleApproveAndClose}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4 text-emerald-400 font-black" />
                  <span>Approve & Close</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

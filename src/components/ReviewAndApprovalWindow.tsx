import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";
import {
  Task,
  TaskStatus,
  SubTask,
  Client,
  User,
  Role,
  Department
} from "../types";
import {
  CheckCircle,
  AlertCircle,
  X,
  FileText,
  MessageSquare,
  Send,
  ArrowLeftRight,
  ClipboardList,
  Building2,
  Clock,
  UserCheck,
  Check,
  RotateCcw,
  CheckSquare,
  Bookmark,
  MapPin
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Status categories for the portal dropdown (client change 3.1).
// "All" is the union of the categories below (deduped by task id) — i.e.
// everything relevant to this portal, not literally every task in the system.
type ReviewCategoryKey =
  | "all"
  | "pending"
  | "underReview"
  | "onHold"
  | "filedCompleted"
  | "closed"
  | "sentBack"
  | "reviewed";

const statusIs = (task: Task, status: TaskStatus, legacyAliases: string[] = []) =>
  task.taskStatus === status ||
  legacyAliases.includes(task.taskStatus?.toLowerCase() || "");

const isUnderReview = (task: Task) =>
  statusIs(task, TaskStatus.UnderReview, ["review pending", "under review"]);
const isOnHold = (task: Task) =>
  statusIs(task, TaskStatus.OnHold, ["completed billing pending", "on hold"]);
const isFiledCompleted = (task: Task) =>
  statusIs(task, TaskStatus.FiledCompleted, ["filed-completed"]);
const isClosed = (task: Task) => statusIs(task, TaskStatus.Closed, ["closed"]);

// The actionable TL queue: submitted work still awaiting a TL decision.
const isPendingForApproval = (task: Task) =>
  (isUnderReview(task) || isOnHold(task)) &&
  !task.isCompleted &&
  task.reviewStatus !== "reviewed" &&
  task.reviewStatus !== "approved";

const REVIEW_CATEGORIES: {
  key: Exclude<ReviewCategoryKey, "all">;
  label: string;
  matches: (task: Task) => boolean;
}[] = [
  { key: "pending", label: "Pending for Approval", matches: isPendingForApproval },
  { key: "underReview", label: "Under Review", matches: isUnderReview },
  { key: "onHold", label: "On Hold / Billing Pending", matches: isOnHold },
  { key: "filedCompleted", label: "Filed-Completed", matches: isFiledCompleted },
  { key: "closed", label: "Closed", matches: isClosed },
  { key: "sentBack", label: "Sent Back", matches: (task) => task.reviewStatus === "rejected" },
  {
    key: "reviewed",
    label: "Reviewed / Awaiting Manager",
    matches: (task) => task.reviewStatus === "reviewed" && !task.isCompleted
  }
];

export default function ReviewAndApprovalWindow() {
  const {
    tasks,
    users,
    clients,
    currentUser,
    saveTask,
    subtasks
  } = useApp();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [auditNotes, setAuditNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [locFilter, setLocFilter] = useState("All");
  // Default to the actionable queue, preserving the previous behaviour.
  const [category, setCategory] = useState<ReviewCategoryKey>("pending");

  // 1. Scoped base list: non-deleted tasks visible to this user.
  // Location filter + TL department isolation apply to every category,
  // so dropdown counts and the task list always agree.
  const scopedTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (task.deleted) return false;

      // Location filter
      if (locFilter !== "All") {
        const assignee = users.find((u) => u.id === task.assignedToMakerId);
        if (!assignee || assignee.location !== locFilter) return false;
      }

      // Team Isolation Rules: If the logged-in user is a Team Leader, restrict strictly to assignees of their designated team(s)
      const isTL = currentUser?.role === Role.TL || currentUser?.role === "TL";
      if (isTL) {
        const assignee = users.find((u) => u.id === task.assignedToMakerId);
        // If unassigned or assignee department doesn't match leader's department, filter out
        if (!assignee || assignee.department !== currentUser?.department) {
          return false;
        }
      }

      return true;
    });
  }, [tasks, users, currentUser, locFilter]);

  // 2. Tasks per category; "All" is the deduped union of the categories.
  const tasksByCategory = useMemo(() => {
    const byCategory = {} as Record<ReviewCategoryKey, Task[]>;
    const union = new Map<string, Task>();
    for (const cat of REVIEW_CATEGORIES) {
      byCategory[cat.key] = scopedTasks.filter(cat.matches);
      byCategory[cat.key].forEach((task) => union.set(task.id, task));
    }
    byCategory.all = Array.from(union.values());
    return byCategory;
  }, [scopedTasks]);

  const visibleTasks = tasksByCategory[category];
  const pendingCount = tasksByCategory.pending.length;
  const selectedCategoryLabel =
    category === "all"
      ? "All"
      : REVIEW_CATEGORIES.find((cat) => cat.key === category)?.label || "All";

  // Handle task selection
  const handleSelectTask = (task: Task) => {
    setSelectedTask(task);
    setAuditNotes("");
    setMessage(null);
  };

  // Close Side Panel
  const handleClosePanel = () => {
    setSelectedTask(null);
    setAuditNotes("");
    setMessage(null);
  };

  // Approve action
  const handleApprove = async () => {
    if (!selectedTask || !isPendingForApproval(selectedTask)) return;
    setSubmitting(true);
    try {
      const timestamp = new Date().toLocaleDateString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      });
      const noteHeader = `\n[Approved by TL: ${currentUser?.fullName || "Team Leader"} on ${timestamp}]`;
      const appendedRemarks = auditNotes.trim()
        ? `${noteHeader}\nAudit Notes: ${auditNotes.trim()}\n${selectedTask.remarks || ""}`
        : `${noteHeader}\nApproved without additional notes.\n${selectedTask.remarks || ""}`;

      const updatedTask: Task = {
        ...selectedTask,
        reviewStatus: "reviewed",
        remarks: appendedRemarks,
        updatedAt: new Date().toISOString()
      };

      await saveTask(updatedTask);
      setMessage({ type: "success", text: "Task approved successfully! Marked as Reviewed." });
      
      // Keep panel open briefly to show success, then close
      setTimeout(() => {
        handleClosePanel();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to approve task." });
    } finally {
      setSubmitting(false);
    }
  };

  // Reject action
  const handleReject = async () => {
    if (!selectedTask || !isPendingForApproval(selectedTask)) return;
    if (!auditNotes.trim()) {
      setMessage({ type: "error", text: "Please provide feedback or rejection notes for the assignee." });
      return;
    }
    setSubmitting(true);
    try {
      const timestamp = new Date().toLocaleDateString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      });
      const noteHeader = `\n[Rejected by TL: ${currentUser?.fullName || "Team Leader"} on ${timestamp}]`;
      const appendedRemarks = `${noteHeader}\nRejection Feedback: ${auditNotes.trim()}\n${selectedTask.remarks || ""}`;

      const updatedTask: Task = {
        ...selectedTask,
        taskStatus: TaskStatus.InProgress, // Return to assignee queue
        reviewStatus: "rejected",
        remarks: appendedRemarks,
        updatedAt: new Date().toISOString()
      };

      await saveTask(updatedTask);
      setMessage({ type: "success", text: "Task rejected & returned to assignee with feedback." });

      setTimeout(() => {
        handleClosePanel();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to reject task." });
    } finally {
      setSubmitting(false);
    }
  };

  // Get matching client and assignee for rendering
  const getTaskContext = (task: Task) => {
    const client = clients.find((c) => c.id === task.clientId);
    const assignee = users.find((u) => u.id === task.assignedToMakerId);
    const taskSubs = subtasks.filter((s) => s.taskId === task.id);
    const completedSubsCount = taskSubs.filter((s) => s.isCompleted).length;
    const completionPercent = taskSubs.length > 0 
      ? Math.round((completedSubsCount / taskSubs.length) * 100) 
      : 0;

    return { client, assignee, taskSubs, completedSubsCount, completionPercent };
  };

  // Get friendly role label
  const isTL = currentUser?.role === Role.TL || currentUser?.role === "TL";
  const userTeamName = currentUser?.department || "General Team";
  // Approve/Reject only for tasks actually pending TL approval; every other
  // category opens read-only.
  const selectedTaskActionable = !!selectedTask && isPendingForApproval(selectedTask);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" id="review_approval_window_root">
      {/* Window Header */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <UserCheck className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-slate-900 text-sm tracking-tight">
              Team Leader Review & Approval Portal
            </h3>
            {pendingCount > 0 && (
              <span className="text-[10px] font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold animate-pulse">
                {pendingCount} Awaiting Review
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {isTL 
              ? `Auditing queue restricted to ${userTeamName} team members as per isolation protocols.` 
              : "Review completed compliance submissions before passing to final accounting & upper management."}
          </p>
        </div>

        {/* Status Category + Location Filters */}
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto shrink-0">
          <div className="flex items-center gap-2">
            <label
              htmlFor="review_status_category"
              className="text-[10px] font-bold text-slate-500 uppercase tracking-wider"
            >
              Status:
            </label>
            <select
              id="review_status_category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ReviewCategoryKey)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value="all">All ({tasksByCategory.all.length})</option>
              {REVIEW_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label} ({tasksByCategory[cat.key].length})
                </option>
              ))}
            </select>
          </div>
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
        </div>
      </div>

      {/* Main List Area */}
      <div className="p-6">
        {visibleTasks.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-slate-200 rounded-xl bg-slate-50/30">
            <CheckSquare className="w-8 h-8 text-slate-350 mx-auto mb-2" />
            <h4 className="font-bold text-slate-700 text-xs">All Clear!</h4>
            <p className="text-[10.5px] text-slate-400 mt-1 max-w-sm mx-auto">
              No tasks in the "{selectedCategoryLabel}" category
              {isTL ? ` for the ${userTeamName} team` : ""} right now. Try another status from the dropdown above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTasks.map((task) => {
              const { client, assignee, taskSubs, completedSubsCount, completionPercent } = getTaskContext(task);
              return (
                <div
                  key={task.id}
                  onClick={() => handleSelectTask(task)}
                  className="group cursor-pointer bg-white border border-slate-200 hover:border-amber-300 hover:shadow-sm rounded-xl p-4 transition-all duration-150 relative flex flex-col justify-between space-y-3"
                  id={`review_task_card_${task.id}`}
                >
                  <div className="space-y-2">
                    {/* Status badge & tag */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] bg-slate-100 border border-slate-200 text-slate-600 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wide">
                        {task.taskType}
                      </span>
                      <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md tracking-wide ${
                        isUnderReview(task)
                          ? "bg-violet-50 text-violet-700 border border-violet-150"
                          : isOnHold(task)
                          ? "bg-amber-50 text-amber-700 border border-amber-150"
                          : isFiledCompleted(task) || isClosed(task)
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-150"
                          : "bg-slate-100 text-slate-600 border border-slate-200"
                      }`}>
                        {task.taskStatus}
                        {task.reviewStatus === "rejected"
                          ? " · Sent Back"
                          : task.reviewStatus === "reviewed"
                          ? " · Reviewed"
                          : ""}
                      </span>
                    </div>

                    {/* Client & Title */}
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] font-bold text-slate-700 truncate max-w-[150px]">
                          {client?.companyName || "Unassigned Client"}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-amber-700 transition leading-snug">
                        {task.taskName}
                      </h4>
                      {task.subCategory && (
                        <span className="text-[9.5px] text-indigo-650 font-semibold block">
                          {task.subCategory}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Checklist Summary & Assignee */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {taskSubs.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[9px] text-slate-500 font-semibold">
                          <span>Progress ({completedSubsCount}/{taskSubs.length} subtasks)</span>
                          <span className="font-mono">{completionPercent}%</span>
                        </div>
                        <div className="w-full bg-slate-150 h-1 rounded-full overflow-hidden">
                          <div
                            className="bg-indigo-600 h-1 rounded-full transition-all duration-200"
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

      {/* SLIDING SIDE PANEL FOR AUDITING & QA */}
      <AnimatePresence>
        {selectedTask && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex justify-end">
            {/* Click backdrop to dismiss */}
            <div className="absolute inset-0 cursor-pointer" onClick={handleClosePanel}></div>

            {/* Slide-over Content */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden z-10"
              id="review_side_panel"
            >
              {/* Panel Header */}
              <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Compliance Audit Desk</h3>
                    <p className="text-[10px] text-slate-400">Audit details, provide feedback, or finalize task.</p>
                  </div>
                </div>
                <button
                  onClick={handleClosePanel}
                  className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Panel Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Alert message */}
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

                {/* Task Primary Details */}
                <div className="bg-slate-55 p-4 rounded-xl border border-slate-100 space-y-3.5">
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

                  {selectedTask.scope && (
                    <div className="p-3 bg-white border border-slate-200 rounded-lg">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider mb-1">
                        Scope / Deliverable
                      </span>
                      <p className="text-xs font-medium text-slate-700">{selectedTask.scope}</p>
                    </div>
                  )}

                  {selectedTask.taskDescription && (
                    <div className="text-xs text-slate-500 italic leading-relaxed">
                      "{selectedTask.taskDescription}"
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3.5 pt-2 border-t border-slate-100 text-[11px]">
                    <div>
                      <span className="text-slate-400 font-semibold block">Task Sub-Category</span>
                      <span className="font-bold text-indigo-700">{selectedTask.subCategory || "None Specified"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Filing Priority</span>
                      <span className="font-bold text-slate-700">{selectedTask.priority}</span>
                    </div>
                  </div>
                </div>

                {/* Checklist & Deliverables Verification */}
                <div className="space-y-3">
                  <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                    Checklist Verification
                  </h5>
                  
                  {subtasks.filter((s) => s.taskId === selectedTask.id).length === 0 ? (
                    <p className="text-slate-400 text-[11px] italic">
                      No compliance subtasks or deliverables defined on this task.
                    </p>
                  ) : (
                    <div className="space-y-2 bg-slate-50/60 p-3.5 rounded-xl border border-slate-100">
                      {subtasks
                        .filter((s) => s.taskId === selectedTask.id)
                        .map((sub) => (
                          <div key={sub.id} className="flex items-center gap-2.5 py-0.5">
                            {sub.isCompleted ? (
                              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0 bg-white"></div>
                            )}
                            <span className={`text-[11.5px] font-medium ${
                              sub.isCompleted ? "line-through text-slate-400" : "text-slate-700 font-bold"
                            }`}>
                              {sub.subtaskName}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Audit & QA Form fields — actionable tasks only */}
                {selectedTaskActionable ? (
                <div className="space-y-3 pt-2">
                  <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-indigo-600" />
                    Auditing Notes & Remarks
                  </h5>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Add Audit Comments (Required for rejection)
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Specify checklist verification results, outstanding items, or compliance feedback..."
                      value={auditNotes}
                      onChange={(e) => setAuditNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold placeholder-slate-400 transition"
                    ></textarea>
                  </div>
                </div>

                ) : (
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>View only — not pending TL approval. Approve/Reject is available from the "Pending for Approval" category.</span>
                  </div>
                )}

                {/* Previous History logs inside task if available */}
                {selectedTask.remarks && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-indigo-600" />
                      Task Remark History
                    </h5>
                    <div className="bg-slate-50 p-3 rounded-lg max-h-[140px] overflow-y-auto border border-slate-150 text-[10.5px] text-slate-600 space-y-1.5 whitespace-pre-line font-medium leading-relaxed">
                      {selectedTask.remarks}
                    </div>
                  </div>
                )}
              </div>

              {/* Panel Footer Actions */}
              {selectedTaskActionable ? (
              <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold rounded-xl shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reject & Return</span>
                </button>

                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4 text-emerald-400 font-black" />
                  <span>Approve & Finalize</span>
                </button>
              </div>
              ) : (
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleClosePanel}
                    className="flex-1 py-2.5 px-4 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

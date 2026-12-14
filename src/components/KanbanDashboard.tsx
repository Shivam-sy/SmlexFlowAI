/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";
import {
  Task,
  TaskStatus,
  TaskType,
  Priority,
  Dependency,
  EscalationLevel,
  SubTask,
  Client,
  User,
  Role
} from "../types";
import {
  Plus,
  Search,
  Calendar,
  ChevronRight,
  Edit3,
  Trash2,
  X,
  ClipboardList,
  CheckCircle,
  Clock,
  AlertTriangle,
  Filter,
  Users,
  User as UserIcon,
  ArrowRight,
  CornerDownRight,
  RotateCcw,
  Shield,
  Layers,
  MoreVertical,
  Check,
  FileText,
  UserCheck,
  Menu,
  Building2,
  Info,
  AlertCircle,
  MapPin,
  Tag
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const TASK_CATEGORIES_MAPPING = [
  { subCategory: "Name Change", category: "Change Services" },
  { subCategory: "Share Transfer", category: "Change Services" },
  { subCategory: "Director Change", category: "Change Services" },
  { subCategory: "Auditor Change", category: "Change Services" },
  { subCategory: "Object clause change", category: "Change Services" },
  { subCategory: "Authorised capital change", category: "Change Services" },
  { subCategory: "Change of Registered office- within State", category: "Change Services" },
  { subCategory: "Change of Registered office-outside State", category: "Change Services" },
  { subCategory: "CCD round", category: "Fund Raise" },
  { subCategory: "CCPS round with Valuation", category: "Fund Raise" },
  { subCategory: "CCPS round without valuation", category: "Fund Raise" },
  { subCategory: "Equity round", category: "Fund Raise" },
  { subCategory: "iSafe round", category: "Fund Raise" },
  { subCategory: "Convertible Loan agreement", category: "Fund Raise" },
  { subCategory: "Convertible Note round", category: "Fund Raise" },
  { subCategory: "Right issue", category: "Fund Raise" },
  { subCategory: "RBI compliance- FCGPR/FCTRS", category: "FEMA/RBI" },
  { subCategory: "ODI Compliances", category: "FEMA/RBI" },
  { subCategory: "Legal DD", category: "DD" },
  { subCategory: "Secretarial DD", category: "DD" },
  { subCategory: "Merchant Banker Report", category: "Valuation" },
  { subCategory: "Registered valuer Report", category: "Valuation" },
  { subCategory: "ESOP- Policy/Advisory/Grant", category: "ESOP" },
  { subCategory: "closure- Strike off", category: "Closure" },
  { subCategory: "POSH", category: "POSH" },
  { subCategory: "Demat", category: "Demat" },
  { subCategory: "Corporate Action", category: "Demat" },
  { subCategory: "Incorporation including INC-20A/22", category: "Incorporation" },
  { subCategory: "LLP+ODI+Private Limited", category: "Flip" },
  { subCategory: "Others", category: "Others" }
];

const TASK_CATEGORIES = [
  "Change Services",
  "Fund Raise",
  "FEMA/RBI",
  "DD",
  "Valuation",
  "ESOP",
  "Closure",
  "POSH",
  "Demat",
  "Incorporation",
  "Flip",
  "Others"
];

// Kanban columns are now dynamically determined per Individual User

export default function KanbanDashboard() {
  const {
    tasks,
    subtasks,
    clients,
    users,
    currentUser,
    saveTask,
    deleteTask,
    saveSubTask,
    deleteSubTask
  } = useApp();

  // Mode: Kanban board (Users View) vs Nature of Tasks View (grouped by subcategory)
  const [viewMode, setViewMode] = useState<"kanban" | "tasks">("kanban");

  // Filters state
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [teamFilter, setTeamFilter] = useState("All");
  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  // Drag state
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);

  // Active contextual menu state
  const [activeMenuTaskId, setActiveMenuTaskId] = useState<string | null>(null);

  // Task Creator / Editor Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [subCategoryFocused, setSubCategoryFocused] = useState(false);
  const [clientSearchText, setClientSearchText] = useState("");
  const [clientFocused, setClientFocused] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Preset values from a column "+" fast-add, consumed by the form-sync effect below
  const createPresetRef = useRef<Partial<Task> | null>(null);

  // New task form fields
  const [taskForm, setTaskForm] = useState<Partial<Task>>({
    taskName: "",
    clientId: "",
    taskDescription: "",
    taskType: TaskType.Secretarial,
    priority: Priority.Normal,
    taskStatus: TaskStatus.Open,
    dueDate: "",
    assignedToMakerId: "",
    checkerId: "",
    approverId: "",
    isCriticalFiling: false,
    dependency: Dependency.None,
    clientDependencyDetails: "",
    remarks: "",
    subCategory: "",
    category: "",
    scope: ""
  });

  // Checklist / Subtasks for the currently edited/created task
  const [editingSubtasks, setEditingSubtasks] = useState<{ id: string; subtaskName: string; isCompleted: boolean }[]>([]);
  const [newSubtaskText, setNewSubtaskText] = useState("");

  // Determine user's administrative authority
  const isAdminOrHead = useMemo(() => {
    if (!currentUser) return false;
    const roleLower = currentUser.role?.toLowerCase() || "";
    return (
      roleLower === "admin" ||
      roleLower === "head" ||
      currentUser.email?.toLowerCase() === "avinashcstool@gmail.com"
    );
  }, [currentUser]);

  // Sync edited task values into form
  useEffect(() => {
    setFormError(null);
    if (editingTask) {
      setTaskForm({
        ...editingTask,
        subCategory: editingTask.subCategory || "",
        category: editingTask.category || "",
        scope: editingTask.scope || ""
      });
      const matchedClient = clients.find((c) => c.id === editingTask.clientId);
      setClientSearchText(matchedClient ? matchedClient.companyName : "");
      // Fetch subtasks for this task from context
      const filteredSubs = subtasks
        .filter((sub) => sub.taskId === editingTask.id)
        .map((sub) => ({ id: sub.id, subtaskName: sub.subtaskName, isCompleted: sub.isCompleted }));
      setEditingSubtasks(filteredSubs);
    } else {
      // Title-only creation: every other field starts empty/optional.
      // A column fast-add may preset maker/subcategory via createPresetRef.
      const preset = createPresetRef.current;
      createPresetRef.current = null;
      setTaskForm({
        taskName: "",
        clientId: "",
        taskDescription: "",
        taskType: TaskType.Secretarial,
        priority: Priority.Normal,
        taskStatus: TaskStatus.Open,
        dueDate: "",
        assignedToMakerId: "",
        checkerId: "",
        approverId: "",
        isCriticalFiling: false,
        dependency: Dependency.None,
        clientDependencyDetails: "",
        remarks: "",
        subCategory: "",
        category: "",
        scope: "",
        ...(preset || {})
      });
      setClientSearchText("");
      setEditingSubtasks([]);
    }
  }, [editingTask, isModalOpen, clients, users]);

  // Dropdown list for assignee filter depending on team select
  const filteredUsersForAssigneeFilter = useMemo(() => {
    if (teamFilter === "All") return users;
    return users.filter((u) => u.department === teamFilter);
  }, [users, teamFilter]);

  // Map Task Assignee to Column ID
  const getTaskColumnId = (task: Task): string => {
    if (task.assignedToMakerId && users.some((u) => u.id === task.assignedToMakerId)) {
      return task.assignedToMakerId;
    }
    // Calendar tasks whose company has no Secretarial POC get their own queue
    if ((task as any).assignmentQueue === "POC_MISSING") {
      return "poc-missing";
    }
    return "unassigned";
  };

  // Check if a task is soft-deleted
  const isTaskSoftDeleted = (task: Task): boolean => {
    return task.deleted === true;
  };

  // Filters application
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // 1. Soft Delete Gate
      const isDeleted = isTaskSoftDeleted(t);
      if (isDeleted) return false;

      // 2. Search query matching
      const query = searchText.toLowerCase().trim();
      if (query) {
        const matchedClient = clients.find((c) => c.id === t.clientId);
        const clientName = matchedClient ? matchedClient.companyName.toLowerCase() : "";
        const nameMatch = (t.taskName || "").toLowerCase().includes(query);
        const descMatch = (t.taskDescription || "").toLowerCase().includes(query);
        const clientMatch = clientName.includes(query);
        if (!nameMatch && !descMatch && !clientMatch) return false;
      }

      // 3. Location filter
      if (locationFilter !== "All") {
        const assignedUser = users.find((u) => u.id === t.assignedToMakerId);
        if (!assignedUser || assignedUser.location !== locationFilter) return false;
      }

      // 4. Team Department filter
      if (teamFilter !== "All") {
        const assignedUser = users.find((u) => u.id === t.assignedToMakerId);
        if (!assignedUser || assignedUser.department !== teamFilter) return false;
      }

      // 4. Specific Assignee filter
      if (assigneeFilter !== "All") {
        if (t.assignedToMakerId !== assigneeFilter) return false;
      }

      // 5. Priority filter
      if (priorityFilter !== "All") {
        if (t.priority !== priorityFilter) return false;
      }

      // 6. Category filter
      if (categoryFilter !== "All") {
        let taskCategory = t.category;
        if (!taskCategory && t.subCategory) {
          const mapping = TASK_CATEGORIES_MAPPING.find(
            (m) => m.subCategory.toLowerCase() === t.subCategory?.toLowerCase()
          );
          if (mapping) {
            taskCategory = mapping.category;
          }
        }
        if (taskCategory !== categoryFilter) return false;
      }

      return true;
    });
  }, [tasks, searchText, categoryFilter, locationFilter, teamFilter, assigneeFilter, priorityFilter, clients, users]);

  // Kanban Columns matching individual users dynamically
  const kanbanColumns = useMemo(() => {
    const hasPocMissing = filteredTasks.some((t) => getTaskColumnId(t) === "poc-missing");
    return [
      {
        id: "unassigned",
        label: "Unassigned Tasks",
        bg: "bg-slate-50/70",
        text: "text-slate-700",
        border: "border-slate-200",
        accent: "bg-slate-400"
      },
      ...(hasPocMissing
        ? [
            {
              id: "poc-missing",
              label: "POC Missing (Manager)",
              bg: "bg-amber-50/70",
              text: "text-amber-900",
              border: "border-amber-300",
              accent: "bg-amber-500"
            }
          ]
        : []),
      ...users.map((u) => ({
        id: u.id,
        label: u.fullName || u.email,
        bg: "bg-indigo-50/15",
        text: "text-indigo-900",
        border: "border-indigo-100/60",
        accent: "bg-indigo-500",
        userObj: u
      }))
    ];
  }, [users, filteredTasks]);

  // Subcategory columns for the Tasks View (grouped nature of task-wise like one subcategory tasks appearing at one place)
  const subcategoryColumns = useMemo(() => {
    const activeSubcategories = new Set<string>();
    filteredTasks.forEach((t) => {
      activeSubcategories.add(t.subCategory?.trim() || "Unspecified");
    });

    const orderList: string[] = [];

    if (categoryFilter !== "All") {
      // Show all subcategories belonging to this category
      TASK_CATEGORIES_MAPPING.forEach((item) => {
        if (item.category === categoryFilter) {
          orderList.push(item.subCategory);
        }
      });
      // Add custom subcategories that match this category and have tasks
      filteredTasks.forEach((t) => {
        if (t.category === categoryFilter && t.subCategory && !orderList.includes(t.subCategory)) {
          orderList.push(t.subCategory);
        }
      });
    } else {
      // "All" is selected - only show subcategories that have tasks
      TASK_CATEGORIES_MAPPING.forEach((item) => {
        if (activeSubcategories.has(item.subCategory)) {
          orderList.push(item.subCategory);
        }
      });
      activeSubcategories.forEach((sub) => {
        if (!orderList.includes(sub)) {
          orderList.push(sub);
        }
      });
    }

    if (orderList.length === 0) {
      orderList.push("Unspecified");
    }

    const colors = [
      { bg: "bg-indigo-50/15", border: "border-indigo-150", text: "text-indigo-900", accent: "bg-indigo-500" },
      { bg: "bg-emerald-50/15", border: "border-emerald-150", text: "text-emerald-900", accent: "bg-emerald-500" },
      { bg: "bg-violet-50/15", border: "border-violet-150", text: "text-violet-900", accent: "bg-violet-500" },
      { bg: "bg-amber-50/15", border: "border-amber-150", text: "text-amber-900", accent: "bg-amber-500" },
      { bg: "bg-sky-50/15", border: "border-sky-150", text: "text-sky-900", accent: "bg-sky-500" },
      { bg: "bg-rose-50/15", border: "border-rose-150", text: "text-rose-900", accent: "bg-rose-500" }
    ];

    return orderList.map((sub, idx) => {
      const color = colors[idx % colors.length];
      return {
        id: sub,
        label: sub,
        bg: color.bg,
        border: color.border,
        text: color.text,
        accent: color.accent
      };
    });
  }, [filteredTasks, categoryFilter]);

  // Grouped tasks for the Kanban columns
  const columnTasksMap = useMemo(() => {
    const map: { [colId: string]: Task[] } = {};
    map["unassigned"] = [];
    map["poc-missing"] = [];
    users.forEach((u) => {
      map[u.id] = [];
    });

    filteredTasks.forEach((t) => {
      const colId = getTaskColumnId(t);
      if (map[colId]) {
        map[colId].push(t);
      } else {
        map["unassigned"].push(t);
      }
    });

    return map;
  }, [filteredTasks, users]);

  // Native HTML5 Drag and Drop events
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggingTaskId(taskId);
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggingTaskId;
    if (!taskId) return;

    setDraggingTaskId(null);
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    if (viewMode === "kanban") {
      const nextAssigneeId =
        targetColumnId === "unassigned" || targetColumnId === "poc-missing" ? "" : targetColumnId;
      const wasPocMissing = (targetTask as any).assignmentQueue === "POC_MISSING";
      const willBePocMissing = targetColumnId === "poc-missing";
      if (targetTask.assignedToMakerId === nextAssigneeId && wasPocMissing === willBePocMissing) return;

      const updatedTask: Task = {
        ...targetTask,
        assignedToMakerId: nextAssigneeId,
        taskStatus:
          nextAssigneeId && targetTask.taskStatus === TaskStatus.Open
            ? TaskStatus.Assigned
            : targetTask.taskStatus,
        updatedAt: new Date().toISOString()
      };
      if (willBePocMissing) {
        (updatedTask as any).assignmentQueue = "POC_MISSING";
      } else {
        // Assigning to a person (or plain Unassigned) clears the POC-missing queue flag
        delete (updatedTask as any).assignmentQueue;
      }

      await saveTask(updatedTask);
    } else {
      // viewMode === "tasks" (nature of tasks / subcategory columns)
      const nextSubCategory = targetColumnId === "Unspecified" ? "" : targetColumnId;
      if (targetTask.subCategory === nextSubCategory) return;

      // Find the corresponding category from mapping
      const mapping = TASK_CATEGORIES_MAPPING.find(
        (m) => m.subCategory.toLowerCase() === nextSubCategory.toLowerCase()
      );
      const nextCategory = mapping ? mapping.category : (targetTask.category || "Others");

      const updatedTask: Task = {
        ...targetTask,
        subCategory: nextSubCategory,
        category: nextCategory,
        updatedAt: new Date().toISOString()
      };

      await saveTask(updatedTask);
    }
  };

  // Soft Delete task
  const handleSoftDeleteTask = async (task: Task) => {
    const updated: Task = {
      ...task,
      deleted: true,
      isCompleted: true,
      updatedAt: new Date().toISOString()
    };
    await saveTask(updated);
    setActiveMenuTaskId(null);
  };

  // Permanently Delete task (Admin only)
  const handlePermanentDeleteTask = async (taskId: string) => {
    if (!window.confirm("Are you absolutely sure you want to permanently delete this task from Firestore? This action is irreversible.")) {
      return;
    }
    await deleteTask(taskId);
    setActiveMenuTaskId(null);
  };

  // Restore soft-deleted task
  const handleRestoreTask = async (task: Task) => {
    const updated: Task = {
      ...task,
      deleted: false,
      isCompleted: false,
      taskStatus: TaskStatus.Open,
      updatedAt: new Date().toISOString()
    };
    await saveTask(updated);
    setActiveMenuTaskId(null);
  };

  // Change assignee instantly (Reassign control on card + in detail/edit modal).
  // Everyone may reassign; activity log is written by saveTask in context.
  const handleReassignTask = async (task: Task, userId: string) => {
    const updated: Task = {
      ...task,
      assignedToMakerId: userId,
      taskStatus:
        userId && task.taskStatus === TaskStatus.Open ? TaskStatus.Assigned : task.taskStatus,
      updatedAt: new Date().toISOString()
    };
    if (userId) {
      delete (updated as any).assignmentQueue;
    }
    await saveTask(updated);
    setActiveMenuTaskId(null);
    // Keep the open detail/edit modal in sync when reassigning from inside it
    if (editingTask && editingTask.id === task.id) {
      setEditingTask(updated);
      setTaskForm((prev) => ({
        ...prev,
        assignedToMakerId: userId,
        taskStatus: updated.taskStatus
      }));
    }
  };

  // Shift status instantly
  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    const updated: Task = {
      ...task,
      taskStatus: status,
      updatedAt: new Date().toISOString()
    };
    await saveTask(updated);
    setActiveMenuTaskId(null);
  };

  // Save full task form
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!taskForm.taskName?.trim()) {
      setFormError("Please provide a valid Filing / Task Title.");
      return;
    }

    // Client is optional: only keep it when the typed text exactly matches the
    // selected client. Unmatched/empty search text saves with clientId "".
    const matchedClient = clients.find((c) => c.id === taskForm.clientId);
    const resolvedClientId =
      matchedClient &&
      matchedClient.companyName.toLowerCase() === clientSearchText.trim().toLowerCase()
        ? matchedClient.id
        : "";

    const isNew = !editingTask;
    const taskId = editingTask?.id || `task_${Date.now() + Math.random().toString(36).substr(2, 5)}`;

    const finalTask: Task = {
      // Preserve fields not in the form (reviewStatus, completion/filing dates, ...)
      ...(editingTask || ({} as Task)),
      id: taskId,
      matterId: taskForm.matterId || "",
      clientId: resolvedClientId,
      taskName: taskForm.taskName,
      taskType: taskForm.taskType || TaskType.Secretarial,
      taskDescription: taskForm.taskDescription || "",
      taskStatus: taskForm.taskStatus || TaskStatus.Open,
      priority: taskForm.priority || Priority.Normal,
      isCriticalFiling: !!taskForm.isCriticalFiling,
      dueDate: taskForm.dueDate || "",
      assignedToMakerId: taskForm.assignedToMakerId || "",
      checkerId: taskForm.checkerId || "",
      approverId: taskForm.approverId || "",
      createdBy: taskForm.createdBy || currentUser?.id || "system",
      assignedDate: taskForm.assignedDate || "",
      dependency: taskForm.dependency || Dependency.None,
      clientDependencyDetails: taskForm.clientDependencyDetails || "",
      escalationLevel: taskForm.escalationLevel || EscalationLevel.None,
      remarks: taskForm.remarks || "",
      subCategory: taskForm.subCategory || "",
      category: taskForm.category || "",
      scope: taskForm.scope || "",
      createdAt: taskForm.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deleted: taskForm.deleted ?? false,
      isCompleted: taskForm.isCompleted ?? false
    };

    // Assigning a maker from the form also clears any POC-missing queue flag
    if (finalTask.assignedToMakerId) {
      delete (finalTask as any).assignmentQueue;
      if (finalTask.taskStatus === TaskStatus.Open) {
        finalTask.taskStatus = TaskStatus.Assigned;
      }
    }

    // Save task to context (Firestore)
    await saveTask(finalTask);

    // Save subtasks:
    // 1. Identify which existing subtasks in context belong to this task
    const existingSubsInContext = subtasks.filter((s) => s.taskId === taskId);

    // 2. Save current form subtasks
    for (const sub of editingSubtasks) {
      const match = existingSubsInContext.find((s) => s.id === sub.id);
      if (!match || match.subtaskName !== sub.subtaskName || match.isCompleted !== sub.isCompleted) {
        await saveSubTask({
          id: sub.id,
          taskId: taskId,
          subtaskName: sub.subtaskName,
          isCompleted: sub.isCompleted,
          createdAt: new Date().toISOString()
        });
      }
    }

    // 3. Delete any subtasks removed in form
    for (const contextSub of existingSubsInContext) {
      const stillExists = editingSubtasks.some((s) => s.id === contextSub.id);
      if (!stillExists) {
        await deleteSubTask(contextSub.id);
      }
    }

    setIsModalOpen(false);
    setEditingTask(null);
  };

  // Add temp subtask to form list
  const handleAddSubtaskItem = () => {
    if (!newSubtaskText.trim()) return;
    setEditingSubtasks([
      ...editingSubtasks,
      {
        id: `sub_${Date.now() + Math.random().toString(36).substr(2, 5)}`,
        subtaskName: newSubtaskText.trim(),
        isCompleted: false
      }
    ]);
    setNewSubtaskText("");
  };

  // Toggle checklist item in form modal
  const handleToggleSubtaskItem = (id: string) => {
    setEditingSubtasks(
      editingSubtasks.map((s) => (s.id === id ? { ...s, isCompleted: !s.isCompleted } : s))
    );
  };

  // Delete checklist item from form list
  const handleRemoveSubtaskItem = (id: string) => {
    setEditingSubtasks(editingSubtasks.filter((s) => s.id !== id));
  };

  // Quick toggle subtask directly from Card (without opening edit modal)
  const handleQuickToggleSubtask = async (sub: SubTask) => {
    await saveSubTask({
      ...sub,
      isCompleted: !sub.isCompleted
    });
  };

  const renderTaskCard = (task: Task) => {
    const client = clients.find((c) => c.id === task.clientId);
    const maker = users.find((u) => u.id === task.assignedToMakerId);
    const checker = users.find((u) => u.id === task.checkerId);
    const taskSubs = subtasks.filter((s) => s.taskId === task.id);
    const completedSubs = taskSubs.filter((s) => s.isCompleted).length;

    // Calculate percentage
    let progressPercent = 0;
    if (taskSubs.length > 0) {
      progressPercent = Math.round((completedSubs / taskSubs.length) * 100);
    } else {
      // fallback progress based on status if no subtasks defined
      switch (task.taskStatus) {
        case TaskStatus.Open:
        case TaskStatus.Assigned:
          progressPercent = 0;
          break;
        case TaskStatus.InProgress:
          progressPercent = 35;
          break;
        case TaskStatus.UnderReview:
          progressPercent = 70;
          break;
        case TaskStatus.WaitingForClient:
          progressPercent = 50;
          break;
        case TaskStatus.OnHold:
          progressPercent = 90;
          break;
        case TaskStatus.FiledCompleted:
        case TaskStatus.Closed:
          progressPercent = 100;
          break;
      }
    }

    // Check Overdue status
    const todayStr = new Date().toISOString().split("T")[0];
    const isOverdue = !!task.dueDate && task.dueDate < todayStr && task.taskStatus !== TaskStatus.FiledCompleted && task.taskStatus !== TaskStatus.Closed;

    return (
      <div
        key={task.id}
        draggable
        onDragStart={(e) => handleDragStart(e, task.id)}
        className="group relative bg-white border border-slate-200 hover:border-indigo-200 hover:shadow-md rounded-2xl p-4 space-y-4 transition-all duration-200 cursor-grab active:cursor-grabbing text-slate-800"
      >
        {/* Card Header Area */}
        <div className="flex justify-between items-start gap-2">
          <div className="flex flex-wrap gap-1 items-center">
            {/* Category (Task Type) */}
            <span className="text-[9px] bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold uppercase px-1.5 py-0.5 rounded-md tracking-wide">
              {task.category || task.taskType}
            </span>
            {/* Sub Category */}
            {task.subCategory && (
              <span className="text-[9px] bg-slate-100 border border-slate-200 text-slate-600 font-bold px-1.5 py-0.5 rounded-md tracking-wide">
                {task.subCategory}
              </span>
            )}
          </div>

          {/* Priority Badge */}
          <span
            className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md tracking-wide ${
              task.priority === Priority.Critical
                ? "bg-rose-50 text-rose-700 border border-rose-100"
                : task.priority === Priority.High
                ? "bg-amber-50 text-amber-700 border border-amber-100"
                : task.priority === Priority.Normal
                ? "bg-blue-50 text-blue-700 border border-blue-100"
                : "bg-slate-50 text-slate-650 border border-slate-150"
            }`}
          >
            {task.priority}
          </span>
        </div>

        {/* Client Company Name */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-indigo-500/80 shrink-0" />
            <span className="text-[10px] font-bold text-indigo-750 truncate max-w-[200px]">
              {client ? client.companyName : "No client yet"}
            </span>
          </div>

          {/* Task Title */}
          <h4 className="font-bold text-xs text-slate-900 leading-snug group-hover:text-indigo-650 transition">
            {task.taskName}
          </h4>

          {/* Scope / Description */}
          {task.scope ? (
            <div className="p-2 bg-slate-50 border border-slate-150 rounded-xl text-[9.5px]">
              <span className="font-bold text-slate-400 block uppercase tracking-wider text-[8px] mb-0.5">Scope / Deliverable</span>
              <span className="text-slate-600 font-medium leading-relaxed block">{task.scope}</span>
            </div>
          ) : task.taskDescription ? (
            <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed italic">
              {task.taskDescription}
            </p>
          ) : null}
        </div>

        {/* Task Status Dropdown & Due Date */}
        <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 text-[10px] font-medium text-slate-500">
          {/* Dropdown status update */}
          <div className="flex items-center gap-1">
            <select
              value={task.taskStatus}
              onChange={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleStatusChange(task, e.target.value as TaskStatus);
              }}
              onClick={(e) => e.stopPropagation()}
              className={`px-2 py-0.5 rounded-full font-extrabold text-[9px] border cursor-pointer outline-none focus:ring-1 transition ${
                task.taskStatus === TaskStatus.FiledCompleted || task.taskStatus === TaskStatus.Closed
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-500 focus:border-emerald-500"
                  : task.taskStatus === TaskStatus.UnderReview
                  ? "bg-violet-50 text-violet-700 border-violet-200 focus:ring-violet-500 focus:border-violet-500"
                  : task.taskStatus === TaskStatus.InProgress
                  ? "bg-blue-50 text-blue-700 border-blue-200 focus:ring-blue-500 focus:border-blue-500"
                  : task.taskStatus === TaskStatus.WaitingForClient || task.taskStatus === TaskStatus.OnHold
                  ? "bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-500 focus:border-amber-500"
                  : "bg-slate-50 text-slate-700 border-slate-200 focus:ring-slate-500 focus:border-slate-500"
              }`}
            >
              {Object.values(TaskStatus).map((st) => (
                <option key={st} value={st} className="bg-white text-slate-800 font-semibold text-xs">
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Due Date */}
          <div className="flex items-center gap-1 shrink-0">
            <Calendar className={`w-3 h-3 ${isOverdue ? "text-rose-500" : "text-slate-400"}`} />
            <span
              className={`font-mono text-[9px] ${
                isOverdue
                  ? "text-rose-600 font-extrabold"
                  : task.taskStatus === TaskStatus.FiledCompleted || task.taskStatus === TaskStatus.Closed
                  ? "text-emerald-600 font-semibold"
                  : "text-slate-500"
              }`}
            >
              {task.dueDate || "No due date"}
            </span>
          </div>
        </div>

        {/* Subtasks checklist progress bar */}
        {taskSubs.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-dashed border-slate-100">
            <div className="flex justify-between items-center text-[9px] font-semibold text-slate-500">
              <span className="flex items-center gap-1">
                <ClipboardList className="w-3 h-3 text-slate-400" />
                <span>
                  {completedSubs}/{taskSubs.length} subtasks
                </span>
              </span>
              <span className="font-mono text-slate-700">{progressPercent}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1">
              <div
                className={`h-1 rounded-full transition-all duration-300 ${
                  progressPercent === 100 ? "bg-emerald-500" : "bg-indigo-600"
                }`}
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Assignees info and edit/delete card actions */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-150/70 text-[10px] text-slate-500">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              {maker ? (
                maker.photoUrl ? (
                  <img src={maker.photoUrl} alt={maker.fullName} className="w-5 h-5 rounded-full object-cover border border-white shadow-2xs" referrerPolicy="no-referrer" title={`Maker: ${maker.fullName}`} />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-750 font-bold text-[7.5px] flex items-center justify-center border border-white shadow-2xs uppercase" title={`Maker: ${maker.fullName}`}>
                    {maker.fullName.substring(0, 2)}
                  </div>
                )
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 font-bold text-[7.5px] flex items-center justify-center border border-white shadow-2xs" title="No Maker Assigned">?</div>
              )}

              {checker ? (
                checker.photoUrl ? (
                  <img src={checker.photoUrl} alt={checker.fullName} className="w-5 h-5 rounded-full object-cover border border-white shadow-2xs" referrerPolicy="no-referrer" title={`Checker: ${checker.fullName}`} />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-750 font-bold text-[7.5px] flex items-center justify-center border border-white shadow-2xs uppercase" title={`Checker: ${checker.fullName}`}>
                    {checker.fullName.substring(0, 2)}
                  </div>
                )
              ) : (
                <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-400 font-bold text-[7.5px] flex items-center justify-center border border-white shadow-2xs" title="No Checker Assigned">?</div>
              )}
            </div>

            <div className="min-w-0 leading-tight">
              <div className="truncate font-semibold text-slate-705 text-[9.5px]">
                {maker ? maker.fullName.split(" ")[0] : "Unassigned"}
                <span className="text-[8.5px] text-slate-400 font-normal"> (M)</span>
              </div>
              <div className="truncate text-[8.5px] text-slate-400">
                {checker ? checker.fullName.split(" ")[0] : "None"}
                <span className="text-[8px] text-slate-400 font-normal"> (C)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditingTask(task);
                setIsModalOpen(true);
              }}
              className="p-1.5 hover:bg-slate-100 hover:text-indigo-600 text-slate-400 rounded-lg transition"
              title="Edit Task"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSoftDeleteTask(task);
              }}
              className="p-1.5 hover:bg-rose-50 hover:text-rose-600 text-slate-400 rounded-lg transition"
              title="Archive Task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Reassign control (every card) */}
        <div
          className="flex items-center gap-2 pt-2.5 border-t border-dashed border-slate-100"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <label className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0">
            Reassign
          </label>
          <select
            value={maker ? maker.id : ""}
            draggable={false}
            onDragStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              handleReassignTask(task, e.target.value);
            }}
            className="flex-1 min-w-0 px-2 py-1 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-[10px] font-semibold text-slate-700 cursor-pointer outline-none transition"
            title="Reassign this task"
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} ({u.department})
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" id="kanban_dashboard_root">
      {/* Top Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600"></div>
        <div className="pl-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Tasks Dashboard
            <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase font-bold px-2 py-0.5 rounded-full tracking-wider flex items-center gap-1">
              <ClipboardList className="w-2.5 h-2.5" />
              Realtime Sync
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Centrally manage ROC/FEMA deadlines, track execution lifecycles, and reassign tasks dynamically.
          </p>
        </div>

        {/* Create Task Button and toggle layout view */}
        <div className="flex items-center gap-3">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200">
            <button
              onClick={() => setViewMode("kanban")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                viewMode === "kanban"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Users View</span>
            </button>
            <button
              onClick={() => setViewMode("tasks")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                viewMode === "tasks"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Nature of Tasks View</span>
            </button>
          </div>

          <button
            onClick={() => {
              setEditingTask(null);
              createPresetRef.current = null;
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Multi-Faceted Filters Row */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4 items-end">
        {/* Text Search filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Search className="w-3 h-3 text-slate-400" />
            Quick Lookup
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Search company, task details..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-3 pr-8 py-2 bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold placeholder-slate-400 transition"
            />
            {searchText && (
              <button
                onClick={() => setSearchText("")}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Tag className="w-3 h-3 text-slate-400" />
            Task Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold text-slate-700 transition"
          >
            <option value="All">All Categories</option>
            {TASK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Location Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400" />
            Office Location
          </label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold text-slate-700 transition"
          >
            <option value="All">All Locations</option>
            <option value="Noida">Noida HQ</option>
            <option value="Bangalore">Bangalore HQ</option>
          </select>
        </div>

        {/* Team filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Filter className="w-3 h-3 text-slate-400" />
            Assignee Team
          </label>
          <select
            value={teamFilter}
            onChange={(e) => {
              setTeamFilter(e.target.value);
              setAssigneeFilter("All"); // Reset sub filter
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold text-slate-700 transition"
          >
            <option value="All">All Departments</option>
            <option value="Secretarial">Secretarial</option>
            <option value="Legal">Legal</option>
            <option value="Accounting Partner">Accounting Partner</option>
          </select>
        </div>

        {/* Specific Assignee list */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Users className="w-3 h-3 text-slate-400" />
            Specific Assignee
          </label>
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold text-slate-700 transition"
          >
            <option value="All">All Assignees</option>
            {filteredUsersForAssigneeFilter.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName}
              </option>
            ))}
          </select>
        </div>

        {/* Priority Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-slate-400" />
            Priority
          </label>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-semibold text-slate-700 transition"
          >
            <option value="All">All</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Normal">Normal</option>
            <option value="Low">Low</option>
          </select>
        </div>

      </div>

      {/* RENDER VIEW: KANBAN BOARD */}
      {viewMode === "kanban" ? (
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x select-none scrollbar-thin">
          {kanbanColumns.map((column) => {
            const columnTasks = columnTasksMap[column.id] || [];
            return (
              <div
                key={column.id}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, column.id)}
                className={`flex-1 min-w-[300px] max-w-[360px] rounded-2xl border ${column.border} ${column.bg} p-4 flex flex-col space-y-4 shadow-2xs transition snap-start`}
              >
                {/* Column header with badge and fast add */}
                <div className="flex justify-between items-center shrink-0 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    {column.userObj ? (
                      <div className="flex items-center gap-2">
                        {column.userObj.photoUrl ? (
                          <img
                            src={column.userObj.photoUrl}
                            alt={column.label}
                            className="w-7 h-7 rounded-full object-cover border border-indigo-200"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px] flex items-center justify-center border border-indigo-200 uppercase">
                            {column.label.substring(0, 2)}
                          </div>
                        )}
                        <div>
                          <h3 className="font-bold text-slate-800 text-xs tracking-tight">{column.label}</h3>
                          <p className="text-[9px] text-slate-400 font-medium leading-none mt-0.5">
                            {column.userObj.role} • {column.userObj.department}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-150 text-slate-500 flex items-center justify-center border border-slate-200">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800 text-xs tracking-tight">{column.label}</h3>
                          <p className="text-[9px] text-slate-400 font-medium leading-none mt-0.5">
                            {column.id === "poc-missing"
                              ? "No Secretarial POC — manager to assign"
                              : "Tasks waiting for assignee"}
                          </p>
                        </div>
                      </div>
                    )}
                    <span className="text-[10px] font-mono bg-slate-200/65 text-slate-650 px-1.5 py-0.5 rounded-md font-bold">
                      {columnTasks.length}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setEditingTask(null);
                      createPresetRef.current = {
                        assignedToMakerId:
                          column.id === "unassigned" || column.id === "poc-missing" ? "" : column.id,
                        taskStatus: TaskStatus.Open
                      };
                      setIsModalOpen(true);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-200/50 rounded-lg transition"
                    title={`Create new task under ${column.label}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Task Cards list container */}
                <div className="flex-1 overflow-y-auto space-y-3 min-h-[350px] max-h-[500px] pr-1">
                  {columnTasks.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12 border-2 border-dashed border-slate-200/50 rounded-xl bg-slate-50/20">
                      <ClipboardList className="w-7 h-7 text-slate-300 stroke-[1.5]" />
                      <p className="text-[10px] text-slate-400 mt-1 font-semibold">Drop tasks here</p>
                    </div>
                  ) : (
                    columnTasks.map((task) => renderTaskCard(task))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* RENDER VIEW: SUBCATEGORY BOARD (NATURE OF TASKS VIEW) */
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x select-none scrollbar-thin">
          {subcategoryColumns.map((column) => {
            const columnTasks = filteredTasks.filter((task) => (task.subCategory || "Unspecified") === column.id);
            return (
              <div
                key={column.id}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, column.id)}
                className={`flex-1 min-w-[300px] max-w-[360px] rounded-2xl border ${column.border} ${column.bg} p-4 flex flex-col space-y-4 shadow-2xs transition snap-start`}
              >
                {/* Column header with badge and fast add */}
                <div className="flex justify-between items-center shrink-0 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2 h-2 rounded-full ${column.accent}`} />
                    <h3 className={`font-bold text-xs tracking-tight ${column.text} line-clamp-1`} title={column.label}>
                      {column.label}
                    </h3>
                    <span className="text-[10px] font-mono bg-slate-200/65 text-slate-650 px-1.5 py-0.5 rounded-md font-bold">
                      {columnTasks.length}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setEditingTask(null);
                      const mapping = TASK_CATEGORIES_MAPPING.find(
                        (m) => m.subCategory.toLowerCase() === column.id.toLowerCase()
                      );
                      const columnCategory = mapping ? mapping.category : (categoryFilter !== "All" ? categoryFilter : "Others");

                      createPresetRef.current = {
                        assignedToMakerId: "",
                        taskStatus: TaskStatus.Open,
                        subCategory: column.id === "Unspecified" ? "" : column.id,
                        category: columnCategory
                      };
                      setIsModalOpen(true);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-200/50 rounded-lg transition"
                    title={`Create new task under ${column.label}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Task Cards list container */}
                <div className="flex-1 overflow-y-auto space-y-3 min-h-[350px] max-h-[500px] pr-1">
                  {columnTasks.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12 border-2 border-dashed border-slate-200/50 rounded-xl bg-slate-50/20">
                      <ClipboardList className="w-7 h-7 text-slate-300 stroke-[1.5]" />
                      <p className="text-[10px] text-slate-400 mt-1 font-semibold">No tasks in this subcategory</p>
                    </div>
                  ) : (
                    columnTasks.map((task) => renderTaskCard(task))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

       {/* CREATE / EDIT SLIDING MODAL DIALOG */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex justify-end">
            {/* Backdrop Dismiss */}
            <div
              className="absolute inset-0 cursor-pointer"
              onClick={() => {
                setIsModalOpen(false);
                setEditingTask(null);
              }}
            ></div>

            {/* Sliding Panel Content */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden z-10"
            >
              {/* Modal header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900">
                      {editingTask ? "Modify Executive Task" : "Create Compliance Task"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Task records sync instantly with other executive panels.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingTask(null);
                  }}
                  className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-slate-700 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Form body */}
              <form onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-700">
                {formError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-rose-800 font-semibold flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-650 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  {/* Task Name */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="font-bold text-slate-900">Filing / Task Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., File AOC-4 Financial Statements for FY26"
                      value={taskForm.taskName || ""}
                      onChange={(e) => setTaskForm({ ...taskForm, taskName: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    />
                  </div>

                  {/* Scope of Work */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="font-bold text-slate-900">Scope of Work (In Small Font)</label>
                    <input
                      type="text"
                      placeholder="e.g., Prep, verification, and filing on MCA Portal"
                      value={taskForm.scope || ""}
                      onChange={(e) => setTaskForm({ ...taskForm, scope: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    />
                  </div>

                  {/* Client company selector with autocomplete suggestions */}
                  <div className="col-span-2 space-y-1.5 relative" id="client_company_search_wrapper">
                    <label className="font-bold text-slate-900 flex items-center gap-1">
                      <span>Select Client Company (optional)</span>
                      <span className="text-[10px] text-indigo-500 font-normal italic">(suggestions as you type)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="No client yet — type company name or PAN to add one..."
                      value={clientSearchText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setClientSearchText(val);
                        // Look for an exact match to auto-set clientId
                        const match = clients.find(
                          (c) => c.companyName.toLowerCase() === val.toLowerCase()
                        );
                        if (match) {
                          setTaskForm({ ...taskForm, clientId: match.id });
                        } else {
                          if (!val) {
                            setTaskForm({ ...taskForm, clientId: "" });
                          }
                        }
                        setClientFocused(true);
                      }}
                      onFocus={() => setClientFocused(true)}
                      onBlur={() => {
                        // Small timeout to allow clicking suggestions
                        setTimeout(() => setClientFocused(false), 200);
                      }}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium text-xs bg-slate-50/50"
                    />
                    {!taskForm.clientId && (
                      <p className="text-[10px] text-amber-600 font-semibold">
                        No client yet — this can be filled in later by the POC.
                      </p>
                    )}

                    {clientFocused && (
                      <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1 text-xs">
                        {clients.filter((c) =>
                          c.companyName.toLowerCase().includes(clientSearchText.toLowerCase()) ||
                          c.pan?.toLowerCase().includes(clientSearchText.toLowerCase())
                        ).length === 0 ? (
                          <div className="px-3 py-2 text-slate-400 italic">No matching companies found</div>
                        ) : (
                          clients
                            .filter((c) =>
                              c.companyName.toLowerCase().includes(clientSearchText.toLowerCase()) ||
                              c.pan?.toLowerCase().includes(clientSearchText.toLowerCase())
                            )
                            .map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setClientSearchText(c.companyName);
                                  setTaskForm({ ...taskForm, clientId: c.id });
                                  setClientFocused(false);
                                }}
                                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between border-b border-slate-50 last:border-0"
                              >
                                <span className="font-semibold text-slate-800">{c.companyName}</span>
                                {c.pan && <span className="text-[10px] text-slate-400 font-mono font-bold uppercase">{c.pan}</span>}
                              </button>
                            ))
                        )}
                      </div>
                    )}
                  </div>

                  {/* Task Description */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="font-bold text-slate-900">Scope description & Instructions</label>
                    <textarea
                      rows={3}
                      placeholder="Specify ROC filing criteria, annexures required, or detailed procedures..."
                      value={taskForm.taskDescription || ""}
                      onChange={(e) => setTaskForm({ ...taskForm, taskDescription: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    />
                  </div>

                  {/* Task Sub-Category */}
                  <div className="space-y-1.5 relative col-span-1">
                    <label className="font-bold text-slate-900 flex items-center gap-1">
                      <span>Task Sub-Category</span>
                      <span className="text-[10px] text-indigo-500 font-normal italic">(suggestions as you type)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Name Change, CCD round..."
                      value={taskForm.subCategory || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const match = TASK_CATEGORIES_MAPPING.find(
                          (item) => item.subCategory.toLowerCase() === val.toLowerCase()
                        );
                        setTaskForm({
                          ...taskForm,
                          subCategory: val,
                          category: match ? match.category : taskForm.category
                        });
                        setSubCategoryFocused(true);
                      }}
                      onFocus={() => setSubCategoryFocused(true)}
                      onBlur={() => {
                        // Small timeout to allow clicking suggestions
                        setTimeout(() => setSubCategoryFocused(false), 200);
                      }}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    />

                    {subCategoryFocused && (
                      <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1 text-xs">
                        {TASK_CATEGORIES_MAPPING.filter((item) =>
                          item.subCategory.toLowerCase().includes((taskForm.subCategory || "").toLowerCase())
                        ).length === 0 ? (
                          <div className="px-3 py-2 text-slate-400 italic">No matching suggestions</div>
                        ) : (
                          TASK_CATEGORIES_MAPPING.filter((item) =>
                            item.subCategory.toLowerCase().includes((taskForm.subCategory || "").toLowerCase())
                          ).map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setTaskForm({
                                  ...taskForm,
                                  subCategory: item.subCategory,
                                  category: item.category
                                });
                                setSubCategoryFocused(false);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between border-b border-slate-50 last:border-0"
                            >
                              <span className="font-semibold text-slate-800">{item.subCategory}</span>
                              <span className="text-[10px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full font-bold uppercase">{item.category}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  {/* Task Category */}
                  <div className="space-y-1.5 col-span-1">
                    <label className="font-bold text-slate-900">Task Category</label>
                    <select
                      value={taskForm.category || "Others"}
                      onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    >
                      {TASK_CATEGORIES.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Priority Severity */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-900">Filing Priority</label>
                    <select
                      value={taskForm.priority || Priority.Normal}
                      onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as Priority })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    >
                      {Object.values(Priority).map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Task Status */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-900">Execution Status</label>
                    <select
                      value={taskForm.taskStatus || TaskStatus.Open}
                      onChange={(e) => setTaskForm({ ...taskForm, taskStatus: e.target.value as TaskStatus })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    >
                      {Object.values(TaskStatus).map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Due Date target */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-900">Due Target Date (optional)</label>
                    <input
                      type="date"
                      value={taskForm.dueDate || ""}
                      onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium font-mono"
                    />
                    {!taskForm.dueDate && (
                      <p className="text-[10px] text-slate-400 font-semibold">No due date set.</p>
                    )}
                  </div>

                  {/* Reassign (existing task, applies immediately) */}
                  {editingTask && (
                    <div className="col-span-2 p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-1.5">
                      <label className="font-bold text-slate-900">Reassign</label>
                      <select
                        value={taskForm.assignedToMakerId || ""}
                        onChange={(e) => handleReassignTask(editingTask, e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} ({u.department})
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-500">
                        Reassignment saves immediately; other edits save with the button below.
                      </p>
                    </div>
                  )}

                  {/* Maker assignee */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-900">Assignee Maker POC</label>
                    <select
                      value={taskForm.assignedToMakerId || ""}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedToMakerId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    >
                      <option value="">-- Choose Maker --</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName} ({u.department})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Checker assignee */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-900">Review Checker POC</label>
                    <select
                      value={taskForm.checkerId || ""}
                      onChange={(e) => setTaskForm({ ...taskForm, checkerId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition font-medium"
                    >
                      <option value="">-- Choose Checker --</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName} ({u.department})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Critical Filing boolean */}
                  <div className="col-span-2 p-3 bg-indigo-50/40 border border-indigo-100 rounded-xl flex items-center justify-between">
                    <div className="space-y-0.5 max-w-[340px]">
                      <span className="font-bold text-slate-900 block">Critical Filing Audit</span>
                      <span className="text-[10px] text-slate-500 block leading-normal">
                        Requires official signature approval sequence & secondary verification review gates before closure.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={!!taskForm.isCriticalFiling}
                      onChange={(e) => setTaskForm({ ...taskForm, isCriticalFiling: e.target.checked })}
                      className="w-4.5 h-4.5 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Subtask Checklist Checklist Manager */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900 block">Filing Checklist Tasks ({editingSubtasks.length})</span>
                    <p className="text-[10px] text-slate-500 leading-normal">
                      Sub-checks that must be completed to track precise card progress.
                    </p>
                  </div>

                  {/* Input field to add checklist item */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g., Gather MGT-7 signature proofs..."
                      value={newSubtaskText}
                      onChange={(e) => setNewSubtaskText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSubtaskItem();
                        }
                      }}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl focus:border-indigo-500 text-xs font-medium"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtaskItem}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition shrink-0"
                    >
                      Add check
                    </button>
                  </div>

                  {/* List of custom check items */}
                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                    {editingSubtasks.length === 0 ? (
                      <p className="text-slate-400 italic py-1 text-[11px]">No checkitems assigned to this file yet.</p>
                    ) : (
                      editingSubtasks.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2 bg-slate-50 border border-slate-150 rounded-xl text-xs font-medium"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleSubtaskItem(item.id)}
                            className="flex items-center gap-2 text-left flex-1"
                          >
                            {item.isCompleted ? (
                              <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-slate-300 hover:border-indigo-500 transition shrink-0"></div>
                            )}
                            <span className={item.isCompleted ? "line-through text-slate-400 font-normal" : "text-slate-700"}>
                              {item.subtaskName}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSubtaskItem(item.id)}
                            className="text-slate-400 hover:text-rose-650 p-1 rounded-lg"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </form>

              {/* Modal controls */}
              <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingTask(null);
                  }}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveForm}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                >
                  {editingTask ? "Save Modification" : "Deploy Task"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

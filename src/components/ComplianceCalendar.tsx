/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { EntityType, Priority, TaskType, TaskStatus, Dependency, EscalationLevel } from "../types";
import {
  Calendar as CalendarIcon,
  Clock,
  AlertTriangle,
  FolderPlus,
  ArrowRight,
  Sparkles,
  Search,
  CheckCircle,
  AlertOctagon,
  CalendarDays,
  Briefcase,
  MapPin
} from "lucide-react";

interface ComplianceObligation {
  id: string;
  clientId: string;
  companyName: string;
  complianceName: string;
  law: string;
  frequency: string;
  dueDate: string;
  priority: Priority;
  status: "Pending" | "Generated" | "Filed";
}

export default function ComplianceCalendar() {
  const { clients, tasks, users, currentUser, saveTask, setActiveView, setSelectedMatterId } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [lawFilter, setLawFilter] = useState("All");
  const [locFilter, setLocFilter] = useState("All");

  const todayStr = "2026-06-19";
  const todayVal = new Date(todayStr).getTime();

  // --- Dynamic Recurring Obligation Generator ---
  // Generate recurring compliance obligations for all active clients based on entity type!
  const generatedObligations: ComplianceObligation[] = [];

  clients.forEach((client) => {
    if (client.entityType === EntityType.PvtLtd || client.entityType === EntityType.OPC) {
      // Private Company Compliances
      generatedObligations.push(
        {
          id: `obl_${client.id}_mbp1`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "MBP-1 (Disclosure of Interest by Directors)",
          law: "Companies Act, 2013",
          frequency: "Annual",
          dueDate: "2026-06-14", // Overdue!
          priority: Priority.High,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_dir8`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "DIR-8 (Director Disqualification Declaration)",
          law: "Companies Act, 2013",
          frequency: "Annual",
          dueDate: "2026-06-25", // Due this week/month!
          priority: Priority.High,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_dpt3`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "DPT-3 (Return of Deposits)",
          law: "Companies Act, 2013",
          frequency: "Annual",
          dueDate: "2026-06-30", // Due this Month
          priority: Priority.Critical,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_msme`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "MSME-1 Form (Half-yearly Return)",
          law: "Companies Act, 2013",
          frequency: "Half-Yearly",
          dueDate: "2026-10-31", // Upcoming
          priority: Priority.Normal,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_aoc4`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "AOC-4 (Filing of Financial Statements)",
          law: "Companies Act, 2013",
          frequency: "Annual",
          dueDate: "2026-10-30", // Upcoming
          priority: Priority.Critical,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_mgt7`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "MGT-7 (Annual Return of Company)",
          law: "Companies Act, 2013",
          frequency: "Annual",
          dueDate: "2026-11-29", // Upcoming
          priority: Priority.High,
          status: "Pending"
        }
      );
    } else if (client.entityType === EntityType.LLP) {
      // LLP Obligations
      generatedObligations.push(
        {
          id: `obl_${client.id}_form11`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "LLP Form 11 (Annual Return)",
          law: "LLP Act, 2008",
          frequency: "Annual",
          dueDate: "2026-05-30", // Overdue!
          priority: Priority.Critical,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_form8`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "LLP Form 8 (Statement of Account & Solvency)",
          law: "LLP Act, 2008",
          frequency: "Annual",
          dueDate: "2026-10-30", // Upcoming
          priority: Priority.High,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_itr`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "LLP Income Tax Return Filing",
          law: "Income Tax Act, 1961",
          frequency: "Annual",
          dueDate: "2026-07-31", // Upcoming
          priority: Priority.Critical,
          status: "Pending"
        }
      );
    } else if (client.entityType === EntityType.Public) {
      // Public Limited periodic filings
      generatedObligations.push(
        {
          id: `obl_${client.id}_agm`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "Conduction of Annual General Meeting (AGM)",
          law: "Companies Act, 2013",
          frequency: "Annual",
          dueDate: "2026-09-30", // Upcoming
          priority: Priority.Critical,
          status: "Pending"
        },
        {
          id: `obl_${client.id}_listing`,
          clientId: client.id,
          companyName: client.companyName,
          complianceName: "SEBI Compliance certification check-list",
          law: "SEBI Regulations",
          frequency: "Quarterly",
          dueDate: "2026-06-30", // Due this month
          priority: Priority.High,
          status: "Pending"
        }
      );
    }
  });

  // Cross Reference with current tasks to determine if a task has already been created for this compliance!
  const finalObligations = generatedObligations.map((obl) => {
    // If there is an active task whose name contains the compliance code or same name
    const matchesTask = tasks.find(
      (t) =>
        !t.deleted &&
        t.clientId === obl.clientId &&
        (t.taskName.toLowerCase().includes(obl.complianceName.substring(0, 5).toLowerCase()) ||
          (t.taskDescription || "").toLowerCase().includes(obl.complianceName.substring(0, 5).toLowerCase()))
    );

    if (matchesTask) {
      const isDone = matchesTask.taskStatus === TaskStatus.FiledCompleted;
      return {
        ...obl,
        status: isDone ? ("Filed" as const) : ("Generated" as const)
      };
    }
    return obl;
  });

  // --- Timeline Groups ---
  const overdueList: ComplianceObligation[] = [];
  const dueThisWeekList: ComplianceObligation[] = [];
  const dueThisMonthList: ComplianceObligation[] = [];
  const upcomingList: ComplianceObligation[] = [];

  finalObligations.forEach((obl) => {
    const obVal = new Date(obl.dueDate).getTime();
    const difDays = (obVal - todayVal) / (1000 * 60 * 60 * 24);

    const matchesSearch =
      obl.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      obl.complianceName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLaw = lawFilter === "All" || obl.law.toLowerCase().includes(lawFilter.toLowerCase());

    const client = clients.find((c) => c.id === obl.clientId);
    const matchesLocation =
      locFilter === "All" ||
      (client && (
        client.state?.toLowerCase().includes(locFilter.toLowerCase()) ||
        (locFilter === "Noida" && client.state?.toLowerCase().includes("delhi")) ||
        users.find((u) => u.id === client.assignedManagerId)?.location === locFilter
      ));

    if (!matchesSearch || !matchesLaw || !matchesLocation) return;

    if (obVal < todayVal && obl.status !== "Filed") {
      overdueList.push(obl);
    } else if (difDays >= 0 && difDays <= 7) {
      dueThisWeekList.push(obl);
    } else if (difDays > 7 && difDays <= 30) {
      dueThisMonthList.push(obl);
    } else {
      upcomingList.push(obl);
    }
  });

  // Action: Generate a task for this obligation, auto-assigned to the
  // client's Secretarial POC. Without a POC the task goes to the
  // POC_MISSING queue for the manager instead of general Unassigned.
  const handleAutoGenerateTask = async (obl: ComplianceObligation) => {
    // Block duplicates: same client + compliance + due date already generated.
    const duplicate = tasks.find(
      (t) =>
        !t.deleted &&
        t.clientId === obl.clientId &&
        t.dueDate === obl.dueDate &&
        t.taskName.toLowerCase().includes(obl.complianceName.toLowerCase())
    );
    if (duplicate || obl.status !== "Pending") {
      alert(
        `A task for "${obl.complianceName}" (${obl.companyName}, due ${obl.dueDate}) already exists. Duplicate generation is blocked.`
      );
      return;
    }

    const client = clients.find((c) => c.id === obl.clientId);
    const pocId = client?.secretarialPocId || "";

    const taskId = `task_auto_${Date.now()}`;
    const newTask = {
      id: taskId,
      matterId: "general_compliance",
      clientId: obl.clientId,
      taskName: `Automatic Execution: ${obl.complianceName}`,
      taskType: obl.law.includes("LLP") ? TaskType.Secretarial : TaskType.ROC,
      taskDescription: `Auto-generated regulatory task tracking compliance calendar requirement ${obl.complianceName}. Check requirements under Companies Act / LLP act.`,
      taskStatus: pocId ? TaskStatus.Assigned : TaskStatus.Open,
      priority: obl.priority,
      isCriticalFiling: obl.priority === Priority.Critical || obl.priority === Priority.High,
      dueDate: obl.dueDate,
      assignedToMakerId: pocId,
      checkerId: "",
      approverId: "",
      createdBy: currentUser?.id || "system",
      assignedDate: todayStr,
      dependency: Dependency.None,
      escalationLevel: EscalationLevel.None,
      ...(pocId ? {} : { assignmentQueue: "POC_MISSING" }),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveTask(newTask as any);
  };

  return (
    <div className="space-y-6" id="cos_compliance_calendar_root">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Automated Compliance Calendar
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Dynamic timeline schedules derived from incorporations and legal entity category requirements.
          </p>
        </div>
      </div>

      {/* Toolbar Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by client trade or compliance code name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 outline-none rounded-xl py-2 pl-10 pr-4 focus:bg-white focus:border-indigo-500 transition"
          />
        </div>
        <select
          value={lawFilter}
          onChange={(e) => setLawFilter(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-250 py-2.5 px-4 rounded-xl self-stretch sm:self-auto font-semibold text-slate-700"
        >
          <option value="All">All Jurisdictions</option>
          <option value="Companies">Companies Act, 2013</option>
          <option value="LLP">LLP Act, 2008</option>
          <option value="Income Tax">Income Tax, 1961</option>
        </select>

        <select
          value={locFilter}
          onChange={(e) => setLocFilter(e.target.value)}
          className="text-xs bg-slate-50 border border-slate-250 py-2.5 px-4 rounded-xl self-stretch sm:self-auto font-semibold text-slate-700"
        >
          <option value="All">All Office Locations</option>
          <option value="Noida">Noida Desk</option>
          <option value="Bangalore">Bangalore Desk</option>
        </select>
      </div>

      {/* Calendar Columns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Overdue */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white px-4 py-3 border-l-4 border-rose-500 rounded-xl shadow-sm">
            <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4 text-rose-500" />
              Overdue Filings
            </span>
            <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full font-mono">
              {overdueList.length}
            </span>
          </div>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {overdueList.length === 0 ? (
              <p className="text-center text-slate-400 py-6 text-xs bg-white border border-dashed rounded-xl p-4">Clean timeline!</p>
            ) : (
              overdueList.map(obl => (
                <ObligationCard key={obl.id} obl={obl} onAction={handleAutoGenerateTask} />
              ))
            )}
          </div>
        </div>

        {/* Due This Week */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white px-4 py-3 border-l-4 border-amber-500 rounded-xl shadow-sm">
            <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              Due This Week
            </span>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-mono">
              {dueThisWeekList.length}
            </span>
          </div>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {dueThisWeekList.length === 0 ? (
              <p className="text-center text-slate-400 py-6 text-xs bg-white border border-dashed rounded-xl p-4">No filings due this window.</p>
            ) : (
              dueThisWeekList.map(obl => (
                <ObligationCard key={obl.id} obl={obl} onAction={handleAutoGenerateTask} />
              ))
            )}
          </div>
        </div>

        {/* Due This Month */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white px-4 py-3 border-l-4 border-indigo-500 rounded-xl shadow-sm">
            <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-indigo-500" />
              Due This Month
            </span>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full font-mono">
              {dueThisMonthList.length}
            </span>
          </div>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {dueThisMonthList.length === 0 ? (
              <p className="text-center text-slate-400 py-6 text-xs bg-white border border-dashed rounded-xl p-4">No remaining monthly tasks.</p>
            ) : (
              dueThisMonthList.map(obl => (
                <ObligationCard key={obl.id} obl={obl} onAction={handleAutoGenerateTask} />
              ))
            )}
          </div>
        </div>

        {/* Upcoming */}
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white px-4 py-3 border-l-4 border-slate-400 rounded-xl shadow-sm">
            <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-slate-400" />
              Upcoming Pipeline
            </span>
            <span className="text-xs font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded-full font-mono">
              {upcomingList.length}
            </span>
          </div>
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {upcomingList.length === 0 ? (
              <p className="text-center text-slate-400 py-6 text-xs bg-white border border-dashed rounded-xl p-4">No upcoming pipeline events.</p>
            ) : (
              upcomingList.map(obl => (
                <ObligationCard key={obl.id} obl={obl} onAction={handleAutoGenerateTask} />
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// Inner helper card for single obligation list
function ObligationCard({ obl, onAction }: { key?: string; obl: ComplianceObligation; onAction: (obl: ComplianceObligation) => any }) {
  const isPending = obl.status === "Pending";
  const isGenerated = obl.status === "Generated";
  const isFiled = obl.status === "Filed";

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 hover:shadow-md transition space-y-3">
      <div className="space-y-1">
        <span className="text-[9px] uppercase font-bold text-slate-400 font-mono tracking-wide">{obl.law}</span>
        <h4 className="font-semibold text-slate-900 leading-tight text-xs">
          {obl.complianceName}
        </h4>
        <p className="text-[10px] text-indigo-700 font-bold uppercase truncate">{obl.companyName}</p>
      </div>

      <div className="flex items-center justify-between pt-2 border-t text-[11px] gap-2">
        <span className="text-slate-500 font-medium font-mono">
          Due: <span className="text-slate-900 font-bold">{obl.dueDate}</span>
        </span>

        {isPending && (
          <button
            onClick={() => onAction(obl)}
            className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-150 hover:bg-indigo-100/55 transition rounded px-2 py-1 flex items-center gap-1 uppercase"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Generate Task</span>
          </button>
        )}

        {isGenerated && (
          <span className="text-[10px] font-bold uppercase text-amber-700 bg-amber-50 px-2 py-1 border border-amber-100 rounded inline-flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Active Task</span>
          </span>
        )}

        {isFiled && (
          <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-1 border border-emerald-100 rounded inline-flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Filed Completed</span>
          </span>
        )}
      </div>
    </div>
  );
}

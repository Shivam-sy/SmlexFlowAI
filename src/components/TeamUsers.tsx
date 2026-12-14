/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { User, Location, Role, Department, TaskStatus } from "../types";
import {
  Users,
  MapPin,
  TrendingUp,
  Mail,
  Phone,
  Plus,
  ArrowRight,
  ShieldAlert,
  Calendar,
  Layers,
  Sparkles,
  Award,
  Trash2,
  X,
  Search,
  CheckCircle,
  Clock,
  Briefcase,
  UserCheck
} from "lucide-react";

export default function TeamUsers() {
  const {
    users,
    tasks,
    matters,
    currentUser,
    saveUser
  } = useApp();

  const [activeTab, setActiveTab] = useState<"Directory" | "Form">("Directory");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [locFilter, setLocFilter] = useState("All");

  // Form State
  const [userForm, setUserForm] = useState<Partial<User>>({
    fullName: "",
    email: "",
    mobile: "",
    location: Location.Noida,
    role: Role.Executive,
    reportingManagerId: "user_head_1",
    status: "Active",
    dateOfJoining: new Date().toISOString().substring(0, 10),
    department: Department.Secretarial,
    skillTags: [],
    capacityScore: 80
  });

  const [newSkill, setNewSkill] = useState("");

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.department.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLoc = locFilter === "All" || u.location === locFilter;

    return matchesSearch && matchesLoc;
  });

  const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.fullName || !userForm.email) return;

    const payload: User = {
      ...(userForm as User),
      id: userForm.id || `user_staff_${Date.now()}`,
      status: "Active",
      createdAt: userForm.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveUser(payload);
    setActiveTab("Directory");

    // Reset Form
    setUserForm({
      fullName: "",
      email: "",
      mobile: "",
      location: Location.Noida,
      role: Role.Executive,
      reportingManagerId: "user_head_1",
      status: "Active",
      dateOfJoining: new Date().toISOString().substring(0, 10),
      department: Department.Secretarial,
      skillTags: [],
      capacityScore: 80
    });
  };

  const handleToggleFormSkill = (skill: string) => {
    const list = userForm.skillTags || [];
    if (list.includes(skill)) {
      setUserForm({ ...userForm, skillTags: list.filter(s => s !== skill) });
    } else {
      setUserForm({ ...userForm, skillTags: [...list, skill] });
    }
  };

  const handleCustomSkillAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    const list = userForm.skillTags || [];
    if (!list.includes(newSkill.trim())) {
      setUserForm({ ...userForm, skillTags: [...list, newSkill.trim()] });
    }
    setNewSkill("");
  };

  // Dynamic calculations for selected employee
  const employeeTasks = selectedUser
    ? tasks.filter(t => t.assignedToMakerId === selectedUser.id && t.taskStatus !== TaskStatus.FiledCompleted)
    : [];

  const employeeMatters = selectedUser
    ? matters.filter(m => m.matterPocId === selectedUser.id || m.executionTeamIds?.includes(selectedUser.id))
    : [];

  return (
    <div className="space-y-6" id="cos_team_users_root">
      {/* Dashboard Top */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Regional Team Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit Noida and Bangalore compliance desks, monitor workload allocations, and review reporting hierarchies.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200">
            <button
              onClick={() => {
                setActiveTab("Directory");
                setSelectedUser(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "Directory"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Staff Directory
            </button>
            {(currentUser?.role === Role.Head) && (
              <button
                onClick={() => {
                  setActiveTab("Form");
                  setSelectedUser(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition flex items-center gap-1.5 ${
                  activeTab === "Form"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Onboard Expert</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {activeTab === "Directory" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Members List Grid */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search Filters */}
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center gap-4">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter users by name, email, department, skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 outline-none rounded-xl py-2 pl-10 pr-4 focus:bg-white focus:border-indigo-500 transition"
                />
              </div>

              <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-250 self-stretch sm:self-auto">
                {["All", Location.Noida, Location.Bangalore].map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setLocFilter(loc)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                      locFilter === loc
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            {/* Profile grids */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredUsers.length === 0 ? (
                <p className="col-span-full py-12 text-center text-slate-400 text-xs bg-white rounded-xl border">
                  No registered staff matches this search criteria.
                </p>
              ) : (
                filteredUsers.map((user) => {
                  const percentCap = user.capacityScore || 80;
                  const barColor = percentCap > 90 ? "bg-rose-500" : percentCap > 70 ? "bg-amber-500" : "bg-emerald-500";
                  
                  return (
                    <div
                      key={user.id}
                      className={`bg-white rounded-2xl border p-5 flex flex-col justify-between hover:border-indigo-150 cursor-pointer transition ${
                        selectedUser?.id === user.id ? "border-indigo-500 ring-2 ring-indigo-50 shadow-sm" : "border-slate-100"
                      }`}
                      onClick={() => setSelectedUser(user)}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 shadow-sm">
                              {user.photoUrl ? (
                                <img 
                                  src={user.photoUrl} 
                                  alt={user.fullName} 
                                  className="w-full h-full object-cover" 
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="text-xs font-bold text-slate-500 uppercase">
                                  {user.fullName.substring(0, 2)}
                                </div>
                              )}
                            </div>
                            <div className="space-y-0.5">
                              <h3 className="font-bold text-slate-950 text-[15px]">{user.fullName}</h3>
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block text-indigo-700">
                                {user.role} • {user.department}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 flex items-center gap-1 font-mono shrink-0">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {user.location}
                          </span>
                        </div>

                        {/* Capacity Load Bar */}
                        <div className="space-y-1.5 pt-1.5">
                          <div className="flex justify-between text-[10px] text-slate-400 font-bold uppercase">
                            <span>Capacity Allocation Load:</span>
                            <span className="font-mono text-slate-800 font-bold">{percentCap}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className={`h-full ${barColor}`} style={{ width: `${percentCap}%` }}></div>
                          </div>
                        </div>

                        {/* Skill Tags */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {user.skillTags?.map(skill => (
                            <span key={skill} className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-50 border rounded text-slate-500 font-mono">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3.5 mt-4 border-t border-slate-50 text-[11px] text-slate-400 font-medium">
                        <span className="flex items-center gap-1 font-mono">
                          <Calendar className="w-3.5 h-3.5" />
                          Joined {user.dateOfJoining}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-300" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Details / Workload Column */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 overflow-hidden">
            {selectedUser ? (
              <div className="space-y-6 text-xs text-slate-600">
                <div className="pb-4 border-b space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="bg-slate-100 px-2 py-0.5 font-mono text-[9px] font-bold uppercase rounded text-slate-400">
                      PROFILE ID: {selectedUser.id}
                    </span>
                    <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-slate-600">
                      ✕
                    </button>
                  </div>
                  <div className="flex items-center gap-4 py-1">
                    <div className="w-14 h-14 rounded-full border border-indigo-100 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 shadow-md">
                      {selectedUser.photoUrl ? (
                        <img 
                          src={selectedUser.photoUrl} 
                          alt={selectedUser.fullName} 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="text-sm font-bold text-indigo-700 uppercase">
                          {selectedUser.fullName.substring(0, 2)}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-[15px]">{selectedUser.fullName}</h3>
                      <span className="text-[10px] text-indigo-750 font-bold uppercase tracking-wide">
                        {selectedUser.role} • {selectedUser.department}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono text-slate-700">{selectedUser.email}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono text-slate-705">{selectedUser.mobile || "Not registered"}</span>
                    </p>
                  </div>
                </div>

                {/* Hierarchy reporting line */}
                <div className="p-3.5 bg-slate-50 border rounded-xl space-y-1.5">
                  <span className="font-bold text-slate-805 block text-[10px] uppercase tracking-wide">Workplace Hierarchy Link</span>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-slate-800">Supervisor Lead:</span>
                    <span className="font-bold text-indigo-700 font-mono">
                      {selectedUser.reportingManagerId
                        ? users.find(u => u.id === selectedUser.reportingManagerId)?.fullName || "Amit Sharma"
                        : "Director / Self-lead"}
                    </span>
                  </div>
                </div>

                {/* Capacity Score & Skill Badges */}
                <div className="space-y-4">
                  <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-indigo-500" />
                        Workplace Capacity Score
                      </span>
                      <span className="font-mono font-extrabold text-indigo-700 bg-white border border-indigo-200 px-2 py-0.5 rounded-lg">
                        {selectedUser.capacityScore || 100}% Available
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div 
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${selectedUser.capacityScore || 100}%` }}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-normal">
                      Based on dynamic operational parameters and desk presence.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <span className="font-bold text-slate-800 text-[10px] uppercase tracking-wide block">Assigned Core Competencies</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedUser.skillTags && selectedUser.skillTags.length > 0 ? (
                        selectedUser.skillTags.map(skill => (
                          <span key={skill} className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-slate-50 border border-slate-200 text-slate-650 rounded-lg font-mono">
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400 italic">No custom tags assigned yet.</span>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="h-[400px] flex flex-col items-center justify-center text-slate-400 text-center text-xs space-y-2">
                <Users className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                <p className="font-semibold text-slate-500">Staff Workload Terminal</p>
                <p className="max-w-[200px] text-[11px]">
                  Select an expert employee from the directory catalogs to audit their real-time load capacity, departments, and active supervisions.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Add team member form */
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 col-span-3 max-w-2xl mx-auto">
          <form onSubmit={handleSubmitUser} className="space-y-6 text-xs text-slate-700">
            <div>
              <h3 className="text-base font-bold text-slate-900 border-b pb-2 flex items-center gap-1.5 font-sans">
                <Sparkles className="w-4.5 h-4.5 text-indigo-500" />
                Onboard Legal Expert Profile
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Expert Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Deepika Roy"
                  value={userForm.fullName}
                  onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded-xl outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Workplace Login Email *</label>
                <input
                  type="email"
                  required
                  placeholder="deepika.roy@startupmovers.co"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded-xl outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Mobile Contact Number</label>
                <input
                  type="tel"
                  placeholder="+91 98..."
                  value={userForm.mobile}
                  onChange={(e) => setUserForm({ ...userForm, mobile: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded-xl outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Corporate Station Office *</label>
                <select
                  value={userForm.location}
                  onChange={(e) => setUserForm({ ...userForm, location: e.target.value as Location })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none bg-slate-50/50 font-bold text-slate-700"
                >
                  <option value={Location.Noida}>Noida Headquarters office</option>
                  <option value={Location.Bangalore}>Bangalore Technical branch</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Central Role Hierarchy *</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Role })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none bg-slate-50/50 font-bold text-slate-700"
                >
                  <option value={Role.Executive}>Executive</option>
                  <option value={Role.SeniorExecutive}>Senior Executive</option>
                  <option value={Role.TL}>Team Lead (TL)</option>
                  <option value={Role.Manager}>Manager</option>
                  <option value={Role.Head}>Admin & Founder</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Assigned Department *</label>
                <select
                  value={userForm.department}
                  onChange={(e) => setUserForm({ ...userForm, department: e.target.value as Department })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none bg-slate-50/50 font-bold text-slate-700"
                >
                  <option value={Department.Secretarial}>Secretarial Law</option>
                  <option value={Department.Legal}>Legal Desk</option>
                  <option value={Department.AccountingPartner}>Accounting Partner</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Supervisor Manager link *</label>
                <select
                  value={userForm.reportingManagerId}
                  onChange={(e) => setUserForm({ ...userForm, reportingManagerId: e.target.value })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none bg-slate-50/50 font-bold text-slate-700"
                >
                  {users.filter(u => u.role === Role.Head || u.role === Role.Manager).map(u => (
                    <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Skills selection */}
            <div className="p-4 bg-slate-50 rounded-xl space-y-2.5 border border-slate-200">
              <span className="font-bold text-slate-900 block text-xs">Skills & Regulatory domains tags</span>
              <div className="flex flex-wrap gap-2">
                {["ROC", "FEMA", "Funding", "DD", "ESOP", "LLP", "GST", "AOC-4", "MGT-7"].map(skill => {
                  const isChecked = (userForm.skillTags || []).includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleToggleFormSkill(skill)}
                      className={`px-3 py-1.5 border rounded-lg text-xs font-semibold tracking-wide transition ${
                        isChecked ? "bg-slate-900 border-slate-950 text-white" : "bg-white text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("Directory");
                }}
                className="px-4 py-2 border rounded-xl text-slate-600 font-semibold tracking-wide hover:bg-slate-50"
              >
                Cancel Process
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-slate-900 border border-slate-950 font-semibold tracking-wide text-white hover:bg-slate-800 rounded-xl"
              >
                Conclude Onboard profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

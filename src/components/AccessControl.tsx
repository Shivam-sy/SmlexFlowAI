/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { User, Role, Location } from "../types";
import { 
  ShieldAlert, 
  CheckCircle, 
  UserPlus, 
  UserMinus, 
  Edit2, 
  X, 
  Check, 
  Users,
  MapPin,
  Calendar,
  Briefcase,
  Search,
  CheckCircle2,
  XCircle
} from "lucide-react";

export default function AccessControl() {
  const { users, currentUser, saveUser, resetToSeeds } = useApp();
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [purgeStatus, setPurgeStatus] = useState<"idle" | "confirming" | "purging" | "success">("idle");
  
  // Edit Form State
  const [editDob, setEditDob] = useState("");

  const handlePurgeData = async () => {
    setPurgeStatus("purging");
    try {
      await resetToSeeds();
      setPurgeStatus("success");
      setTimeout(() => setPurgeStatus("idle"), 5000);
    } catch (err) {
      console.error("Purging live DB failed", err);
      setPurgeStatus("idle");
    }
  };
  const [editRole, setEditRole] = useState<Role>(Role.Executive);
  const [editLocation, setEditLocation] = useState<Location>(Location.Noida);
  const [searchQuery, setSearchQuery] = useState("");
  const [locFilter, setLocFilter] = useState("All");

  // Check if current user is Admin/Founder (Role.Head) or Whitelisted
  const isAdmin = 
    currentUser?.role === Role.Head || 
    currentUser?.email.toLowerCase() === "avinashrao333@gmail.com" || 
    currentUser?.email.toLowerCase() === "casambhavmehrotra@gmail.com" ||
    currentUser?.email.toLowerCase() === "avinashcstool@gmail.com";

  // Filter users to display: those registered using @startup-movers.com, or whitelisted
  const filteredUsers = users.filter((u) => {
    const emailLower = u.email.toLowerCase();
    const matchesDomain = 
      emailLower.endsWith("@startup-movers.com") || 
      emailLower === "avinashrao333@gmail.com" ||
      emailLower === "casambhavmehrotra@gmail.com" ||
      emailLower === "avinashcstool@gmail.com";
      
    if (!matchesDomain) return false;

    const matchesLocation = locFilter === "All" || u.location === locFilter;
    if (!matchesLocation) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) || 
        u.email.toLowerCase().includes(q) || 
        u.role.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const startEdit = (user: User) => {
    setEditingUserId(user.id);
    setEditDob(user.dob || "");
    setEditRole(user.role);
    setEditLocation(user.location);
  };

  const handleSaveEdit = async (user: User) => {
    const updatedUser: User = {
      ...user,
      dob: editDob,
      role: editRole,
      location: editLocation,
      updatedAt: new Date().toISOString()
    };
    await saveUser(updatedUser);
    setEditingUserId(null);
  };

  const toggleApproval = async (user: User, shouldApprove: boolean) => {
    const updatedUser: User = {
      ...user,
      isConfirmed: shouldApprove,
      status: shouldApprove ? "Active" : "Inactive",
      updatedAt: new Date().toISOString()
    };
    await saveUser(updatedUser);
  };

  return (
    <div className="space-y-6" id="cos_access_control_view">
      {/* Top Banner / Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 border border-slate-100 rounded-3xl shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <span>Access & Control Management</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Manage, verify, and authorize corporate accounts registered under @startup-movers.com.
          </p>
        </div>

        {/* Search & Location Filter */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-60">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search profiles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl outline-none text-xs focus:border-indigo-500 bg-slate-50/50 focus:bg-white transition font-medium"
            />
          </div>

          <select
            value={locFilter}
            onChange={(e) => setLocFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 py-2 px-3 rounded-xl outline-none focus:bg-white text-slate-700 font-semibold w-full sm:w-auto"
          >
            <option value="All">All Locations</option>
            <option value="Noida">Noida Desk</option>
            <option value="Bangalore">Bangalore Desk</option>
          </select>
        </div>
      </div>

      {isAdmin && (
        <div className="p-5 bg-rose-50 border border-rose-100/80 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-rose-900 animate-fade-in shadow-sm">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-900 text-sm">Database Purge Control</p>
              <p className="text-slate-500 font-semibold mt-0.5 leading-relaxed">
                Remove all pre-seeded dummy/demo documents (Clients, Billings, Directors, Shareholders) from your live Firestore environment. 
                This will leave you with a clean slate while preserving your administrator account.
              </p>
            </div>
          </div>
          <div className="shrink-0">
            {purgeStatus === "idle" ? (
              <button
                type="button"
                onClick={() => setPurgeStatus("confirming")}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-sm hover:shadow-md transition cursor-pointer"
              >
                Delete All Dummy Data
              </button>
            ) : purgeStatus === "confirming" ? (
              <div className="flex items-center gap-2">
                <span className="font-bold text-rose-800">Confirm deletion?</span>
                <button
                  type="button"
                  onClick={handlePurgeData}
                  className="px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-xl transition cursor-pointer"
                >
                  Yes, Purge DB
                </button>
                <button
                  type="button"
                  onClick={() => setPurgeStatus("idle")}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : purgeStatus === "purging" ? (
              <span className="inline-flex items-center gap-2 text-rose-700 font-bold">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping"></span>
                <span>Purging all collections...</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-850 font-bold bg-emerald-50 border border-emerald-100 px-4 py-2.5 rounded-xl">
                <Check className="w-4 h-4 text-emerald-650" />
                <span>All Dummy Data Purged Successfully!</span>
              </span>
            )}
          </div>
        </div>
      )}

      {!isAdmin && (
        <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="font-semibold leading-relaxed">
            <strong>Viewing Mode Only:</strong> You do not possess Founder/Admin privileges. You can view registered colleagues, but modifications and profile confirmations require Administrator authorization.
          </p>
        </div>
      )}

      {/* User Grid/Row Directory */}
      <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs text-slate-700">
            <thead>
              <tr className="border-b bg-slate-50/70 text-slate-500 font-bold">
                <th className="p-4 pl-6">Profile & Contact</th>
                <th className="p-4">Date of Birth</th>
                <th className="p-4">Designation</th>
                <th className="p-4">Location</th>
                <th className="p-4">Status</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-medium">
                    No corporate profiles found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isEditing = editingUserId === user.id;
                  const isUserConfirmed = user.isConfirmed || user.status === "Active";

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/50 transition duration-150">
                      {/* Avatar & Contact Info */}
                      <td className="p-4 pl-6">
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
                            <h4 className="font-bold text-slate-900">{user.fullName}</h4>
                            <p className="text-[11px] text-slate-400 font-semibold">{user.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* DOB Field */}
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            type="date"
                            value={editDob}
                            onChange={(e) => setEditDob(e.target.value)}
                            className="p-1.5 border rounded-lg text-xs outline-none focus:border-indigo-500 bg-slate-50"
                          />
                        ) : (
                          <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{user.dob ? new Date(user.dob).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Skipped/Not Set"}</span>
                          </div>
                        )}
                      </td>

                      {/* Designation */}
                      <td className="p-4">
                        {isEditing ? (
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value as Role)}
                            className="p-1.5 border rounded-lg text-xs outline-none focus:border-indigo-500 bg-slate-50"
                          >
                            <option value={Role.Executive}>Executive</option>
                            <option value={Role.SeniorExecutive}>Senior Executive</option>
                            <option value={Role.TL}>Team Lead (TL)</option>
                            <option value={Role.Manager}>Manager</option>
                            <option value={Role.Head}>Head / Admin</option>
                          </select>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 text-slate-700 rounded-lg font-bold text-[11px]">
                            <Briefcase className="w-3 h-3 text-slate-400" />
                            <span>{user.role}</span>
                          </div>
                        )}
                      </td>

                      {/* Location */}
                      <td className="p-4">
                        {isEditing ? (
                          <select
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value as Location)}
                            className="p-1.5 border rounded-lg text-xs outline-none focus:border-indigo-500 bg-slate-50"
                          >
                            <option value={Location.Noida}>Noida</option>
                            <option value={Location.Bangalore}>Bangalore</option>
                          </select>
                        ) : (
                          <div className="flex items-center gap-1 text-slate-600 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{user.location}</span>
                          </div>
                        )}
                      </td>

                      {/* Status Checkbox/Badge */}
                      <td className="p-4">
                        {isUserConfirmed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Confirmed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-full text-[10px] font-bold animate-pulse">
                            <XCircle className="w-3 h-3" />
                            <span>Pending Confirmation</span>
                          </span>
                        )}
                      </td>

                      {/* Row Actions */}
                      <td className="p-4 pr-6 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleSaveEdit(user)}
                                className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                                title="Save Profile Settings"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingUserId(null)}
                                className="p-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 transition"
                                title="Cancel Edit"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              {isAdmin && (
                                <>
                                  <button
                                    onClick={() => startEdit(user)}
                                    className="p-1.5 border border-slate-200 hover:bg-slate-100 transition rounded-lg text-slate-600"
                                    title="Edit Profile Settings (Founder only)"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>

                                  {isUserConfirmed ? (
                                    <button
                                      onClick={() => toggleApproval(user, false)}
                                      className="px-2 py-1 bg-rose-50 border border-rose-100 hover:bg-rose-100 transition text-rose-700 rounded-lg font-bold text-[10px]"
                                      title="Suspend Confirmation"
                                    >
                                      Revoke Access
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => toggleApproval(user, true)}
                                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 transition text-white rounded-lg font-bold text-[10px] shadow-sm"
                                      title="Confirm Profile"
                                    >
                                      Approve & Grant Access
                                    </button>
                                  )}
                                </>
                              )}
                            </>
                          )}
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
  );
}

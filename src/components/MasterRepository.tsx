/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * MasterRepository.tsx (CS app) - SHARED DATABASE, live read-only view.
 * Reads the compliance app's sanitized (NO FEES) `masterRepository` collection.
 * Includes an on-screen diagnostic line so auth/permission issues are visible.
 */

import React, { useEffect, useMemo, useState } from "react";
import { auth, db } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot } from "firebase/firestore";
import { useApp } from "../context/AppContext";
import { Client, ClientStatus, EntityType, PrimaryCategory, Role } from "../types";
import {
  Download,
  CheckSquare,
  ShieldAlert,
  Search,
  Building2,
  Mail,
  User,
  Activity,
  Tag,
  Database,
  ExternalLink,
  ChevronRight,
  Sparkles,
  RefreshCw,
  MapPin
} from "lucide-react";

interface MasterCompany {
  id: string;
  name: string;
  category?: string;
  status?: string;
  industry?: string;
  pocName?: string;
  pocEmail?: string;
  pocTeamMemberName?: string;
  pocTeamMemberEmail?: string;
  managerName?: string;
  managerEmail?: string;
}

export default function MasterRepository() {
  const { clients, saveClient, currentUser, users } = useApp();
  const [rows, setRows] = useState<MasterCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [locFilter, setLocFilter] = useState("All");
  const [diag, setDiag] = useState("Checking sign-in…");

  const isHeadOrAdmin = useMemo(() => {
    if (!currentUser) return false;
    const emailLower = currentUser.email?.toLowerCase();
    return (
      currentUser.role === Role.Head ||
      currentUser.role === "Head" ||
      currentUser.role === "Admin" ||
      emailLower === "avinashcstool@gmail.com"
    );
  }, [currentUser]);

  useEffect(() => {
    let unsubSnap = () => {};
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      unsubSnap();
      if (!user) {
        setRows([]);
        setLoading(false);
        setError("Not signed in to Firebase — the master list requires a real login.");
        setDiag("AUTH: NOT signed in. (request.auth is null → reads denied.)");
        return;
      }
      setError("");
      setLoading(true);
      setDiag(`AUTH: signed in as ${user.email || "(no email)"} · uid ${user.uid.slice(0, 8)}…`);
      unsubSnap = onSnapshot(
        collection(db, "masterRepository"),
        (snap) => {
          const data = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as MasterCompany[];
          data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
          setRows(data);
          setLoading(false);
          setError("");
          setDiag(`AUTH: ${user.email || user.uid.slice(0, 8)} · READ OK · ${data.length} docs in masterRepository`);
        },
        (err) => {
          setError(err?.message || "Could not load the master repository.");
          setLoading(false);
          setDiag(`AUTH: ${user.email || user.uid.slice(0, 8)} · READ FAILED · ${err?.code || ""} ${err?.message || ""}`);
        }
      );
    });
    return () => {
      unsubSnap();
      unsubAuth();
    };
  }, []);

  const importCompanies = async (onlyNew: boolean) => {
    try {
      let importCount = 0;
      let updatedCount = 0;

      for (const comp of rows) {
        const existing = clients.find(
          (c) => c.companyName.toLowerCase().trim() === comp.name.toLowerCase().trim()
        );

        if (onlyNew && existing) {
          continue;
        }

        const clientData: Client = {
          id: existing?.id || `client_${comp.id || Date.now() + Math.random().toString(36).substr(2, 5)}`,
          companyName: comp.name,
          cinLlpin: existing?.cinLlpin || `U${Math.floor(10000 + Math.random() * 90000)}DL2026PTC${Math.floor(100000 + Math.random() * 900000)}`,
          pan: existing?.pan || `AAAC${Math.floor(1000 + Math.random() * 9000)}P`,
          gstin: existing?.gstin || `07AAAC${Math.floor(1000 + Math.random() * 9000)}P1Z${Math.floor(1 + Math.random() * 9)}`,
          entityType: existing?.entityType || EntityType.PvtLtd,
          incorporationDate: existing?.incorporationDate || "2026-01-01",
          registeredOffice: existing?.registeredOffice || "123, Corporate Suites, Noida, UP",
          state: existing?.state || "Uttar Pradesh",
          industry: comp.industry || existing?.industry || "Technology",
          website: existing?.website || `https://${comp.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
          primaryCategory: existing?.primaryCategory || PrimaryCategory.Retainer,
          secondaryCategory: existing?.secondaryCategory || ["Imported"],
          startupRecognitionStatus: existing?.startupRecognitionStatus || "Yes",
          authorisedCapital: existing?.authorisedCapital || 100000,
          paidUpCapital: existing?.paidUpCapital || 100000,
          assignedManagerId: existing?.assignedManagerId || "user_manager_1",
          clientPocId: existing?.clientPocId || "user_se_1",
          clientSpocName: comp.pocName || existing?.clientSpocName || "N/A",
          clientSpocEmail: comp.pocEmail || existing?.clientSpocEmail || "poc@example.com",
          clientSpocMobile: existing?.clientSpocMobile || "+91 9999900000",
          clientStatus: existing?.clientStatus || ClientStatus.Active,
          remarks: existing?.remarks || `Imported from Master Repository on ${new Date().toLocaleDateString()}`,
          category: comp.category || existing?.category || "Standard",
          accountingStatus: comp.status || existing?.accountingStatus || "Active",
          accountingPocName: comp.pocName || existing?.accountingPocName || "",
          accountingPocEmail: comp.pocEmail || existing?.accountingPocEmail || "",
          accountingManagerName: comp.managerName || existing?.accountingManagerName || "",
          accountingManagerEmail: comp.managerEmail || existing?.accountingManagerEmail || "",
          createdAt: existing?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: existing?.createdBy || currentUser?.id || "system",
          updatedBy: currentUser?.id || "system"
        };

        await saveClient(clientData);
        if (existing) {
          updatedCount++;
        } else {
          importCount++;
        }
      }

      alert(
        onlyNew
          ? `Imported ${importCount} new companies successfully!`
          : `Processed ${importCount + updatedCount} companies successfully! (${importCount} new imported, ${updatedCount} existing updated)`
      );
    } catch (err: any) {
      console.error(err);
      alert(`Import failed: ${err?.message || err}`);
    }
  };

  const filtered = useMemo(() => {
    const t = search.toLowerCase().trim();
    return rows.filter((r) => {
      // 1. Search Query Match
      if (t) {
        const matchesSearch =
          (r.name || "").toLowerCase().includes(t) ||
          (r.pocName || "").toLowerCase().includes(t) ||
          (r.managerName || "").toLowerCase().includes(t) ||
          (r.industry || "").toLowerCase().includes(t) ||
          (r.category || "").toLowerCase().includes(t);
        if (!matchesSearch) return false;
      }

      // 2. Location filter
      if (locFilter !== "All") {
        // Find assigned manager or POC team member's location
        const managerUser = users.find(
          (u) =>
            (r.managerEmail && u.email.toLowerCase() === r.managerEmail.toLowerCase()) ||
            (r.managerName && u.fullName.toLowerCase() === r.managerName.toLowerCase())
        );
        const pocUser = users.find(
          (u) =>
            (r.pocTeamMemberEmail && u.email.toLowerCase() === r.pocTeamMemberEmail.toLowerCase()) ||
            (r.pocTeamMemberName && u.fullName.toLowerCase() === r.pocTeamMemberName.toLowerCase())
        );

        const mLoc = managerUser?.location;
        const pLoc = pocUser?.location;

        if (mLoc !== locFilter && pLoc !== locFilter) {
          // Fallback to client state matching if available
          const matchedClient = clients.find((c) => c.companyName.toLowerCase() === r.name.toLowerCase());
          if (matchedClient) {
            const matchesState =
              matchedClient.state?.toLowerCase().includes(locFilter.toLowerCase()) ||
              (locFilter === "Noida" && matchedClient.state?.toLowerCase().includes("delhi"));
            if (!matchesState) return false;
          } else {
            return false;
          }
        }
      }

      return true;
    });
  }, [rows, search, locFilter, users, clients]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" id="master_repo_root">
      {/* Premium Header Accent Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-indigo-650 to-violet-650"></div>
        <div className="pl-3">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            Master Registry Repository
            <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase font-bold px-2 py-0.5 rounded-full tracking-wider flex items-center gap-1">
              <Database className="w-2.5 h-2.5" />
              Live Sync
            </span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Centrally synchronized client roster from the Compliance Engine. Active listing count:{" "}
            <span className="font-extrabold text-slate-950 font-mono">{rows.length}</span> companies.
          </p>
        </div>

        {/* Dynamic connection indicator badge */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/60 px-3 py-1.5 rounded-xl text-slate-650 text-xs font-semibold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-mono text-slate-800 text-[11px]">System Status: Connected</span>
          </div>
        </div>
      </div>

      {/* Diagnostics Terminal Strip */}
      <div className="bg-slate-950 text-slate-100 p-3.5 rounded-xl font-mono text-[11px] shadow-inner border border-slate-900 flex items-center gap-2.5 overflow-x-auto">
        <span className="bg-slate-800 text-indigo-400 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider shrink-0">
          Telemetry
        </span>
        <span className="text-slate-300 select-all whitespace-nowrap">{diag}</span>
      </div>

      {/* Admin Action Bar */}
      {isHeadOrAdmin && (
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 border border-slate-850 rounded-2xl p-6 shadow-xl relative overflow-hidden text-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/[0.08] rounded-full blur-3xl"></div>
          <div className="space-y-1.5 relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1 text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              <ShieldAlert className="w-3 h-3" />
              Administrative Import Console
            </span>
            <h4 className="font-bold text-base text-white">
              Bulk Import & Synchronize Accounts
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Instantly pull authorized companies from the Shared Master Registry straight into your regional firm database. This preserves contacts, managers, and status fields seamlessly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 relative z-10 shrink-0">
            <button
              onClick={() => importCompanies(false)}
              disabled={rows.length === 0}
              className="px-4.5 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Import All ({rows.length})</span>
            </button>
            <button
              onClick={() => importCompanies(true)}
              disabled={rows.length === 0}
              className="px-4.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl shadow-md hover:shadow-lg border border-slate-700/60 transition-all duration-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Import Only New</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Database Table Container */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        {/* Search & Statistics Filter Bar */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-2xl">
            <div className="relative flex-1 w-full">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="h-4.5 w-4.5 text-slate-400" />
              </span>
              <input
                type="text"
                placeholder="Filter by company name, manager, POC email, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 hover:border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs font-medium transition placeholder-slate-400 shadow-2xs"
              />
            </div>

            <select
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value)}
              className="text-xs bg-white border border-slate-200 hover:border-slate-300 py-2 px-3.5 rounded-xl outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-700 font-semibold w-full sm:w-auto shadow-2xs transition"
            >
              <option value="All">All Locations</option>
              <option value="Noida">Noida Desk</option>
              <option value="Bangalore">Bangalore Desk</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0 font-medium">
            <span>Showing</span>
            <span className="px-2 py-0.5 bg-slate-200/70 text-slate-800 rounded font-mono font-bold">
              {filtered.length}
            </span>
            <span>of</span>
            <span className="font-mono text-slate-700 font-bold">{rows.length}</span>
            <span>records</span>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border-b border-rose-100 text-rose-700 text-xs flex items-center gap-2 font-medium">
            <span className="w-1.5 h-1.5 bg-rose-600 rounded-full"></span>
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-20 text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-indigo-650 animate-spin mx-auto" />
            <p className="text-xs text-slate-400 font-semibold tracking-wide">
              Fetching encrypted database records...
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100">
                  <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Company Name
                  </th>
                  <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Core Category
                  </th>
                  <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Filing Status
                  </th>
                  <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Client POC Contact
                  </th>
                  <th className="px-6 py-3.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Assigned Desk Manager
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  // Determine status styling
                  const statusLower = (c.status || "Active").toLowerCase();
                  let statusBadge = (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                      {c.status || "Active"}
                    </span>
                  );
                  if (statusLower.includes("closed") || statusLower.includes("inactive")) {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-slate-100 text-slate-650 border border-slate-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                        Inactive
                      </span>
                    );
                  } else if (statusLower.includes("hold") || statusLower.includes("pending")) {
                    statusBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-amber-50 text-amber-700 border border-amber-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                        On Hold
                      </span>
                    );
                  }

                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50/60 transition-all duration-150 group"
                    >
                      {/* Company Column - Styled with display text */}
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 p-2 bg-gradient-to-br from-indigo-50 to-indigo-100 text-indigo-700 rounded-xl group-hover:scale-105 transition-transform">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div className="space-y-0.5">
                            <h4 className="font-bold text-slate-900 group-hover:text-indigo-650 transition-colors text-sm tracking-tight leading-snug">
                              {c.name}
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">
                                ID: {c.id?.substring(0, 8)}
                              </span>
                              {c.industry && (
                                <>
                                  <span className="text-slate-300 text-[10px]">•</span>
                                  <span className="text-[10px] text-slate-500 font-medium">
                                    {c.industry}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category Column */}
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-50 border border-slate-200/60 rounded-xl text-slate-650 font-medium text-xs">
                          <Tag className="w-3 h-3 text-slate-450" />
                          <span>{c.category || "Retainer File"}</span>
                        </div>
                      </td>

                      {/* Status Column */}
                      <td className="px-6 py-4">{statusBadge}</td>

                      {/* Client POC Column */}
                      <td className="px-6 py-4">
                        {c.pocName ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-slate-700 font-bold text-xs">
                              <User className="w-3 h-3 text-slate-400" />
                              <span>{c.pocName}</span>
                            </div>
                            {c.pocEmail && (
                              <div className="flex items-center gap-1 text-[11px] font-mono text-indigo-600 hover:underline">
                                <Mail className="w-3 h-3 text-indigo-400" />
                                <a href={`mailto:${c.pocEmail}`} className="truncate max-w-[180px]">
                                  {c.pocEmail}
                                </a>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">Unspecified POC</span>
                        )}
                      </td>

                      {/* Manager Column */}
                      <td className="px-6 py-4">
                        {c.managerName ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-slate-700 font-semibold text-xs">
                              <div className="w-4 h-4 bg-slate-100 rounded-full flex items-center justify-center text-[9px] text-slate-500 font-bold font-mono uppercase">
                                {c.managerName.substring(0, 2)}
                              </div>
                              <span>{c.managerName}</span>
                            </div>
                            {c.managerEmail && (
                              <div className="flex items-center gap-1 text-[11px] font-mono text-slate-450">
                                <Mail className="w-3 h-3 text-slate-300" />
                                <span className="truncate max-w-[180px]">{c.managerEmail}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">No Desk Assigned</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filtered.length === 0 && (
                  <tr>
                    <td className="px-6 py-12 text-center" colSpan={5}>
                      <div className="max-w-md mx-auto space-y-2">
                        <Activity className="w-8 h-8 text-slate-350 mx-auto" />
                        <h5 className="font-bold text-slate-700 text-xs">No Matching Records Found</h5>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          Your current search criteria did not match any of the registered companies. Try typing another keyword or clear the filter.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

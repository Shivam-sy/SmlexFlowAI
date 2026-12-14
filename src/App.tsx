/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { Role } from "./types";
import Dashboard from "./components/Dashboard";
import ClientMaster from "./components/ClientMaster";
import ComplianceCalendar from "./components/ComplianceCalendar";
import BillingTracker from "./components/BillingTracker";
import TeamUsers from "./components/TeamUsers";
import MasterRepository from "./components/MasterRepository";
import Login from "./components/Login";
import ProfileOnboarding from "./components/ProfileOnboarding";
import PendingConfirmation from "./components/PendingConfirmation";
import AccessControl from "./components/AccessControl";
import KanbanDashboard from "./components/KanbanDashboard";
import ReviewAndApprovalWindow from "./components/ReviewAndApprovalWindow";
import ManagerApprovalWindow from "./components/ManagerApprovalWindow";
import ActivityHistory from "./components/ActivityHistory";
import CompletedTasks from "./components/CompletedTasks";
import DeletedTasks from "./components/DeletedTasks";
import RetainerClients from "./components/RetainerClients";
import UserLevelView from "./components/UserLevelView";

import {
  Building,
  Users,
  Briefcase,
  FileCheck,
  CalendarDays,
  Receipt,
  Grid,
  UserCheck,
  RotateCcw,
  CloudLightning,
  LogOut,
  Sparkles,
  MapPin,
  Menu,
  X,
  ShieldCheck,
  Trello,
  History,
  Trash2,
  User
} from "lucide-react";

function MainAppShell() {
  const {
    activeView,
    setActiveView,
    currentUser,
    firebaseUser,
    signOutUser,
    users,
    isCloudConnected,
    isLoading
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Determine if current user is Admin or Head
  const isAdminOrHead = React.useMemo(() => {
    if (!currentUser) return false;
    const roleLower = currentUser.role?.toLowerCase() || "";
    const emailLower = currentUser.email?.toLowerCase() || "";
    return (
      roleLower === "admin" ||
      roleLower === "head" ||
      emailLower === "avinashcstool@gmail.com" ||
      emailLower === "avinashrao333@gmail.com" ||
      emailLower === "casambhavmehrotra@gmail.com"
    );
  }, [currentUser]);

  // Restrict access and auto-redirect non-admin/head users away from restricted views
  React.useEffect(() => {
    if (currentUser && !isAdminOrHead) {
      if (activeView === "Dashboard" || activeView === "Billing" || activeView === "AccessControl") {
        setActiveView("Kanban");
      }
    }
  }, [currentUser, isAdminOrHead, activeView, setActiveView]);

  // Require a REAL Firebase login before showing the app.
  if (!firebaseUser) {
    return (
      <Login onSuccess={() => {}} />
    );
  }

  // Authenticated but the profile is still loading or doesn't exist yet.
  if (!currentUser) {
    const activeEmail = firebaseUser.email;
    const hasProfile = users.some((u) => u.email.toLowerCase() === activeEmail?.toLowerCase());

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-semibold">
          Loading workspace…
        </div>
      );
    }

    if (!hasProfile) {
      return <ProfileOnboarding />;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 font-semibold">
        Loading workspace profile…
      </div>
    );
  }

  // Check if profile is confirmed/approved
  const isConfirmed = 
    currentUser.isConfirmed === true || 
    currentUser.status === "Active" || 
    currentUser.email.toLowerCase() === "avinashrao333@gmail.com" || 
    currentUser.email.toLowerCase() === "casambhavmehrotra@gmail.com" ||
    currentUser.email.toLowerCase() === "avinashcstool@gmail.com";

  if (!isConfirmed) {
    return <PendingConfirmation />;
  }

  // Active view router helper
  const renderViewContent = () => {
    switch (activeView) {
      case "Dashboard":
        return isAdminOrHead ? <Dashboard /> : <KanbanDashboard />;
      case "Kanban":
        return <KanbanDashboard />;
      case "RetainerClients":
        return <RetainerClients />;
      case "ReviewApproval":
        return <ReviewAndApprovalWindow />;
      case "ManagerApproval":
        return <ManagerApprovalWindow />;
      case "UserLevelView":
        return <UserLevelView />;
      case "Clients":
        return <ClientMaster />;
      case "Calendar":
        return <ComplianceCalendar />;
      case "Billing":
        return isAdminOrHead ? <BillingTracker /> : <KanbanDashboard />;
      case "Team":
        return <TeamUsers />;
      case "AccessControl":
        return isAdminOrHead ? <AccessControl /> : <KanbanDashboard />;
      case "MasterRepo":
        return <MasterRepository />;
      case "ActivityHistory":
        return <ActivityHistory />;
      case "CompletedTasks":
        return <CompletedTasks />;
      case "DeletedTasks":
        return <DeletedTasks />;
      default:
        return isAdminOrHead ? <Dashboard /> : <KanbanDashboard />;
    }
  };

  const menuItems = [
    { key: "Dashboard" as const, label: "Business Analytics", icon: Grid },
    { key: "Kanban" as const, label: "Tasks Dashboard", icon: Trello },
    { key: "RetainerClients" as const, label: "Retainer Clients", icon: Briefcase },
    { key: "ReviewApproval" as const, label: "Review & Approval", icon: UserCheck },
    { key: "ManagerApproval" as const, label: "Manager Window", icon: Briefcase },
    { key: "UserLevelView" as const, label: "User Level View", icon: User },
    { key: "Clients" as const, label: "Client Database (KYC)", icon: Users },
    { key: "Calendar" as const, label: "Automated Calendar", icon: CalendarDays },
    { key: "Billing" as const, label: "Revenue & Billing", icon: Receipt },
    { key: "Team" as const, label: "Regional Desks (Noida/BLR)", icon: Users },
    { key: "AccessControl" as const, label: "Access & Control", icon: ShieldCheck },
    { key: "MasterRepo" as const, label: "Master Repository", icon: Building },
    { key: "ActivityHistory" as const, label: "Activity History", icon: History },
    { key: "CompletedTasks" as const, label: "Completed Tasks", icon: FileCheck },
    { key: "DeletedTasks" as const, label: "Deleted Tasks", icon: Trash2 }
  ].filter((item) => {
    if (item.key === "Dashboard" || item.key === "Billing" || item.key === "AccessControl") {
      return isAdminOrHead;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans" id="cos_main_app_shell">
      
      {/* Top Professional Header Bar - Enhanced with beautiful royal-indigo to slate gradient */}
      <header className="bg-gradient-to-r from-slate-950 via-slate-900 to-[#1e1b4b] text-white h-16 flex items-center justify-between px-6 z-30 shadow-md border-b border-indigo-950/40 sticky top-0 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-1.5 bg-slate-800 rounded-lg hover:bg-slate-700 hover:text-white transition"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div className="p-2 bg-gradient-to-tr from-violet-600 to-indigo-500 text-white rounded-xl font-bold flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight block text-white flex items-center gap-1">
              Startup Movers <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-semibold px-1.5 py-0.5 rounded border border-indigo-500/30">PRO</span>
            </span>
            <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Compliance Operating System</span>
          </div>
        </div>

        {/* Sync & Seeding widgets with vibrant green/amber accents */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 bg-slate-850/80 px-3 py-1.5 rounded-xl border border-slate-700/60 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>{isCloudConnected ? "Firestore Interlocked" : "Disconnected Mode"}</span>
          </div>

          {/* Quick Logout */}
          <button
            onClick={() => signOutUser()}
            className="p-2 py-1.5 bg-rose-950/40 border border-rose-900/60 hover:bg-rose-900 hover:text-white transition text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-1.5"
            title="Exit Session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Sidebar Frame - Enhanced with beautiful profile card and dynamic active colors */}
        <aside
          className={`bg-white border-r border-slate-100 w-64 transform py-6 shrink-0 transition-transform duration-300 z-20 absolute md:relative h-full flex flex-col justify-between ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <div className="space-y-6 px-4">
            {/* Active User Persona badge - Enhanced with beautiful indigo border & soft color background */}
            <div className="p-4 bg-gradient-to-b from-indigo-50/50 to-violet-50/25 border border-indigo-100/80 rounded-2xl space-y-2.5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/5 rounded-full blur-xl"></div>
              <div className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <span className="text-[9px] text-indigo-650 font-bold uppercase tracking-wider">ACTIVE EXECUTIVE PROTOCOLS</span>
              </div>
              <div className="flex items-center gap-2.5">
                <img
                  src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser.fullName)}`}
                  alt="executive avatar"
                  className="w-10 h-10 rounded-full border border-indigo-200 shadow-sm"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm leading-snug">{currentUser.fullName}</h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{currentUser.role} Desk</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-indigo-700 font-bold uppercase pt-1 border-t border-indigo-100/50">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span>Station: {currentUser.location} HQ</span>
              </div>
            </div>

            {/* Sidebar menu items - Enhanced with glowing indigo focus gradients */}
            <nav className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveView(item.key);
                      setSidebarOpen(false); // Close responsive drawer on choice
                    }}
                    className={`w-full text-left px-3.5 py-3 rounded-xl font-semibold text-xs tracking-wide flex items-center justify-between transition ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/10 font-bold"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse"></span>}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="px-5 text-[10px] text-slate-400 space-y-1 select-none font-mono">
            <p className="font-semibold text-slate-500">Startup Movers Private Limited</p>
            <p>Version 2.4.0 • Enterprise Cloud</p>
          </div>
        </aside>

        {/* Main interactive content frame */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 focus:outline-none">
          {/* Module specific view goes here */}
          {renderViewContent()}
        </main>

      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppShell />
    </AppProvider>
  );
}

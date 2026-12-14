/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "../context/AppContext";
import { Building, ShieldCheck, Clock, LogOut } from "lucide-react";

export default function PendingConfirmation() {
  const { currentUser, signOutUser } = useApp();

  const getFirstName = (name: string) => {
    if (!name) return "User";
    const first = name.trim().split(" ")[0];
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  };

  const firstName = currentUser ? getFirstName(currentUser.fullName) : "User";

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 antialiased p-4 font-sans" id="cos_pending_confirmation">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl p-8 space-y-6 text-center">
        
        {/* Verification Icon */}
        <div className="relative inline-flex mx-auto">
          <div className="p-4 bg-amber-50 text-amber-600 rounded-2xl shadow-sm border border-amber-100">
            <Clock className="w-8 h-8 animate-pulse" />
          </div>
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
          </span>
        </div>

        {/* Messaging */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-950">
            Account Pending Approval
          </h2>
          <p className="text-sm text-slate-650 font-medium leading-relaxed bg-amber-50/50 border border-amber-50 p-4 rounded-2xl text-amber-850">
            Welcome {firstName} to Lexflow app, your profile is currently pending for confirmation with Admin, please wait & try again once it is confirmed to access the app :)
          </p>
        </div>

        <div className="pt-4 border-t border-slate-150 flex flex-col gap-2 items-center">
          <p className="text-[11px] text-slate-400 font-medium">
            Logged in as: <strong className="text-slate-600">{currentUser?.email}</strong>
          </p>
          <button
            onClick={signOutUser}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition border border-rose-100/50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out and Switch Account</span>
          </button>
        </div>

      </div>
    </div>
  );
}

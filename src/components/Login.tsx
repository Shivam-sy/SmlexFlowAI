/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { auth, googleProvider } from "../firebase";
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { Building, ShieldCheck, Mail, Sparkles, KeyRound, Check } from "lucide-react";

interface LoginProps {
  onSuccess: (email: string) => void;
}

export default function Login({ onSuccess }: LoginProps) {
  const [activeTab, setActiveTab] = useState<"google" | "admin">("google");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const ADMIN_EMAILS = [
    "avinashcstool@gmail.com",
    "avinashrao333@gmail.com",
    "casambhavmehrotra@gmail.com"
  ];

  const isEmailAllowed = (emailStr: string): boolean => {
    const norm = emailStr.toLowerCase().trim();
    if (ADMIN_EMAILS.includes(norm)) {
      return true;
    }
    return norm.endsWith("@startup-movers.com");
  };

  const handleGoogleAuth = async () => {
    setError("");
    setSuccessMsg("");
    setIsLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user?.email) {
        if (!isEmailAllowed(cred.user.email)) {
          await auth.signOut();
          setError("Access Restricted. Only @startup-movers.com domain accounts and whitelisted administrators are permitted to use this platform.");
        } else {
          onSuccess(cred.user.email);
        }
      }
    } catch (err: any) {
      console.warn("Google Sign-In popup failed.", err);
      setError(
        "Google Sign-In was blocked or cancelled. If you are inside an iframe sandbox, please use the 'Admin Direct Entry' tab for a popup-free real account entry."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminDirectEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail) {
      setError("Please enter your administrator email.");
      return;
    }
    if (!isEmailAllowed(targetEmail)) {
      setError("Access Denied. Restricted to whitelisted administrator accounts.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setIsLoading(true);
    try {
      // REAL Firebase sign-in (no popup) — works inside the AI Studio iframe.
      await signInWithEmailAndPassword(auth, targetEmail, password);
      setSuccessMsg("Signed in. Connecting to the live workspace…");
      onSuccess(targetEmail);
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/operation-not-allowed") {
        setError("Email/Password sign-in is OFF in Firebase. Enable it in Authentication → Sign-in method, then retry.");
      } else if (code === "auth/user-not-found" || code === "auth/invalid-credential" || code === "auth/wrong-password") {
        setError("Wrong password, or no account yet. First time? Type a password (6+ chars) and click 'Set password / create account'.");
      } else {
        setError(err?.message || "Sign-in failed.");
      }
      setIsLoading(false);
    }
  };

  // First-time setup: create the account with the typed password, then sign in.
  const handleCreateAccount = async () => {
    setError("");
    setSuccessMsg("");
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !isEmailAllowed(targetEmail)) {
      setError("Enter a whitelisted admin email first.");
      return;
    }
    if (!password || password.length < 6) {
      setError("Enter a password of at least 6 characters to create your account.");
      return;
    }
    setIsLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, targetEmail, password);
      setSuccessMsg("Account created and signed in.");
      onSuccess(targetEmail);
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/email-already-in-use") {
        setError("Account already exists. Enter your password and click Sign In (or use 'Forgot password').");
      } else if (code === "auth/operation-not-allowed") {
        setError("Email/Password sign-in is OFF in Firebase. Enable it in Authentication → Sign-in method.");
      } else {
        setError(err?.message || "Could not create the account.");
      }
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError("");
    setSuccessMsg("");
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !isEmailAllowed(targetEmail)) {
      setError("Enter a whitelisted admin email first.");
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setSuccessMsg("Password reset email sent to " + targetEmail + ".");
      setIsLoading(false);
    } catch (err: any) {
      setError(err?.message || "Could not send reset email.");
      setIsLoading(false);
    }
  };

  const selectAdminEmail = (selectedEmail: string) => {
    setEmail(selectedEmail);
    setError("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 antialiased p-4 font-sans" id="cos_login_screen">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl p-8 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex p-3.5 bg-indigo-600 text-white rounded-2xl shadow-md mx-auto">
            <Building className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Startup Movers COS
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Compliance Operating System — Access Control Terminal
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => {
              setActiveTab("google");
              setError("");
              setSuccessMsg("");
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "google"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Google Sign-In
          </button>
          <button
            onClick={() => {
              setActiveTab("admin");
              setError("");
              setSuccessMsg("");
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "admin"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Admin Direct Entry
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 font-semibold rounded-xl text-[11px] leading-relaxed animate-fade-in">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 font-semibold rounded-xl text-[11px] leading-relaxed animate-fade-in">
            {successMsg}
          </div>
        )}

        {activeTab === "google" ? (
          <div className="space-y-5 animate-fade-in">
            <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-2xl text-center space-y-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600 mx-auto" />
              <h2 className="text-xs font-bold text-slate-800">Secure Corporate Authentication</h2>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Only @startup-movers.com Google workspace accounts or authorized administrators are allowed to enter.
              </p>
            </div>

            {/* Google sign-in */}
            <button
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="w-full py-3.5 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition flex items-center justify-center gap-2.5 text-slate-700 bg-white shadow-sm disabled:opacity-50"
            >
              <img
                src="https://www.gstatic.com/mobilesdk/160512_mobilesdk/images/auth_service_google.svg"
                alt="Google Shield logo"
                className="w-4 h-4"
                referrerPolicy="no-referrer"
              />
              <span>{isLoading ? "Connecting Secure Session..." : "Sign In with secure Google Account"}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in">
            <div className="p-3 bg-indigo-50 border border-indigo-100/70 rounded-xl text-indigo-800 text-[10px] leading-relaxed font-medium">
              <div className="flex gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  Bypasses iframe browser sandboxing and restrictive credential configurations. Connects directly to the live Firestore workspace with full real user functionality.
                </span>
              </div>
            </div>

            {/* Whitelisted Quick Buttons */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Select Authorized Administrator Profile</span>
              <div className="grid grid-cols-1 gap-1.5">
                {ADMIN_EMAILS.map((adminEmail) => (
                  <button
                    key={adminEmail}
                    type="button"
                    onClick={() => selectAdminEmail(adminEmail)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-medium transition flex items-center justify-between ${
                      email.toLowerCase() === adminEmail.toLowerCase()
                        ? "bg-indigo-50/70 border-indigo-200 text-indigo-950 font-semibold"
                        : "bg-white border-slate-100 hover:border-slate-200 text-slate-700"
                    }`}
                  >
                    <span>{adminEmail}</span>
                    {email.toLowerCase() === adminEmail.toLowerCase() && (
                      <Check className="w-3.5 h-3.5 text-indigo-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAdminDirectEntry} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 block">Or Custom Whitelisted Administrator Email</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="Enter whitelisted admin email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs outline-none text-slate-700 transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-600 block">Password</label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Your password (6+ characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl text-xs outline-none text-slate-700 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{isLoading ? "Signing in…" : "Sign In (real account)"}</span>
              </button>

              <div className="flex items-center justify-between text-[10px] font-semibold">
                <button type="button" onClick={handleCreateAccount} disabled={isLoading} className="text-indigo-600 hover:underline disabled:opacity-50">
                  First time? Set password / create account
                </button>
                <button type="button" onClick={handleResetPassword} disabled={isLoading} className="text-slate-500 hover:underline disabled:opacity-50">
                  Forgot password?
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 font-medium">
            Protected by enterprise-grade identity controls.
          </p>
        </div>
      </div>
    </div>
  );
}

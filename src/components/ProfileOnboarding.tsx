/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { Location, Role, Department, User } from "../types";
import { Building, Camera, Calendar, UserCheck, MapPin, ArrowRight, LogOut } from "lucide-react";

export default function ProfileOnboarding() {
  const { firebaseUser, saveUser, signOutUser } = useApp();
  const [fullName, setFullName] = useState(
    firebaseUser?.displayName || 
    (firebaseUser?.email ? firebaseUser.email.split("@")[0].toUpperCase() : "")
  );
  const [photoUrl, setPhotoUrl] = useState("");
  const [dob, setDob] = useState("");
  const [selectedRole, setSelectedRole] = useState<Role>(Role.Executive);
  const [selectedLocation, setSelectedLocation] = useState<Location>(Location.Noida);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) {
        setError("Image size too large. Please select an image under 800KB.");
        return;
      }
      setError("");
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent, isSkipped = false) => {
    if (e) e.preventDefault();
    if (!firebaseUser?.email) return;

    setIsSubmitting(true);
    setError("");

    try {
      const emailLower = firebaseUser.email.toLowerCase();
      // Whitelist check
      const isWhitelisted = 
        emailLower === "avinashrao333@gmail.com" || 
        emailLower === "casambhavmehrotra@gmail.com" ||
        emailLower === "avinashcstool@gmail.com";

      const newUser: User = {
        id: firebaseUser.uid,
        fullName: isSkipped ? (firebaseUser.displayName || firebaseUser.email.split("@")[0].toUpperCase()) : fullName,
        email: firebaseUser.email,
        mobile: "",
        location: isSkipped ? Location.Noida : selectedLocation,
        role: isWhitelisted ? Role.Head : (isSkipped ? Role.Executive : selectedRole),
        status: isWhitelisted ? "Active" : "Inactive",
        dateOfJoining: new Date().toISOString().split("T")[0],
        department: Department.Secretarial,
        skillTags: [],
        capacityScore: 100,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        photoUrl: isSkipped ? "" : photoUrl,
        dob: isSkipped ? "" : dob,
        isConfirmed: isWhitelisted ? true : false
      };

      await saveUser(newUser);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Failed to save profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 antialiased p-4 font-sans" id="cos_profile_onboarding">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl p-8 space-y-6">
        
        {/* Onboarding Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-indigo-550 bg-indigo-600 text-white rounded-2xl shadow-md mx-auto">
            <Building className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Complete Your Profile
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Optional setup to customize your Startup Movers identity
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 font-bold rounded-xl text-[11px] leading-relaxed">
            {error}
          </div>
        )}

        <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4 text-xs text-slate-700">
          
          {/* Photo upload / URL Option */}
          <div className="space-y-2">
            <label className="font-semibold text-slate-650 flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-slate-400" />
              Profile Photo (Optional)
            </label>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {photoUrl ? (
                  <img src={photoUrl} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-slate-400 text-xs">No Photo</span>
                )}
              </div>
              <div className="space-y-2 flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                />
                <input
                  type="text"
                  placeholder="Or enter Image URL"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  className="w-full text-[11px] p-2 border rounded-lg outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>
            </div>
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-650 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              Full Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. AMIT SHARMA"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full text-xs p-2.5 border rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
            />
          </div>

          {/* DOB */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-650 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Date of Birth (Optional)
            </label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full text-xs p-2.5 border rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
            />
          </div>

          {/* Designation */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-650 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              Designation / Role (Optional)
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as Role)}
              className="w-full text-xs p-2.5 border rounded-xl outline-none focus:border-indigo-500 bg-slate-50"
            >
              <option value={Role.Executive}>Executive</option>
              <option value={Role.SeniorExecutive}>Senior Executive</option>
              <option value={Role.TL}>Team Lead (TL)</option>
              <option value={Role.Manager}>Manager</option>
              <option value={Role.Head}>Head / Admin</option>
            </select>
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-650 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              Corporate Location (Optional)
            </label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value as Location)}
              className="w-full text-xs p-2.5 border rounded-xl outline-none focus:border-indigo-500 bg-slate-50"
            >
              <option value={Location.Noida}>Noida HQ</option>
              <option value={Location.Bangalore}>Bengaluru Desk</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={(e) => handleSubmit(e, true)}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 transition rounded-xl font-bold text-slate-750 border border-slate-200"
            >
              Skip & Continue
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-indigo-650 bg-indigo-600 hover:bg-indigo-700 transition text-white rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/10"
            >
              <span>{isSubmitting ? "Saving..." : "Save Profile"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        <div className="pt-2 border-t border-slate-100 flex justify-center">
          <button
            onClick={signOutUser}
            className="text-xs text-slate-400 hover:text-slate-600 font-bold flex items-center gap-1.5 py-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out from {firebaseUser?.email}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

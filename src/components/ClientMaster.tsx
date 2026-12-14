/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import {
  Client,
  ClientStatus,
  EntityType,
  PrimaryCategory,
  Director,
  Shareholder,
  User,
  Role,
  Department
} from "../types";
import {
  Search,
  Plus,
  Building,
  User as UserIcon,
  Phone,
  Mail,
  Shield,
  FileSpreadsheet,
  Trash2,
  X,
  CreditCard,
  ExternalLink,
  Edit3,
  Globe,
  Database,
  Calendar,
  Layers,
  Award,
  MapPin
} from "lucide-react";

export default function ClientMaster() {
  const {
    clients,
    directors,
    shareholders,
    users,
    currentUser,
    saveClient,
    deleteClient,
    saveDirector,
    deleteDirector,
    saveShareholder,
    deleteShareholder
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [locFilter, setLocFilter] = useState("All");
  const [activeTab, setActiveTab] = useState<"Listing" | "Creation">("Listing");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [detailTab, setDetailTab] = useState<"Overview" | "Directors" | "CapTable">("Overview");

  // State for forms
  const [editMode, setEditMode] = useState(false);
  const [clientForm, setClientForm] = useState<Partial<Client>>({
    id: "",
    companyName: "",
    cinLlpin: "",
    pan: "",
    gstin: "",
    entityType: EntityType.PvtLtd,
    incorporationDate: "",
    registeredOffice: "",
    state: "Delhi",
    industry: "",
    website: "",
    primaryCategory: PrimaryCategory.Retainer,
    secondaryCategory: ["Private Company"],
    startupRecognitionStatus: "Yes",
    authorisedCapital: 100000,
    paidUpCapital: 100000,
    assignedManagerId: "user_head_1",
    clientPocId: "user_se_1",
    secretarialPocId: "",
    clientSpocName: "",
    clientSpocEmail: "",
    clientSpocMobile: "",
    clientStatus: ClientStatus.Active,
    googleDriveLink: "",
    remarks: "",
    category: "",
    accountingStatus: "",
    accountingPocName: "",
    accountingPocEmail: "",
    accountingManagerName: "",
    accountingManagerEmail: ""
  });

  const [dirForm, setDirForm] = useState<Partial<Director>>({
    directorName: "",
    designation: "Director",
    pan: "",
    email: "",
    mobile: "",
    dscExpiryDate: "",
    status: "Active"
  });

  const [shForm, setShForm] = useState<Partial<Shareholder>>({
    shareholderName: "",
    shareholderType: "Founder",
    sharesHeld: 0,
    equityPercentage: 0,
    classOfShares: "Equity"
  });

  // --- Filtering ---
  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      client.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.cinLlpin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.pan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.clientSpocName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || client.clientStatus === statusFilter;

    const matchesLocation =
      locFilter === "All" ||
      client.state?.toLowerCase().includes(locFilter.toLowerCase()) ||
      (locFilter === "Noida" && client.state?.toLowerCase().includes("delhi")) ||
      users.find((u) => u.id === client.assignedManagerId)?.location === locFilter;

    return matchesSearch && matchesStatus && matchesLocation;
  });

  // Check permission for modifications (Any authenticated user can edit or add a client in the registry)
  const canModify = !!currentUser;

  const handleCreateOrUpdateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.companyName) return;

    const finalId = clientForm.id || `client_${Date.now()}`;
    const clientPayload: Client = {
      ...(clientForm as Client),
      secretarialPocId: clientForm.secretarialPocId || "",
      id: finalId,
      createdAt: clientForm.createdAt || new Date().toISOString(),
      createdBy: clientForm.createdBy || currentUser?.id || "unknown",
      updatedBy: currentUser?.id || "unknown"
    };

    await saveClient(clientPayload);
    if (selectedClient?.id === finalId) {
      setSelectedClient(clientPayload);
    }
    setActiveTab("Listing");
    setEditMode(false);
    // Reset form
    setClientForm({
      companyName: "",
      cinLlpin: "",
      pan: "",
      gstin: "",
      entityType: EntityType.PvtLtd,
      incorporationDate: "",
      registeredOffice: "",
      state: "Delhi",
      industry: "",
      website: "",
      primaryCategory: PrimaryCategory.Retainer,
      secondaryCategory: ["Private Company"],
      startupRecognitionStatus: "Yes",
      authorisedCapital: 100000,
      paidUpCapital: 100000,
      assignedManagerId: "user_head_1",
      clientPocId: "user_se_1",
    secretarialPocId: "",
      clientSpocName: "",
      clientSpocEmail: "",
      clientSpocMobile: "",
      clientStatus: ClientStatus.Active,
      googleDriveLink: "",
      remarks: "",
      category: "",
      accountingStatus: "",
      accountingPocName: "",
      accountingPocEmail: "",
      accountingManagerName: "",
      accountingManagerEmail: ""
    });
  };

  const handleAddDirector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !dirForm.directorName) return;

    const newDir: Director = {
      ...(dirForm as Director),
      id: `dir_${Date.now()}`,
      clientId: selectedClient.id,
      createdAt: new Date().toISOString()
    };

    await saveDirector(newDir);
    setDirForm({
      directorName: "",
      designation: "Director",
      pan: "",
      email: "",
      mobile: "",
      dscExpiryDate: "",
      status: "Active"
    });
  };

  const handleAddShareholder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !shForm.shareholderName) return;

    const newSh: Shareholder = {
      ...(shForm as Shareholder),
      id: `sh_${Date.now()}`,
      clientId: selectedClient.id,
      createdAt: new Date().toISOString()
    };

    await saveShareholder(newSh);
    setShForm({
      shareholderName: "",
      shareholderType: "Founder",
      sharesHeld: 0,
      equityPercentage: 0,
      classOfShares: "Equity"
    });
  };

  const triggerEditClient = (client: Client) => {
    setClientForm(client);
    setEditMode(true);
    setActiveTab("Creation");
  };

  const currentClientDirectors = selectedClient
    ? directors.filter((d) => d.clientId === selectedClient.id)
    : [];

  const currentClientShareholders = selectedClient
    ? shareholders.filter((s) => s.clientId === selectedClient.id)
    : [];

  // Secretarial POC dropdown: active Secretarial-department members.
  // Keep the currently saved POC selectable even if they no longer match,
  // so editing a client never silently clears the assignment.
  const secretarialPocOptions = users.filter(
    (u) => u.department === Department.Secretarial && u.status === "Active"
  );
  const currentPocUser = clientForm.secretarialPocId
    ? users.find((u) => u.id === clientForm.secretarialPocId)
    : undefined;
  if (currentPocUser && !secretarialPocOptions.some((u) => u.id === currentPocUser.id)) {
    secretarialPocOptions.push(currentPocUser);
  }

  return (
    <div className="space-y-6" id="cos_client_master_root">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Client Registry Master
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Establish legal entities, register digital certificates (DSC), and design cap tables.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200">
            <button
              onClick={() => {
                setActiveTab("Listing");
                setSelectedClient(null);
                setEditMode(false);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "Listing"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Entity Catalog
            </button>
            {canModify && (
              <button
                onClick={() => {
                  setActiveTab("Creation");
                  setEditMode(false);
                  setClientForm({
                    companyName: "",
                    cinLlpin: "",
                    pan: "",
                    gstin: "",
                    entityType: EntityType.PvtLtd,
                    incorporationDate: new Date().toISOString().substring(0, 10),
                    registeredOffice: "",
                    state: "Delhi",
                    industry: "",
                    website: "",
                    primaryCategory: PrimaryCategory.Retainer,
                    secondaryCategory: ["Private Company"],
                    startupRecognitionStatus: "Yes",
                    authorisedCapital: 100000,
                    paidUpCapital: 100000,
                    assignedManagerId: "user_head_1",
                    clientPocId: "user_se_1",
                    secretarialPocId: "",
                    clientSpocName: "",
                    clientSpocEmail: "",
                    clientSpocMobile: "",
                    clientStatus: ClientStatus.Active,
                    remarks: "",
                    category: "",
                    accountingStatus: "",
                    accountingPocName: "",
                    accountingPocEmail: "",
                    accountingManagerName: "",
                    accountingManagerEmail: ""
                  });
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition flex items-center gap-1.5 ${
                  activeTab === "Creation"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                {editMode ? "Modify Entity" : "Incorporate Client"}
              </button>
            )}
          </div>
        </div>
      </div>

      {activeTab === "Listing" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Catalog View */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden space-y-4 p-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Query by trade name, CIN, PAN, SPOC contact..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 outline-none rounded-xl py-2 pl-10 pr-4 focus:bg-white focus:border-indigo-500 transition"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 py-2.5 px-4 rounded-xl outline-none focus:bg-white text-slate-700 font-semibold"
              >
                <option value="All">All Statuses</option>
                <option value={ClientStatus.Active}>Active</option>
                <option value={ClientStatus.Dormant}>Dormant</option>
                <option value={ClientStatus.Closed}>Closed</option>
                <option value={ClientStatus.OnHold}>On Hold</option>
              </select>

              <select
                value={locFilter}
                onChange={(e) => setLocFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 py-2.5 px-4 rounded-xl outline-none focus:bg-white text-slate-700 font-semibold"
              >
                <option value="All">All Locations</option>
                <option value="Noida">Noida Desk</option>
                <option value="Bangalore">Bangalore Desk</option>
              </select>

              <button
                onClick={() => {
                  setActiveTab("Creation");
                  setEditMode(false);
                  setClientForm({
                    companyName: "",
                    cinLlpin: "",
                    pan: "",
                    gstin: "",
                    entityType: EntityType.PvtLtd,
                    incorporationDate: new Date().toISOString().substring(0, 10),
                    registeredOffice: "",
                    state: "Delhi",
                    industry: "",
                    website: "",
                    primaryCategory: PrimaryCategory.Retainer,
                    secondaryCategory: ["Private Company"],
                    startupRecognitionStatus: "Yes",
                    authorisedCapital: 100000,
                    paidUpCapital: 100000,
                    assignedManagerId: "user_head_1",
                    clientPocId: "user_se_1",
                    secretarialPocId: "",
                    clientSpocName: "",
                    clientSpocEmail: "",
                    clientSpocMobile: "",
                    clientStatus: ClientStatus.Active,
                    remarks: "",
                    category: "",
                    accountingStatus: "",
                    accountingPocName: "",
                    accountingPocEmail: "",
                    accountingManagerName: "",
                    accountingManagerEmail: ""
                  });
                }}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs hover:shadow-md transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Client</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-[11px] font-semibold tracking-wider uppercase">
                    <th className="pb-3 pl-2 w-12 text-center text-slate-500">S.No.</th>
                    <th className="pb-3 pl-3">Company Name</th>
                    <th className="pb-3">Incorp Details</th>
                    <th className="pb-3">Account Lead</th>
                    <th className="pb-3">Tax profile</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                  {filteredClients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No corporate clients match your selected search queries.
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client, index) => {
                      const manager = users.find(u => u.id === client.assignedManagerId);
                      const statusColors: Record<string, string> = {
                        [ClientStatus.Active]: "bg-emerald-50 text-emerald-700 border-emerald-100",
                        [ClientStatus.Dormant]: "bg-slate-50 text-slate-600 border-slate-100",
                        [ClientStatus.Closed]: "bg-rose-50 text-rose-700 border-rose-100",
                        [ClientStatus.OnHold]: "bg-amber-50 text-amber-700 border-amber-100"
                      };

                      return (
                        <tr
                          key={client.id}
                          className={`hover:bg-slate-50/50 cursor-pointer transition ${
                            selectedClient?.id === client.id ? "bg-slate-50/70" : ""
                          }`}
                          onClick={() => {
                            setSelectedClient(client);
                            setDetailTab("Overview");
                          }}
                        >
                          <td className="py-4 pl-2 text-center text-slate-400 font-mono text-[10px] w-12 border-r border-slate-100/50">
                            {index + 1}
                          </td>
                          <td className="py-4 pl-3">
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 bg-slate-100 text-slate-600 rounded-lg">
                                <Building className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="font-semibold text-slate-900 text-sm">{client.companyName}</h4>
                                <span className="text-[10px] text-slate-400 font-mono tracking-wide">
                                  {client.cinLlpin}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4">
                            <span className="font-medium text-slate-800">{client.entityType}</span>
                            <span className="block text-[10px] text-slate-400">
                              Est. {new Date(client.incorporationDate).toLocaleDateString("en-IN", { year: "numeric", month: "long" })}
                            </span>
                          </td>
                          <td className="py-4">
                            <span className="font-semibold text-slate-900">{client.clientSpocName}</span>
                            <span className="block text-[11px] text-slate-400">
                              Mgr: {manager?.fullName || "Unassigned"}
                            </span>
                            <span className="block text-[11px] text-slate-400">
                              Sec. POC: {users.find((u) => u.id === client.secretarialPocId)?.fullName || "Not assigned"}
                            </span>
                          </td>
                          <td className="py-4">
                            <span className="font-mono text-[10px] px-1.5 py-0.5 bg-slate-50 border rounded text-slate-500 mr-2 uppercase">
                              PAN {client.pan}
                            </span>
                            <span className={`px-2 py-0.5 border rounded-full text-[10px] font-semibold tracking-wide ${statusColors[client.clientStatus]}`}>
                              {client.clientStatus}
                            </span>
                          </td>
                          <td className="py-4 text-right pr-2" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-2">
                              {canModify && (
                                <button
                                  onClick={() => triggerEditClient(client)}
                                  className="p-1 text-slate-400 hover:text-slate-800 rounded hover:bg-slate-100 transition"
                                  title="Edit Client"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              )}
                              {canModify && (
                                <button
                                  onClick={async () => {
                                    if (confirm("Are you sure you want to delete this client? This represents catastrophic data loss.")) {
                                      try {
                                        await deleteClient(client.id);
                                        if (selectedClient?.id === client.id) {
                                          setSelectedClient(null);
                                        }
                                        alert("Client deleted successfully!");
                                      } catch (err: any) {
                                        console.error(err);
                                        alert(`Failed to delete client: ${err?.message || err}`);
                                      }
                                    }
                                  }}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition"
                                  title="Delete Client"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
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

          {/* Details / Action Drawer View */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden p-6 space-y-4">
            {selectedClient ? (
              <div className="space-y-6">
                {/* Entity Badge Header */}
                <div className="space-y-3 pb-4 border-b border-disc">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-wider font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                        ID: {selectedClient.id}
                      </span>
                      {canModify && (
                        <button
                          onClick={() => triggerEditClient(selectedClient)}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold tracking-wide transition flex items-center gap-1 shadow-xs cursor-pointer"
                          title="Edit Client Profile"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit Client</span>
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => setSelectedClient(null)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-4.5 h-4.5" />
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    {selectedClient.companyName}
                  </h3>
                  <div className="flex gap-2">
                    <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                      {selectedClient.primaryCategory}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-teal-50 text-teal-700 rounded border border-teal-100">
                      Startup Tag: {selectedClient.startupRecognitionStatus}
                    </span>
                  </div>
                </div>

                {/* Tab select inside details */}
                <div className="flex border-b border-slate-100 text-xs text-slate-500 font-semibold">
                  <button
                    onClick={() => setDetailTab("Overview")}
                    className={`pb-2 pr-4 border-b-2 transition ${
                      detailTab === "Overview" ? "border-slate-850 text-slate-900 font-bold" : "border-transparent"
                    }`}
                  >
                    Details
                  </button>
                  <button
                    onClick={() => setDetailTab("Directors")}
                    className={`pb-2 px-4 border-b-2 transition ${
                      detailTab === "Directors" ? "border-slate-850 text-slate-900 font-bold" : "border-transparent"
                    }`}
                  >
                    Directors & DSC ({currentClientDirectors.length})
                  </button>
                  <button
                    onClick={() => setDetailTab("CapTable")}
                    className={`pb-2 px-4 border-b-2 transition ${
                      detailTab === "CapTable" ? "border-slate-850 text-slate-900 font-bold" : "border-transparent"
                    }`}
                  >
                    Cap Table ({currentClientShareholders.length})
                  </button>
                </div>

                {/* Detail View Components */}
                {detailTab === "Overview" && (
                  <div className="space-y-4 text-xs text-slate-600 max-h-[350px] overflow-y-auto pr-1">
                    <div className="space-y-1 bg-slate-50 p-3 rounded-lg">
                      <span className="text-slate-400 font-medium font-mono uppercase text-[9px] block">State Jurisdiction Registry</span>
                      <p className="font-semibold text-slate-800">{selectedClient.state}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <span className="text-slate-400 block">PAN ID</span>
                        <span className="font-semibold text-slate-800 font-mono uppercase">{selectedClient.pan}</span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 block">GSTIN Register</span>
                        <span className="font-semibold text-slate-800 font-mono uppercase text-[11px] truncate block">
                          {selectedClient.gstin || "Not Available"}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <span className="text-slate-400 block">Authorised Capital</span>
                        <span className="font-semibold text-slate-800 font-mono">₹{selectedClient.authorisedCapital?.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 block">Paid-up Capital</span>
                        <span className="font-semibold text-slate-800 font-mono">₹{selectedClient.paidUpCapital?.toLocaleString("en-IN")}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-400 block">Registered Office Address</span>
                      <p className="text-slate-700 bg-slate-50 border p-2.5 rounded-lg leading-relaxed font-mono text-[11px]">
                        {selectedClient.registeredOffice}
                      </p>
                    </div>

                    <hr className="border-slate-100" />
                    
                    <div className="space-y-3">
                      <h4 className="font-bold text-slate-900 text-xs">Primary SPOC Contact points:</h4>
                      <div className="space-y-2">
                        <p className="flex items-center gap-2 text-[11px]">
                          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-800">{selectedClient.clientSpocName}</span>
                        </p>
                        <p className="flex items-center gap-2 text-[11px]">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono text-slate-700">{selectedClient.clientSpocEmail}</span>
                        </p>
                        <p className="flex items-center gap-2 text-[11px]">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-mono text-slate-700">{selectedClient.clientSpocMobile}</span>
                        </p>
                      </div>
                    </div>

                    <hr className="border-slate-100" />

                    <div className="space-y-1">
                      <span className="text-slate-400 block">Secretarial POC</span>
                      <span className="font-semibold text-slate-800">
                        {users.find((u) => u.id === selectedClient.secretarialPocId)?.fullName || "Not assigned (POC missing)"}
                      </span>
                    </div>

                    <hr className="border-slate-100" />

                    <div className="space-y-3 bg-indigo-50/40 p-3 rounded-xl border border-indigo-100/30">
                      <h4 className="font-bold text-indigo-950 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-indigo-600" />
                        Accounting Team Data
                      </h4>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                        <div>
                          <span className="text-slate-400 block">Category</span>
                          <span className="font-semibold text-slate-800">{selectedClient.category || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Accounting Status</span>
                          <span className="font-semibold text-slate-800">{selectedClient.accountingStatus || "N/A"}</span>
                        </div>
                        <div className="col-span-2 border-t border-indigo-100/20 my-0.5 pt-0.5"></div>
                        <div>
                          <span className="text-slate-400 block">Accounting POC</span>
                          <span className="font-semibold text-slate-800">{selectedClient.accountingPocName || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">POC Email</span>
                          <span className="font-mono text-slate-700 break-all">{selectedClient.accountingPocEmail || "N/A"}</span>
                        </div>
                        <div className="col-span-2 border-t border-indigo-100/20 my-0.5 pt-0.5"></div>
                        <div>
                          <span className="text-slate-400 block">Accounting Manager</span>
                          <span className="font-semibold text-slate-800">{selectedClient.accountingManagerName || "N/A"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Manager Email</span>
                          <span className="font-mono text-slate-700 break-all">{selectedClient.accountingManagerEmail || "N/A"}</span>
                        </div>
                      </div>
                    </div>

                    {selectedClient.googleDriveLink && (
                      <a
                        href={selectedClient.googleDriveLink}
                        target="_blank"
                        rel="referrer"
                        className="inline-flex items-center justify-center gap-2 w-full text-center bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 transition p-2.5 rounded-xl text-slate-700 font-semibold"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Browse Google Drive Directory</span>
                      </a>
                    )}
                  </div>
                )}

                {detailTab === "Directors" && (
                  <div className="space-y-4 text-xs">
                    {/* Expiry alerts & list */}
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {currentClientDirectors.length === 0 ? (
                        <p className="text-center text-slate-400 py-4">No directors on record.</p>
                      ) : (
                        currentClientDirectors.map((dir) => (
                          <div key={dir.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-3">
                            <div>
                              <h5 className="font-bold text-slate-800 text-[12px]">{dir.directorName}</h5>
                              <p className="text-slate-500 text-[11px]">{dir.designation}</p>
                              <p className="text-[10px] text-slate-400 font-mono mt-1">PAN: {dir.pan}</p>
                            </div>
                            <div className="text-right flex flex-col items-end">
                              <span className="font-medium text-[10px] block font-mono text-slate-500 mb-0.5">DSC Expiry:</span>
                              <span className="font-semibold text-rose-600 font-mono">{dir.dscExpiryDate}</span>
                              {canModify && (
                                <button
                                  onClick={() => deleteDirector(dir.id)}
                                  className="text-slate-400 hover:text-rose-600 transition mt-1.5"
                                  title="Unbind director"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Adding director */}
                    {canModify && (
                      <form onSubmit={handleAddDirector} className="p-3 border rounded-xl space-y-2.5 bg-slate-50/50">
                        <span className="font-bold text-slate-900 block text-[11px]">Bind Director Desk record</span>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Name"
                            required
                            value={dirForm.directorName}
                            onChange={(e) => setDirForm({ ...dirForm, directorName: e.target.value })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Designation"
                            value={dirForm.designation}
                            onChange={(e) => setDirForm({ ...dirForm, designation: e.target.value })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="PAN ID"
                            required
                            value={dirForm.pan}
                            onChange={(e) => setDirForm({ ...dirForm, pan: e.target.value })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none uppercase"
                          />
                          <input
                            type="date"
                            placeholder="DSC Expiry"
                            required
                            value={dirForm.dscExpiryDate}
                            onChange={(e) => setDirForm({ ...dirForm, dscExpiryDate: e.target.value })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="bg-slate-900 hover:bg-slate-800 transition text-white text-[11px] font-semibold w-full py-1.5 rounded-lg"
                        >
                          Confirm Director Listing
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {detailTab === "CapTable" && (
                  <div className="space-y-4 text-xs">
                    {/* Shareholders */}
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {currentClientShareholders.length === 0 ? (
                        <p className="text-center text-slate-400 py-4">No shareholders recorded yet.</p>
                      ) : (
                        currentClientShareholders.map((sh) => (
                          <div key={sh.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-3">
                            <div>
                              <h5 className="font-bold text-slate-800 text-[12px]">{sh.shareholderName}</h5>
                              <p className="text-slate-500 font-mono text-[10px] uppercase">{sh.shareholderType} • {sh.classOfShares}</p>
                            </div>
                            <div className="text-right flex flex-col items-end">
                              <span className="font-bold text-slate-900 font-mono text-sm">{sh.equityPercentage}%</span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">{sh.sharesHeld.toLocaleString()} shares</span>
                              {canModify && (
                                <button
                                  onClick={() => deleteShareholder(sh.id)}
                                  className="text-slate-400 hover:text-rose-600 transition mt-1"
                                  title="Remove equity record"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Adding shareholder */}
                    {canModify && (
                      <form onSubmit={handleAddShareholder} className="p-3 border rounded-xl space-y-2.5 bg-slate-50/50">
                        <span className="font-bold text-slate-900 block text-[11px]">Record Cap Shareholder Transfer</span>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Shareholder Name"
                            required
                            value={shForm.shareholderName}
                            onChange={(e) => setShForm({ ...shForm, shareholderName: e.target.value })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          />
                          <select
                            value={shForm.shareholderType}
                            onChange={(e) => setShForm({ ...shForm, shareholderType: e.target.value as any })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          >
                            <option value="Founder">Founder</option>
                            <option value="VC">VC Fund</option>
                            <option value="Angel">Angel Investor</option>
                            <option value="ESOP">ESOP Pool</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            placeholder="Shares Held"
                            required
                            value={shForm.sharesHeld || ""}
                            onChange={(e) => setShForm({ ...shForm, sharesHeld: Number(e.target.value) })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          />
                          <input
                            type="number"
                            step="0.01"
                            placeholder="Equity % (e.g. 15.4)"
                            required
                            value={shForm.equityPercentage || ""}
                            onChange={(e) => setShForm({ ...shForm, equityPercentage: Number(e.target.value) })}
                            className="bg-white border text-xs px-2 py-1 rounded outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="bg-slate-900 hover:bg-slate-800 transition text-white text-[11px] font-semibold w-full py-1.5 rounded-lg"
                        >
                          Conclude Transaction
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-[400px] flex flex-col items-center justify-center text-slate-400 text-center text-xs space-y-2">
                <Building className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                <p className="font-semibold text-slate-500">Corporate Details Workspace</p>
                <p className="max-w-[200px] text-[11px]">
                  Select an incorporated company from the catalog listing to display detailed profiles, DSC warnings, and cap percentage allocations.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Create or Edit Client form view */
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 max-w-4xl mx-auto">
          <form onSubmit={handleCreateOrUpdateClient} className="space-y-6 text-xs text-slate-700">
            <div>
              <h3 className="text-base font-bold text-slate-900 border-b pb-2 flex items-center gap-1.5">
                <Database className="w-5 h-5 text-indigo-500" />
                {editMode ? "Modify Incorporated Client Information" : "Incorporate & Onboard Corporate Instance"}
              </h3>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Company Trade Legal Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Acme FinTech Private Limited"
                  value={clientForm.companyName}
                  onChange={(e) => setClientForm({ ...clientForm, companyName: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Corporate Identity Number (CIN / LLPIN) *</label>
                <input
                  type="text"
                  required
                  placeholder="U72900DL2022PTC394821"
                  value={clientForm.cinLlpin}
                  onChange={(e) => setClientForm({ ...clientForm, cinLlpin: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Entity Type Incorporation *</label>
                <select
                  value={clientForm.entityType}
                  onChange={(e) => setClientForm({ ...clientForm, entityType: e.target.value as EntityType })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 font-semibold"
                >
                  <option value={EntityType.PvtLtd}>Private Limited Company (Pvt Ltd)</option>
                  <option value={EntityType.LLP}>Limited Liability Partnership (LLP)</option>
                  <option value={EntityType.OPC}>One Person Company (OPC)</option>
                  <option value={EntityType.Public}>Public Limited Company</option>
                  <option value={EntityType.Section8}>Section 8 Foundation (Non-profit)</option>
                </select>
              </div>
            </div>

            {/* Tax IDs & Dates */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Income Tax PAN ID *</label>
                <input
                  type="text"
                  required
                  placeholder="AABCA1234F"
                  value={clientForm.pan}
                  onChange={(e) => setClientForm({ ...clientForm, pan: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Corporate GSTIN Number</label>
                <input
                  type="text"
                  placeholder="07AABCA1234F1Z5"
                  value={clientForm.gstin}
                  onChange={(e) => setClientForm({ ...clientForm, gstin: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Incorporation Date *</label>
                <input
                  type="date"
                  required
                  value={clientForm.incorporationDate}
                  onChange={(e) => setClientForm({ ...clientForm, incorporationDate: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">State Area (ROC)</label>
                <input
                  type="text"
                  placeholder="Delhi"
                  value={clientForm.state}
                  onChange={(e) => setClientForm({ ...clientForm, state: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>
            </div>

            {/* Corporate Capital Registers */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Authorised Capital (INR)</label>
                <input
                  type="number"
                  placeholder="5000000"
                  value={clientForm.authorisedCapital}
                  onChange={(e) => setClientForm({ ...clientForm, authorisedCapital: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Paid-up Capital (INR)</label>
                <input
                  type="number"
                  placeholder="4200000"
                  value={clientForm.paidUpCapital}
                  onChange={(e) => setClientForm({ ...clientForm, paidUpCapital: Number(e.target.value) })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Startup Indian Recognized *</label>
                <select
                  value={clientForm.startupRecognitionStatus}
                  onChange={(e) => setClientForm({ ...clientForm, startupRecognitionStatus: e.target.value as any })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white font-semibold"
                >
                  <option value="Yes">Yes (DPIIT Verified)</option>
                  <option value="No">No</option>
                  <option value="Applied">Applied / Pending Verification</option>
                  <option value="NA">Not Applicable</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Primary Billing Category *</label>
                <select
                  value={clientForm.primaryCategory}
                  onChange={(e) => setClientForm({ ...clientForm, primaryCategory: e.target.value as PrimaryCategory })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white font-semibold"
                >
                  <option value={PrimaryCategory.Retainer}>Retainer Client (Regular Monthly Billing)</option>
                  <option value={PrimaryCategory.NonRetainer}>Non-Retainer Client (Project-based Billing)</option>
                </select>
              </div>
            </div>

            {/* Additional Info / Website */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Client Industry Sector</label>
                <input
                  type="text"
                  placeholder="Financial Services, Healthcare..."
                  value={clientForm.industry}
                  onChange={(e) => setClientForm({ ...clientForm, industry: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Domain Website URL</label>
                <input
                  type="url"
                  placeholder="https://acme.co"
                  value={clientForm.website}
                  onChange={(e) => setClientForm({ ...clientForm, website: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Google Drive Workspace root Link</label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/folder..."
                  value={clientForm.googleDriveLink}
                  onChange={(e) => setClientForm({ ...clientForm, googleDriveLink: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>
            </div>

            {/* Client SPOC Contact points */}
            <div className="p-4 bg-slate-50 border rounded-xl space-y-3">
              <span className="font-bold text-slate-900 block text-xs">Primary SPOC Contact details</span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-600">SPOC Person Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Gaurav Malhotra"
                    value={clientForm.clientSpocName}
                    onChange={(e) => setClientForm({ ...clientForm, clientSpocName: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-600">SPOC Workplace Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="gaurav@acme.co"
                    value={clientForm.clientSpocEmail}
                    onChange={(e) => setClientForm({ ...clientForm, clientSpocEmail: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-600">SPOC Mobile Contact Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 9555..."
                    value={clientForm.clientSpocMobile}
                    onChange={(e) => setClientForm({ ...clientForm, clientSpocMobile: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white"
                  />
                </div>
              </div>
            </div>

            {/* NEW SECTION: Accounting Team Data */}
            <div className="p-4 bg-indigo-50/30 border border-indigo-100/50 rounded-xl space-y-3" id="cos_accounting_team_data_section">
              <span className="font-bold text-indigo-950 block text-xs flex items-center gap-1.5">
                <Database className="w-4 h-4 text-indigo-600" />
                Accounting Team Data
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-600 text-[11px]">Category</label>
                  <input
                    type="text"
                    placeholder="e.g. Premium Retainer, Enterprise"
                    value={clientForm.category || ""}
                    onChange={(e) => setClientForm({ ...clientForm, category: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-600 text-[11px]">Accounting Status</label>
                  <input
                    type="text"
                    placeholder="e.g. Up-to-date, Audited, Pending Docs"
                    value={clientForm.accountingStatus || ""}
                    onChange={(e) => setClientForm({ ...clientForm, accountingStatus: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-600 text-[11px]">Accounting POC Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={clientForm.accountingPocName || ""}
                    onChange={(e) => setClientForm({ ...clientForm, accountingPocName: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-600 text-[11px]">Accounting POC Email</label>
                  <input
                    type="email"
                    placeholder="ramesh@acme.co"
                    value={clientForm.accountingPocEmail || ""}
                    onChange={(e) => setClientForm({ ...clientForm, accountingPocEmail: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-600 text-[11px]">Accounting Manager Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sunita Sharma"
                    value={clientForm.accountingManagerName || ""}
                    onChange={(e) => setClientForm({ ...clientForm, accountingManagerName: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-600 text-[11px]">Accounting Manager Email</label>
                  <input
                    type="email"
                    placeholder="sunita@acme.co"
                    value={clientForm.accountingManagerEmail || ""}
                    onChange={(e) => setClientForm({ ...clientForm, accountingManagerEmail: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-lg outline-none bg-white focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Assignments & Address */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Registered Corporate Office Address *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="4th Floor, Sector 62, Noida, Uttar Pradesh..."
                  value={clientForm.registeredOffice}
                  onChange={(e) => setClientForm({ ...clientForm, registeredOffice: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Corporate Status & Internal Office Handlers</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={clientForm.assignedManagerId}
                    onChange={(e) => setClientForm({ ...clientForm, assignedManagerId: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 font-semibold"
                  >
                    {users.filter(u => u.role === Role.Head || u.role === Role.Manager).map(u => (
                      <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>
                    ))}
                  </select>
                  <select
                    value={clientForm.clientStatus}
                    onChange={(e) => setClientForm({ ...clientForm, clientStatus: e.target.value as ClientStatus })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 font-semibold"
                  >
                    <option value={ClientStatus.Active}>Active</option>
                    <option value={ClientStatus.Dormant}>Dormant</option>
                    <option value={ClientStatus.Closed}>Closed</option>
                    <option value={ClientStatus.OnHold}>On Hold</option>
                  </select>
                </div>
                <div className="space-y-1 pt-2">
                  <label className="font-semibold text-slate-600">Secretarial POC</label>
                  <select
                    value={clientForm.secretarialPocId || ""}
                    onChange={(e) => setClientForm({ ...clientForm, secretarialPocId: e.target.value })}
                    className="w-full text-xs border border-slate-200 p-2 rounded-xl outline-none focus:border-indigo-500 bg-slate-50/50 font-semibold"
                  >
                    <option value="">— Not assigned —</option>
                    {secretarialPocOptions.map((u) => (
                      <option key={u.id} value={u.id}>{u.fullName} ({u.role})</option>
                    ))}
                  </select>
                  <span className="block text-[10px] text-slate-400">
                    Calendar-generated tasks for this client are auto-assigned to the Secretarial POC.
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("Listing");
                  setEditMode(false);
                }}
                className="px-4 py-2 border rounded-xl text-slate-600 font-semibold tracking-wide hover:bg-slate-50"
              >
                Cancel Process
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-slate-900 border border-slate-950 font-semibold tracking-wide text-white hover:bg-slate-800 rounded-xl"
              >
                {editMode ? "Modify Client Record" : "incorporate New Instance"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

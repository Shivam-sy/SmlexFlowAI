/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import {
  Billing,
  InvoiceType,
  PaymentStatus,
  PaymentMode,
  Role
} from "../types";
import {
  DollarSign,
  Plus,
  Search,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Trash2,
  Scale,
  Calendar,
  Layers,
  Sparkles,
  CreditCard,
  Building,
  ArrowUpRight,
  TrendingDown,
  MapPin
} from "lucide-react";

export default function BillingTracker() {
  const {
    billings,
    clients,
    matters,
    users,
    currentUser,
    saveBilling,
    deleteBilling
  } = useApp();

  const [activeTab, setActiveTab] = useState<"Invoices" | "Record">("Invoices");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [locFilter, setLocFilter] = useState("All");

  // Form State
  const [billForm, setBillForm] = useState<Partial<Billing>>({
    clientId: "client_1",
    matterId: "matter_1",
    invoiceType: InvoiceType.Advance,
    invoiceNumber: "",
    invoiceDate: new Date().toISOString().substring(0, 10),
    professionalFee: 50000,
    govtFee: 0,
    ope: 0,
    paymentStatus: PaymentStatus.Raised,
    paymentMode: PaymentMode.BankTransfer,
    remarks: ""
  });

  // State for recording payment receipts
  const [recordingBill, setRecordingBill] = useState<Billing | null>(null);
  const [payReceivedEnter, setPayReceivedEnter] = useState(0);
  const [payModeEnter, setPayModeEnter] = useState<PaymentMode>(PaymentMode.BankTransfer);

  // Filter billings
  const filteredBillings = billings.filter((b) => {
    const client = clients.find((c) => c.id === b.clientId);
    const parentMatter = matters.find((m) => m.id === b.matterId);

    const matchesSearch =
      b.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (client?.companyName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (parentMatter?.matterName || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "All" || b.paymentStatus === statusFilter;

    const matchesLocation =
      locFilter === "All" ||
      (client && (
        client.state?.toLowerCase().includes(locFilter.toLowerCase()) ||
        (locFilter === "Noida" && client.state?.toLowerCase().includes("delhi")) ||
        users.find((u) => u.id === client.assignedManagerId)?.location === locFilter
      ));

    return matchesSearch && matchesStatus && matchesLocation;
  });

  // --- Summary metrics counts ---
  const aggregateBilled = filteredBillings.reduce((acc, b) => acc + (b.totalInvoiceAmount || 0), 0);
  const aggregateCollected = filteredBillings.reduce((acc, b) => acc + (b.paymentReceived || 0), 0);
  const aggregateBalance = aggregateBilled - aggregateCollected;
  const aggregateGst = filteredBillings.reduce((acc, b) => acc + (b.gst || 0), 0);

  const canModify = currentUser?.role === Role.Head || currentUser?.role === Role.Manager;

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billForm.invoiceNumber || !billForm.clientId || !billForm.matterId) return;

    // Formulas
    const prof = Number(billForm.professionalFee || 0);
    const govt = Number(billForm.govtFee || 0);
    const opeVal = Number(billForm.ope || 0);
    
    // In India B2B filing: GST is 18% of Professional Service Fee + OPE (Govt fee is usually non-taxable recovery)
    const gstVal = Math.round((prof + opeVal) * 0.18);
    const totalVal = prof + govt + opeVal + gstVal;

    const payload: Billing = {
      ...(billForm as Billing),
      id: `bill_${Date.now()}`,
      professionalFee: prof,
      govtFee: govt,
      ope: opeVal,
      gst: gstVal,
      totalInvoiceAmount: totalVal,
      paymentReceived: billForm.paymentStatus === PaymentStatus.Paid ? totalVal : 0,
      balanceAmount: billForm.paymentStatus === PaymentStatus.Paid ? 0 : totalVal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await saveBilling(payload);
    setActiveTab("Invoices");
    
    // Reset form
    setBillForm({
      clientId: clients[0]?.id || "",
      matterId: matters[0]?.id || "",
      invoiceType: InvoiceType.Advance,
      invoiceNumber: "",
      invoiceDate: new Date().toISOString().substring(0, 10),
      professionalFee: 50000,
      govtFee: 0,
      ope: 0,
      paymentStatus: PaymentStatus.Raised,
      paymentMode: PaymentMode.BankTransfer,
      remarks: ""
    });
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordingBill) return;

    const collected = Number(payReceivedEnter);
    const total = recordingBill.totalInvoiceAmount;
    const previousReceived = recordingBill.paymentReceived || 0;
    const finalReceived = previousReceived + collected;
    const finalBalance = Math.max(0, total - finalReceived);

    const updated: Billing = {
      ...recordingBill,
      paymentReceived: finalReceived,
      balanceAmount: finalBalance,
      paymentStatus: finalBalance === 0 ? PaymentStatus.Paid : PaymentStatus.PartlyPaid,
      paymentMode: payModeEnter,
      paymentDate: new Date().toISOString().substring(0, 10)
    };

    await saveBilling(updated);
    setRecordingBill(null);
    setPayReceivedEnter(0);
  };

  return (
    <div className="space-y-6" id="cos_billing_tracker_root">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Revenue & Billing Desk
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Dispatch regulatory fee invoices, tax assessments (18% GST), and follow up on accounts receivable.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200">
            <button
              onClick={() => {
                setActiveTab("Invoices");
                setRecordingBill(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "Invoices"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Invoices Catalog
            </button>
            {canModify && (
              <button
                onClick={() => {
                  setActiveTab("Record");
                  setRecordingBill(null);
                  // Setup clean number
                  setBillForm({
                    ...billForm,
                    invoiceNumber: `INV/SM/2026/${billings.length + 120}`,
                    clientId: clients[0]?.id || "",
                    matterId: matters[0]?.id || ""
                  });
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition flex items-center gap-1.5 ${
                  activeTab === "Record"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Raise Invoice</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {activeTab === "Invoices" ? (
        <div className="space-y-6">
          {/* Aggregated widgets */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Aggregate Invoiced</span>
                <span className="text-xl font-bold font-mono text-slate-900">₹{aggregateBilled.toLocaleString("en-IN")}</span>
              </div>
              <div className="p-2.5 bg-slate-50 border rounded-lg text-slate-500">
                <Receipt className="w-5 h-5" />
              </div>
            </div>
            
            <div className="bg-white p-5 rounded-2xl border flex items-center justify-between border-emerald-100">
              <div>
                <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block">Cash Collected</span>
                <span className="text-xl font-bold font-mono text-emerald-700">₹{aggregateCollected.toLocaleString("en-IN")}</span>
              </div>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border flex items-center justify-between border-rose-100">
              <div>
                <span className="text-[10px] text-rose-600 font-bold uppercase tracking-wider block">Accounts Receivable</span>
                <span className="text-xl font-bold font-mono text-rose-700">₹{aggregateBalance.toLocaleString("en-IN")}</span>
              </div>
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-lg">
                <TrendingDown className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Tax GST Recovery</span>
                <span className="text-xl font-bold font-mono text-slate-900">₹{aggregateGst.toLocaleString("en-IN")}</span>
              </div>
              <div className="p-2.5 bg-indigo-50 text-indigo-650 rounded-lg">
                <Scale className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Filtering bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Query by Invoice Serial number, client trade name, or matter title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 outline-none rounded-xl py-2 pl-10 pr-4 focus:bg-white focus:border-indigo-500 transition"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-250 py-2.5 px-4 rounded-xl self-stretch md:self-auto font-semibold text-slate-700 focus:bg-white"
            >
              <option value="All">All Invoices</option>
              <option value={PaymentStatus.Paid}>Fully Settled</option>
              <option value={PaymentStatus.Raised}>Raised (Unpaid)</option>
              <option value={PaymentStatus.PartlyPaid}>Partly Paid</option>
              <option value={PaymentStatus.Overdue}>Overdue Cash</option>
            </select>

            <select
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-250 py-2.5 px-4 rounded-xl self-stretch md:self-auto font-semibold text-slate-700 focus:bg-white"
            >
              <option value="All">All Office Locations</option>
              <option value="Noida">Noida Desk</option>
              <option value="Bangalore">Bangalore Desk</option>
            </select>
          </div>

          {/* Table list */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden p-6 space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                      <th className="pb-3 pl-2">Client Invoice</th>
                      <th className="pb-3">Law Matter</th>
                      <th className="pb-3">Billing metrics</th>
                      <th className="pb-3">Payment State</th>
                      <th className="pb-3 text-right">Audit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-650">
                    {filteredBillings.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400">
                          No dispatch invoices on record.
                        </td>
                      </tr>
                    ) : (
                      filteredBillings.map((bill) => {
                        const client = clients.find((c) => c.id === bill.clientId);
                        const matter = matters.find((m) => m.id === bill.matterId);

                        const statusBadgeColors: Record<string, string> = {
                          [PaymentStatus.Paid]: "bg-emerald-50 text-emerald-700 border-emerald-100",
                          [PaymentStatus.Raised]: "bg-slate-50 text-slate-600 border-slate-200",
                          [PaymentStatus.PartlyPaid]: "bg-indigo-50 text-indigo-700 border-indigo-150",
                          [PaymentStatus.Overdue]: "bg-rose-50 text-rose-700 border-rose-100 font-bold"
                        };

                        return (
                          <tr
                            key={bill.id}
                            className={`hover:bg-slate-50/50 cursor-pointer transition ${
                              recordingBill?.id === bill.id ? "bg-slate-50/80 font-bold" : ""
                            }`}
                            onClick={() => {
                              setRecordingBill(bill);
                              setPayReceivedEnter(bill.balanceAmount);
                            }}
                          >
                            <td className="py-4 pl-2">
                              <div className="flex items-center gap-2.5">
                                <span className="p-2 bg-slate-50 border rounded text-slate-500">
                                  <Receipt className="w-3.5 h-3.5" />
                                </span>
                                <div>
                                  <h4 className="font-semibold text-slate-900">{bill.invoiceNumber}</h4>
                                  <span className="text-[10px] text-slate-400 block font-mono">{client?.companyName}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-4">
                              <span className="font-semibold text-slate-800 truncate max-w-[140px] block">
                                {matter?.matterName || "Annual Compliances"}
                              </span>
                              <span className="text-[10px] text-slate-400 block">{bill.invoiceType} invoice</span>
                            </td>
                            <td className="py-4 whitespace-nowrap">
                              <span className="font-bold text-slate-900 font-mono">₹{bill.totalInvoiceAmount?.toLocaleString("en-IN")}</span>
                              <span className="text-[10px] text-slate-400 block">Bal: ₹{bill.balanceAmount?.toLocaleString("en-IN")}</span>
                            </td>
                            <td className="py-4">
                              <span className={`px-2 py-0.5 border rounded-full text-[10px] font-bold tracking-wide ${statusBadgeColors[bill.paymentStatus] || "bg-slate-50"}`}>
                                {bill.paymentStatus}
                              </span>
                            </td>
                            <td className="py-4 text-right pr-2" onClick={(e) => e.stopPropagation()}>
                              {canModify && (
                                <button
                                  onClick={() => {
                                    if (confirm("Delete this invoice record? Financial logs will be corrupted.")) {
                                      deleteBilling(bill.id);
                                    }
                                  }}
                                  className="text-slate-400 hover:text-rose-600"
                                  title="Void Invoice"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick Action Drawer to Record Payment cash entries */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 overflow-hidden">
              {recordingBill ? (
                <div className="space-y-6 text-xs text-slate-650">
                  <div className="pb-4 border-b space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="bg-slate-100 px-2 py-0.5 font-mono text-[9px] font-bold uppercase rounded text-slate-400">
                        BILL RECONCILATION Desk
                      </span>
                      <button onClick={() => setRecordingBill(null)} className="text-slate-450 hover:text-slate-600">
                        ✕
                      </button>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{recordingBill.invoiceNumber}</h3>
                    <p className="text-[10px] text-indigo-700 font-bold uppercase">
                      Client: {clients.find(c => c.id === recordingBill.clientId)?.companyName}
                    </p>
                  </div>

                  {/* Operational indicators */}
                  <div className="space-y-3 font-medium">
                    <p className="flex justify-between">
                      <span className="text-slate-400">Invoice Total:</span>
                      <span className="font-bold text-slate-900 font-mono">₹{recordingBill.totalInvoiceAmount?.toLocaleString()}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-400">Recovered already:</span>
                      <span className="font-bold text-emerald-600 font-mono">₹{(recordingBill.paymentReceived || 0).toLocaleString()}</span>
                    </p>
                    <p className="flex justify-between text-rose-700 font-bold">
                      <span>Outstanding Receivable:</span>
                      <span className="font-mono">₹{recordingBill.balanceAmount?.toLocaleString()}</span>
                    </p>
                  </div>

                  {/* Forms to enter received fund */}
                  {recordingBill.balanceAmount > 0 && canModify ? (
                    <form onSubmit={handleRecordPaymentSubmit} className="p-4 bg-slate-50 border rounded-xl space-y-3.5">
                      <span className="font-bold text-slate-800 block text-[10px] uppercase">Authorize Cash Collection Receipt</span>
                      
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold block text-slate-500">Collected Amount (INR) *</label>
                        <input
                          type="number"
                          max={recordingBill.balanceAmount}
                          required
                          value={payReceivedEnter}
                          onChange={(e) => setPayReceivedEnter(Number(e.target.value))}
                          className="w-full bg-white border px-2.5 py-1.5 rounded-lg text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold block text-slate-500">Receipt Mode *</label>
                        <select
                          value={payModeEnter}
                          onChange={(e) => setPayModeEnter(e.target.value as PaymentMode)}
                          className="w-full bg-white border px-2 py-1.5 rounded-lg text-xs font-semibold"
                        >
                          <option value={PaymentMode.BankTransfer}>Bank Direct Transfer (NEFT/RTGS)</option>
                          <option value={PaymentMode.UPI}>UPI (GPay/PhonePe)</option>
                          <option value={PaymentMode.Cheque}>Corporate Demand Cheque</option>
                          <option value={PaymentMode.Other}>Other Adjustments</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full text-center bg-slate-900 text-white py-2 rounded-lg font-bold text-xs hover:bg-slate-800 transition"
                      >
                        Recon Clean ledger receipt
                      </button>
                    </form>
                  ) : (
                    <div className="py-6 bg-slate-50 rounded-xl border flex flex-col items-center justify-center text-slate-400 text-center">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                      <span className="font-bold text-slate-800 text-[11px]">Ledger Balanced</span>
                      <span className="text-[10px] max-w-[150px] leading-relaxed">No remaining outstanding debt on this invoice item.</span>
                    </div>
                  )}

                  {recordingBill.invoiceLink && (
                    <a
                      href={recordingBill.invoiceLink}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full text-center p-2 rounded-xl bg-slate-100 hover:bg-slate-150 transition font-bold block text-slate-700 text-xs"
                    >
                      Export PDF Invoice
                    </a>
                  )}
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-slate-400 text-center text-xs space-y-2">
                  <CreditCard className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                  <p className="font-semibold text-slate-500">Receivables Terminal</p>
                  <p className="max-w-[200px] text-[11px]">
                    Select an invoice from the ledger catalogue to record incoming receipts, dispatch receipt emails, and export tax summaries.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Formulate invoice */
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 max-w-2xl mx-auto">
          <form onSubmit={handleCreateInvoice} className="space-y-6 text-xs text-slate-700">
            <div>
              <h3 className="text-base font-bold text-slate-900 border-b pb-2 flex items-center gap-1.5 font-sans">
                <Receipt className="w-5 h-5 text-indigo-500" />
                Dispatch Invoice Document
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Company Invoice Number *</label>
                <input
                  type="text"
                  required
                  placeholder="INV/SM/2026/115"
                  value={billForm.invoiceNumber}
                  onChange={(e) => setBillForm({ ...billForm, invoiceNumber: e.target.value })}
                  className="w-full text-xs border border-slate-200 p-2.5 rounded-xl outline-none focus:border-indigo-500 uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Billing Date *</label>
                <input
                  type="date"
                  required
                  value={billForm.invoiceDate}
                  onChange={(e) => setBillForm({ ...billForm, invoiceDate: e.target.value })}
                  className="w-full text-xs border p-2.5 rounded-lg text-slate-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Select Client Account *</label>
                <select
                  value={billForm.clientId}
                  onChange={(e) => setBillForm({ ...billForm, clientId: e.target.value })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none font-bold text-slate-700 bg-slate-50/50"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.companyName}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Associated Matter File *</label>
                <select
                  value={billForm.matterId}
                  onChange={(e) => setBillForm({ ...billForm, matterId: e.target.value })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none font-bold text-slate-700 bg-slate-50/50"
                >
                  {matters.filter(m => m.clientId === billForm.clientId).map(m => (
                    <option key={m.id} value={m.id}>{m.matterName}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-dashed">
              <div className="space-y-1">
                <label className="font-bold text-slate-600">Agreed Prof Service Fee *</label>
                <input
                  type="number"
                  required
                  value={billForm.professionalFee}
                  onChange={(e) => setBillForm({ ...billForm, professionalFee: Number(e.target.value) })}
                  className="w-full border p-2 rounded bg-white font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 font-sans">Govt Filing fee recover</label>
                <input
                  type="number"
                  value={billForm.govtFee}
                  onChange={(e) => setBillForm({ ...billForm, govtFee: Number(e.target.value) })}
                  className="w-full border p-2 rounded bg-white font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">Estimate OPE recovery</label>
                <input
                  type="number"
                  value={billForm.ope}
                  onChange={(e) => setBillForm({ ...billForm, ope: Number(e.target.value) })}
                  className="w-full border p-2 rounded bg-white font-semibold"
                />
              </div>

              <div className="col-span-3 text-[10px] text-slate-400 font-bold block pl-1">
                * GST (18%) will automatically apply onto the sum of Professional fee and OPE recovery upon dispatch.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Invoice Nature *</label>
                <select
                  value={billForm.invoiceType}
                  onChange={(e) => setBillForm({ ...billForm, invoiceType: e.target.value as InvoiceType })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none font-bold text-slate-700 bg-slate-50/50"
                >
                  <option value={InvoiceType.Advance}>Advance Invoice</option>
                  <option value={InvoiceType.Interim}>Interim/Milestone invoice</option>
                  <option value={InvoiceType.Final}>Final Completion Invoice</option>
                  <option value={InvoiceType.AdditionalScope}>Additional Scope billing</option>
                  <option value={InvoiceType.GovtFee}>Government Fee Recovery</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Ledger Dispatch state *</label>
                <select
                  value={billForm.paymentStatus}
                  onChange={(e) => setBillForm({ ...billForm, paymentStatus: e.target.value as PaymentStatus })}
                  className="w-full text-xs border p-2.5 rounded-xl outline-none font-bold text-slate-700 bg-slate-50/50"
                >
                  <option value={PaymentStatus.Raised}>Unpaid (Dispatched to Client SPOC)</option>
                  <option value={PaymentStatus.Paid}>Pre-paid Balance settled</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("Invoices");
                }}
                className="px-4 py-2 border rounded-xl text-slate-600 font-semibold tracking-wide hover:bg-slate-50"
              >
                Cancel Process
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-slate-900 border border-slate-950 font-semibold tracking-wide text-white hover:bg-slate-800 rounded-xl"
              >
                Dispath Invoice ledgers
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

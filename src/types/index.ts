/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Location {
  Noida = "Noida",
  Bangalore = "Bangalore"
}

export enum Role {
  Head = "Head",
  Manager = "Manager",
  TL = "TL",
  SeniorExecutive = "Senior Executive",
  Executive = "Executive"
}

export enum Department {
  Secretarial = "Secretarial",
  Legal = "Legal",
  AccountingPartner = "Accounting Partner"
}

export enum ClientStatus {
  Active = "Active",
  Dormant = "Dormant",
  Closed = "Closed",
  OnHold = "On Hold"
}

export enum EntityType {
  PvtLtd = "Pvt Ltd",
  OPC = "OPC",
  LLP = "LLP",
  Public = "Public",
  Section8 = "Section 8"
}

export enum PrimaryCategory {
  Retainer = "Retainer",
  NonRetainer = "Non-Retainer"
}

export enum MatterType {
  AnnualCompliance = "Annual Compliance",
  FundRaise = "Fund Raise",
  FEMA = "FEMA",
  DueDiligence = "Due Diligence",
  ESOP = "ESOP",
  SecondarySale = "Secondary Sale",
  Acquisition = "Acquisition",
  Merger = "Merger",
  Closure = "Closure",
  Other = "Other"
}

export enum MatterStatus {
  Open = "Open",
  Active = "Active",
  OnHold = "On Hold",
  Completed = "Completed",
  Closed = "Closed"
}

export enum Priority {
  Low = "Low",
  Normal = "Normal",
  High = "High",
  Critical = "Critical"
}

export enum ProposalStatus {
  NotSent = "Not Sent",
  Sent = "Sent",
  Agreed = "Agreed",
  Rejected = "Rejected",
  OnHold = "On Hold"
}

export enum BillingStatus {
  NotBilled = "Not Billed",
  AdvanceBilled = "Advance Billed",
  PartlyBilled = "Partly Billed",
  FullyBilled = "Fully Billed"
}

export enum CollectionStatus {
  NotReceived = "Not Received",
  PartlyReceived = "Partly Received",
  FullyReceived = "Fully Received",
  Overdue = "Overdue"
}

export enum RiskStatus {
  Green = "Green",
  Amber = "Amber",
  Red = "Red"
}

export enum TaskType {
  ROC = "ROC",
  FEMA = "FEMA",
  Legal = "Legal",
  Secretarial = "Secretarial",
  Billing = "Billing",
  ClientFollowUp = "Client Follow-up",
  Documentation = "Documentation"
}

export enum TaskStatus {
  Open = "Open",
  Assigned = "Assigned",
  InProgress = "In Progress",
  WaitingForClient = "Waiting for Client",
  UnderReview = "Under Review",
  Escalated = "Escalated",
  OnHold = "On Hold",
  FiledCompleted = "Filed-Completed",
  Closed = "Closed"
}

export enum Dependency {
  Client = "Client",
  Internal = "Internal",
  GovtPortal = "Govt Portal",
  ThirdParty = "Third Party",
  None = "None"
}

export enum EscalationLevel {
  None = "None",
  TL = "TL",
  Manager = "Manager",
  Head = "Head"
}

export enum ReviewStage {
  MakerSubmission = "Maker Submission",
  CheckerReview = "Checker Review",
  ManagerApproval = "Manager Approval",
  HeadApproval = "Head Approval"
}

export enum ReviewStatus {
  Pending = "Pending",
  Approved = "Approved",
  Rejected = "Rejected",
  ChangesRequired = "Changes Required"
}

export enum InvoiceType {
  Advance = "Advance",
  Interim = "Interim",
  Final = "Final",
  AdditionalScope = "Additional Scope",
  GovtFee = "Govt Fee",
  OPE = "OPE"
}

export enum PaymentStatus {
  NotRaised = "Not Raised",
  Raised = "Raised",
  PartlyPaid = "Partly Paid",
  Paid = "Paid",
  Overdue = "Overdue"
}

export enum PaymentMode {
  BankTransfer = "Bank Transfer",
  UPI = "UPI",
  Cheque = "Cheque",
  Other = "Other"
}

// ----------------------------------------------------
// Core Table Interfaces
// ----------------------------------------------------

export interface User {
  id: string; // User ID
  fullName: string;
  email: string;
  mobile: string;
  location: Location;
  role: Role;
  reportingManagerId?: string; // Links to User ID
  status: "Active" | "Inactive";
  dateOfJoining: string; // Date
  department: Department;
  skillTags: string[]; // ROC, FEMA, Funding, DD, ESOP, LLP etc
  capacityScore: number; // Monthly capacity score (e.g. 100 max)
  createdAt: string;
  updatedAt: string;
  photoUrl?: string;
  dob?: string;
  isConfirmed?: boolean;
}

export interface Client {
  id: string; // Auto / Firestore ID
  companyName: string;
  cinLlpin: string;
  pan: string;
  gstin: string;
  entityType: EntityType;
  incorporationDate: string;
  registeredOffice: string;
  state: string; // ROC state
  industry: string;
  website: string;
  primaryCategory: PrimaryCategory;
  secondaryCategory: string[]; // Funded Startup, holding company...
  startupRecognitionStatus: "Yes" | "No" | "Applied" | "NA";
  authorisedCapital: number;
  paidUpCapital: number;
  isin?: string;
  rtaName?: string;
  lastValuation?: number;
  currentValuation?: number;
  assignedManagerId: string; // User ID
  clientPocId: string; // User ID
  secretarialPocId?: string; // User ID of Secretarial-department POC (auto-assigned calendar tasks)
  accountingPartnerPoc?: string; // Text Name or Link
  clientSpocName: string;
  clientSpocEmail: string;
  clientSpocMobile: string;
  clientStatus: ClientStatus;
  googleDriveLink?: string;
  remarks?: string;
  
  // Accounting Team Data
  category?: string;
  accountingStatus?: string;
  accountingPocName?: string;
  accountingPocEmail?: string;
  accountingManagerName?: string;
  accountingManagerEmail?: string;

  createdAt: string;
  updatedAt: string;
  createdBy: string; // User ID
  updatedBy: string; // User ID
}

export interface Shareholder {
  id: string;
  clientId: string;
  shareholderName: string;
  shareholderType: "Founder" | "Promoter" | "Angel" | "VC" | "ESOP" | "Other";
  sharesHeld: number;
  equityPercentage: number;
  classOfShares: "Equity" | "Preference";
  createdAt: string;
}

export interface Director {
  id: string;
  clientId: string;
  directorName: string;
  designation: string;
  pan: string;
  email: string;
  mobile: string;
  dscExpiryDate: string; // Expiry check alerts
  status: "Active" | "Inactive";
  createdAt: string;
}

export interface Matter {
  id: string;
  clientId: string; // Linked Client ID
  matterName: string;
  matterType: MatterType;
  matterDescription: string;
  matterStatus: MatterStatus;
  priority: Priority;
  startDate: string;
  targetClosureDate: string;
  actualClosureDate?: string;
  assignedManagerId: string; // User ID
  matterPocId: string; // User ID
  executionTeamIds: string[]; // User IDs (Multi-user link)
  proposalStatus: ProposalStatus;
  agreedFees: number;
  govtFeesEstimate: number;
  opeEstimate: number;
  billingStatus: BillingStatus;
  collectionStatus: CollectionStatus;
  riskStatus: RiskStatus;
  matterFolderLink?: string;
  internalRemarks?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface Task {
  id: string;
  matterId: string;
  clientId: string;
  taskName: string;
  taskType: TaskType;
  taskDescription: string;
  taskStatus: TaskStatus;
  priority: Priority;
  isCriticalFiling: boolean; // Needs manager approval
  dueDate: string;
  assignedToMakerId: string; // User ID
  checkerId: string; // User ID
  approverId: string; // User ID (Manager/Head)
  createdBy: string; // User ID
  assignedDate: string;
  completionDate?: string;
  closureDate?: string;
  delayDays?: number; // Formula: Due date vs completion
  dependency: Dependency;
  clientDependencyDetails?: string;
  filingSrnArn?: string;
  filingDate?: string;
  challanReceiptLink?: string;
  documentLink?: string;
  escalationLevel: EscalationLevel;
  remarks?: string;
  subCategory?: string;
  category?: string;
  scope?: string;
  internalDueDate?: string;
  fee?: number; // Optional professional / government filing fee
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
  isCompleted?: boolean;
  reviewStatus?: string;
  assignmentQueue?: string; // "POC_MISSING" when calendar task awaits manager assignment; absent otherwise
}

export interface SubTask {
  id: string;
  taskId: string;
  subtaskName: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface ApprovalLog {
  id: string;
  taskId: string;
  reviewStage: ReviewStage;
  submittedById: string; // User ID
  reviewedById?: string; // User ID
  reviewStatus: ReviewStatus;
  reviewDate?: string; // ISO String
  comments?: string;
  attachmentLink?: string;
  createdAt: string;
}

export interface Billing {
  id: string;
  clientId: string;
  matterId: string;
  invoiceType: InvoiceType;
  invoiceNumber: string;
  invoiceDate: string;
  professionalFee: number;
  govtFee: number;
  ope: number;
  gst: number;
  totalInvoiceAmount: number; // Professional + Govt + OPE + GST
  paymentReceived: number;
  balanceAmount: number; // Formula: Total - Received
  paymentStatus: PaymentStatus;
  paymentDate?: string;
  paymentMode?: PaymentMode;
  invoiceLink?: string;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  taskId?: string;
  clientName: string;
  userId: string;
  userName: string;
  actionType: "Task Created" | "Status Shifted" | "Deleted" | "Task Modified" | "SubTask Added" | "SubTask Toggled" | "Billing Logged" | "Client Saved" | string;
  description: string;
  timestamp: any; // Firestore serverTimestamp or Date ISO string
}


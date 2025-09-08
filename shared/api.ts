/**
 * Shared types between client and server for CALEX'OPTIC
 * Optical Medical Cabinet Management System
 */

// User Roles
export type UserRole =
  | "admin"
  | "commercial"
  | "receptionist"
  | "doctor"
  | "cashier"
  | "technician"
  | "insurance_manager"
  | "accountant";

// User Interface
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Patient Interface (Enhanced)
export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  dateOfBirth?: Date;
  age?: number;
  address?: string;
  city: string;
  neighborhood?: string;
  insuranceInfo?: InsuranceInfo;
  isInsured: boolean;
  // Integration fields
  prospectId?: string; // Link to original prospect if converted
  salesRepId?: string; // Sales rep who converted this prospect
  conversionDate?: Date;
  acquisitionSource:
    | "direct"
    | "prospect_conversion"
    | "referral"
    | "walk_in"
    | "online";
  customerLifetimeValue?: number;
  totalRevenue?: number;
  lastVisitDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Insurance Information
export interface InsuranceInfo {
  id: string;
  patientId: string;
  company: string;
  employerCompany?: string; // Société/Employeur de l'assuré
  policyNumber: string;
  membershipNumber: string;
  principalInsuredName: string;
  expiryDate?: Date;
  coverageDetails?: string;
}

// Sales Representative Management
export interface SalesRepresentative {
  id: string;
  userId: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  hireDate: Date;
  territory: string;
  supervisor?: string;
  isActive: boolean;
  targets: SalesTargets;
  performance: SalesPerformance;
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesTargets {
  monthlyProspects: number;
  monthlyAppointments: number;
  monthlyConversions: number;
  quarterlyRevenue: number;
}

export interface SalesPerformance {
  totalProspects: number;
  totalAppointments: number;
  totalConversions: number;
  conversionRate: number;
  totalRevenue: number;
  averageAppointmentValue: number;
  lastActivityDate?: Date;
}

// Types pour le workflow de statuts
export type ProspectStatus =
  | "prospect"
  | "scheduled"
  | "in_consultation"
  | "completed"
  | "quoted"
  | "ordered"
  | "in_production"
  | "ready"
  | "delivered"
  | "cancelled"
  | "no_show";

// Interface pour les performances mensuelles des commerciaux
export interface CommercialPerformance {
  id: string;
  commercialId: string;
  month: number;
  year: number;

  // Métriques de performance
  totalProspects: number;
  scheduledMeetings: number;
  completedConsultations: number;
  quotesGenerated: number;
  ordersReceived: number;
  deliveredOrders: number;

  // Métriques financières
  totalQuotedValue: number;
  totalOrderedValue: number;
  totalDeliveredValue: number;
  commission: number;

  // Taux de conversion
  meetingConversionRate?: number;
  consultationConversionRate?: number;
  orderConversionRate?: number;
  deliveryCompletionRate?: number;

  createdAt: Date;
  updatedAt: Date;
  commercial?: User;
}

// Interface pour le suivi des commandes
export interface OrderTracking {
  id: string;
  prospectId: string;
  orderNumber?: string;
  quotedAmount?: number;
  orderedAmount?: number;

  // Dates de suivi
  quotedDate?: Date;
  orderedDate?: Date;
  productionDate?: Date;
  readyDate?: Date;
  deliveredDate?: Date;

  // Détails techniques
  frameType?: string;
  lensType?: string;
  prescription?: any;
  specialRequests?: string;

  createdAt: Date;
  updatedAt: Date;
  prospect?: Prospect;
}

export interface SalesActivity {
  id: string;
  salesRepId: string;
  prospectId?: string;
  activityType:
    | "call"
    | "email"
    | "meeting"
    | "follow_up"
    | "demo"
    | "proposal"
    | "closure";
  description: string;
  duration?: number; // in minutes
  outcome: "successful" | "unsuccessful" | "pending" | "rescheduled";
  nextAction?: string;
  scheduledDate?: Date;
  completedDate: Date;
  revenue?: number;
  notes?: string;
  createdAt: Date;
}

// Integration & Workflow Management
export interface WorkflowIntegration {
  id: string;
  sourceModule:
    | "prospects"
    | "patients"
    | "consultations"
    | "payments"
    | "insurance"
    | "workshop";
  targetModule:
    | "prospects"
    | "patients"
    | "consultations"
    | "payments"
    | "insurance"
    | "workshop";
  sourceRecordId: string;
  targetRecordId: string;
  integrationType:
    | "conversion"
    | "revenue_attribution"
    | "workflow_automation"
    | "cross_reference";
  status: "pending" | "completed" | "failed" | "requires_action";
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProspectConversion {
  id: string;
  prospectId: string;
  patientId?: string;
  consultationId?: string;
  paymentId?: string;
  conversionType:
    | "direct_patient"
    | "consultation_booked"
    | "payment_received"
    | "full_workflow";
  conversionDate: Date;
  salesRepId: string;
  estimatedValue?: number;
  actualValue?: number;
  conversionNotes?: string;
  status: "initiated" | "in_progress" | "completed" | "cancelled";
  nextSteps?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface RevenueAttribution {
  id: string;
  salesActivityId?: string;
  prospectId?: string;
  consultationId?: string;
  paymentId: string;
  salesRepId: string;
  attributionPercentage: number; // 0-100
  attributedAmount: number;
  attributionReason:
    | "direct_sale"
    | "prospect_conversion"
    | "follow_up"
    | "referral";
  attributionDate: Date;
  verificationStatus: "pending" | "verified" | "disputed";
  createdAt: Date;
}

export interface WorkflowAutomation {
  id: string;
  name: string;
  triggerModule: string;
  triggerEvent: string;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  isActive: boolean;
  executionCount: number;
  lastExecuted?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkflowCondition {
  field: string;
  operator:
    | "equals"
    | "not_equals"
    | "greater_than"
    | "less_than"
    | "contains"
    | "exists";
  value: any;
}

export interface WorkflowAction {
  type:
    | "create_record"
    | "update_record"
    | "send_notification"
    | "assign_task"
    | "trigger_integration";
  module: string;
  parameters: Record<string, any>;
}

// Commercial Prospecting (Enhanced)
export interface Prospect {
  id: string;
  clientName: string;
  commercialId: string;
  company?: string;
  insurance?: string;
  appointmentDate?: Date;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  observations?: string;
  status: ProspectStatus;
  estimatedValue?: number;
  followUpRequired?: boolean;
  lastContactDate?: Date;

  // Conversion tracking
  isConverted: boolean;
  convertedPatientId?: string;
  conversionDate?: Date;

  // Relations
  commercial?: User;
  orderTracking?: OrderTracking;

  createdAt: Date;
  updatedAt: Date;
}

// Medical Consultation
export interface Consultation {
  id: string;
  patientId: string;
  doctorId: string;
  date: Date;
  medicalNotes: string;
  prescription?: Prescription;
  exams?: Exam[];
  status: "scheduled" | "in_progress" | "completed";
  createdAt: Date;
  updatedAt: Date;
}

// Medical Prescription (aligned with Prisma)
export interface Prescription {
  id: string;
  consultationId: string;
  // Right Eye
  rightSphere?: number | null;
  rightCylinder?: number | null;
  rightAxis?: number | null;
  rightAddition?: number | null;
  rightPrism?: number | null;
  rightBase?: string | null;
  // Left Eye
  leftSphere?: number | null;
  leftCylinder?: number | null;
  leftAxis?: number | null;
  leftAddition?: number | null;
  leftPrism?: number | null;
  leftBase?: string | null;
  frameType?: string | null;
  lensType?: string | null;
  specialNotes?: string | null;
  createdAt: Date;
  // Backward compatibility for older components
  rightEye?: {
    sphere?: number | null;
    cylinder?: number | null;
    axis?: number | null;
    addition?: number | null;
    prism?: number | null;
    base?: string | null;
  };
  leftEye?: {
    sphere?: number | null;
    cylinder?: number | null;
    axis?: number | null;
    addition?: number | null;
    prism?: number | null;
    base?: string | null;
  };
}

// Medical Exams
export interface Exam {
  id: string;
  consultationId: string;
  type: string;
  description: string;
  cost: number;
  status: "ordered" | "completed" | "paid";
  createdAt: Date;
}

// Payment and Receipts (Enhanced)
export interface Payment {
  id: string;
  patientId: string;
  amount: number;
  amountPaid: number;
  remainingAmount: number;
  type: "consultation" | "exam" | "glasses" | "external_prescription";
  status: "pending" | "partial" | "completed";
  receiptUrl?: string;
  paymentDate?: Date;
  // Integration fields
  prospectId?: string; // Link to original prospect if applicable
  salesRepId?: string; // Sales rep who should get credit
  revenueAttributions?: RevenueAttribution[]; // Multiple attribution records
  acquisitionSource?: string; // How this payment was acquired
  isAttributed: boolean; // Whether revenue has been attributed
  conversionId?: string; // Link to prospect conversion
  createdAt: Date;
}

// Insurance Claims and Proforma
export interface InsuranceClaim {
  id: string;
  patientId: string;
  consultationId: string;
  proformaUrl: string;
  coverageAmount: number;
  approvalNumber?: string;
  status: "submitted" | "approved" | "rejected" | "processing";
  submittedDate?: Date;
  processedDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Lens Orders and Tracking
export interface LensOrder {
  id: string;
  prescriptionId: string;
  supplierId: string;
  orderDate: Date;
  expectedDelivery?: Date;
  receivedDate?: Date;
  cost: number;
  status:
    | "ordered"
    | "in_production"
    | "shipped"
    | "received"
    | "verified"
    | "mounted"
    | "ready";
  trackingNumber?: string;
  notes?: string;
  technicianId?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Suppliers
export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  specialties: string[];
  isActive: boolean;
}

// Dashboard Statistics
export interface DashboardStats {
  todayAppointments: number;
  pendingConsultations: number;
  awaitingPayment: number;
  ordersInProgress: number;
  readyForPickup: number;
  monthlyRevenue: number;
  insuranceClaims: number;
}

// API Response Types
export interface LoginResponse {
  user: User;
  token: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface DemoResponse {
  message: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

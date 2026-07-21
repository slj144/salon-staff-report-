export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER';
}

export type PaymentType = 'PAYE' | 'SELF_EMPLOYED';

export interface StaffMember {
  id: string;
  fullName: string;
  roleTitle: string;
  paymentType: PaymentType;
  startDate: string;
  endDate: string | null;
  adminNotes: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StaffInput {
  fullName: string;
  roleTitle: string;
  paymentType: PaymentType;
  startDate: string;
  endDate?: string;
  adminNotes?: string;
}

export interface AttendanceWeights {
  worked: number;
  sick: number;
  holiday: number;
  training: number;
  unpaid: number;
  late: number;
  awol: number;
}

export interface AttendanceStatus {
  code: string;
  label: string;
  description: string;
  weights: AttendanceWeights;
  requiresComment: boolean;
  requiresLateMinutes: boolean;
}

export interface AttendanceDay {
  id: string;
  date: string;
  statusCode: string | null;
  comment: string;
  lateMinutes: number | null;
  updatedAt: string | null;
}

export interface WeeklyStaffRecord {
  id: string;
  staffMemberId: string;
  fullName: string;
  roleTitle: string;
  paymentType: PaymentType;
  isTemporaryAddition: boolean;
  weeklyComment: string;
  days: AttendanceDay[];
  totals: AttendanceWeights;
}

export interface AttendanceWeek {
  id: string;
  weekStart: string;
  weekEnding: string;
  state: 'DRAFT' | 'READY_FOR_REVIEW' | 'CLOSED' | 'SENT';
  calculationVersion: number;
  closureVersion: number;
  closedAt: string | null;
  closedByName: string;
  lastReopenedAt: string | null;
  lastReopenedByName: string;
  lastReopenReason: string;
  staff: WeeklyStaffRecord[];
  progress: { completed: number; total: number };
  updatedAt: string;
}

export type ReviewIssueType = 'MISSING_STATUS' | 'MISSING_COMMENT' | 'MISSING_LATE_DETAILS' | 'INVALID_STRUCTURE' | 'UNKNOWN_STATUS' | 'NO_STAFF';

export interface ReviewIssue {
  type: ReviewIssueType;
  weeklyStaffId?: string;
  staffName?: string;
  date?: string;
  statusCode?: string;
  message: string;
}

export interface AttendanceValidation {
  valid: boolean;
  issues: ReviewIssue[];
  counts: { missing: number; needsDetails: number; exceptions: number };
}

export interface AttendanceWeekVersion {
  id: string;
  versionNumber: number;
  createdAt: string;
  createdByName: string;
}

export interface PayrollReport {
  id: string;
  weekId: string;
  weekStart: string;
  weekEnding: string;
  versionNumber: number;
  status: 'GENERATING' | 'READY' | 'FAILED';
  pdfHash: string;
  excelHash: string;
  pdfSize: number;
  excelSize: number;
  generatedByName: string;
  generatedAt: string | null;
  createdAt: string;
}

export interface AppSettings {
  salonName: string;
  accountantEmail: string;
  defaultCcEmails: string[];
  emailSubjectTemplate: string;
  emailBodyTemplate: string;
  emailProvider: 'LOCAL_PREVIEW' | 'SMTP';
  emailFrom: string;
  updatedAt: string;
}

export interface EmailAttachmentSummary { filename: string; size: number; hash: string }
export interface EmailPreview {
  to: string;
  cc: string[];
  subject: string;
  body: string;
  from: string;
  provider: 'LOCAL_PREVIEW' | 'SMTP';
  attachments: EmailAttachmentSummary[];
}

export interface EmailDelivery {
  id: string;
  reportId: string;
  to: string;
  cc: string[];
  subject: string;
  attachments: EmailAttachmentSummary[];
  provider: 'LOCAL_PREVIEW' | 'SMTP';
  providerMessageId: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  errorMessage: string;
  sentByName: string;
  sentAt: string | null;
  createdAt: string;
}

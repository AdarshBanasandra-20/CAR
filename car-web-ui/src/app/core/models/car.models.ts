export type CarRole = 'Car.Initiator' | 'Car.Owner' | 'Car.Approver';

export type CarStatus =
  | 'Draft'
  | 'Open'
  | 'Containment'
  | 'RootCauseAnalysis'
  | 'CorrectiveAction'
  | 'Verification'
  | 'Closed'
  | 'Cancelled';

export type CarSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export type CarSource =
  | 'Internal Audit'
  | 'Customer Complaint'
  | 'Production Nonconformance'
  | 'Supplier';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  roles: CarRole[];
}

export interface CarAttachment {
  id: string;
  carId: string;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedById: string;
  uploadedByName: string;
  uploadedAtUtc: string;
}

export interface CarHistoryEntry {
  id: number;
  carId: string;
  timestampUtc: string;
  actorUserId: string;
  actorName: string;
  action: string;
  fromStatus?: CarStatus;
  toStatus?: CarStatus;
  fieldName?: string;
  oldValue?: string;
  newValue?: string;
  comment?: string;
}

export interface CorrectiveAction {
  id: string;
  number: string;
  title: string;
  description: string;
  source: CarSource;
  severity: CarSeverity;
  plant: string;
  line?: string;
  partNumber?: string;
  status: CarStatus;
  initiatorId: string;
  initiatorName: string;
  ownerId?: string;
  ownerName?: string;
  approverId?: string;
  approverName?: string;
  dueDate?: string; // YYYY-MM-DD
  createdAtUtc: string;
  closedAtUtc?: string;
  containmentAction?: string;
  rootCause?: string;
  correctiveActionPlan?: string;
  verificationNotes?: string;
  cancellationComment?: string;
  rowVersion: string;
  attachments: CarAttachment[];
  history: CarHistoryEntry[];
}

export interface CarSummary {
  totalOpen: number;
  overdueCount: number;
  byStatus: Record<CarStatus, number>;
  bySeverity: Record<CarSeverity, number>;
}

export interface CreateCarRequest {
  title: string;
  description: string;
  source: CarSource;
  severity: CarSeverity;
  plant: string;
  line?: string;
  partNumber?: string;
  ownerId?: string;
  approverId?: string;
  dueDate?: string;
}

export interface UpdateCarRequest {
  title?: string;
  description?: string;
  source?: CarSource;
  severity?: CarSeverity;
  plant?: string;
  line?: string;
  partNumber?: string;
  ownerId?: string;
  approverId?: string;
  dueDate?: string;
  containmentAction?: string;
  rootCause?: string;
  correctiveActionPlan?: string;
  verificationNotes?: string;
  rowVersion: string;
}

export interface TransitionRequest {
  toStatus: CarStatus;
  comment?: string;
  rowVersion: string;
}

export interface AllowedTransition {
  id: string;
  toStatus: CarStatus;
  label: string;
  requiresComment: boolean;
  isDanger?: boolean;
  isWarning?: boolean;
}

export const ALLOWED_FILE_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.heic', '.pdf', '.docx', '.xlsx', '.pptx', '.txt', '.csv'
];

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_ATTACHMENTS_PER_CAR = 20;

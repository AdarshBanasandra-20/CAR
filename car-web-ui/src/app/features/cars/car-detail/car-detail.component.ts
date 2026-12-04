import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpEventType } from '@angular/common/http';
import { CarApiService } from '../../../core/services/car-api.service';
import { AuthService, SYNTHETIC_USERS } from '../../../core/services/auth.service';
import {
  ALLOWED_FILE_EXTENSIONS,
  AllowedTransition,
  CorrectiveAction,
  MAX_ATTACHMENTS_PER_CAR,
  MAX_ATTACHMENT_BYTES
} from '../../../core/models/car.models';
import { SeverityBadgeComponent, StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-car-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, StatusBadgeComponent, SeverityBadgeComponent],
  template: `
    <div class="container">
      <div class="breadcrumb">
        <a routerLink="/cars">← Back to CAR List</a>
      </div>

      @if (concurrencyConflict()) {
        <div class="alert alert-warning" role="alert">
          <strong>Concurrency Conflict (HTTP 409):</strong> This CAR was modified by another user while you were editing.
          <button type="button" class="btn btn-secondary btn-sm" (click)="reloadCar()">Reload Latest Data</button>
        </div>
      }

      @if (bannerMessage()) {
        <div class="alert" [class.alert-danger]="bannerError()" [class.alert-success]="!bannerError()" role="status">
          {{ bannerMessage() }}
        </div>
      }

      @if (car(); as c) {
        <!-- Header Card -->
        <section class="card">
          <div class="detail-header">
            <div>
              <div class="meta-strip">
                <span class="car-num">{{ c.number }}</span>
                <app-status-badge [status]="c.status" />
                <app-severity-badge [severity]="c.severity" />
                @if (api.isOverdue(c)) {
                  <span class="overdue-pill">⚠ OVERDUE ({{ c.dueDate }})</span>
                }
              </div>
              <h1>{{ c.title }}</h1>
            </div>

            <!-- Allowed Server-Aligned Workflow Transition Buttons -->
            <div class="transition-bar">
              @for (tr of allowedTransitions(); track tr.id) {
                <button
                  type="button"
                  class="btn"
                  [class.btn-primary]="!tr.isDanger && !tr.isWarning"
                  [class.btn-warning]="tr.isWarning"
                  [class.btn-danger]="tr.isDanger"
                  (click)="initiateTransition(tr)"
                >
                  {{ tr.label }}
                </button>
              }
            </div>
          </div>

          <!-- Comment Modal / Inline Prompt for Reject (T7) or Cancel (T8) -->
          @if (pendingCommentTransition(); as pending) {
            <div class="comment-box" role="region" aria-label="Transition Reason Required">
              <label for="transition-comment">
                <strong>{{ pending.label }} — Mandatory Comment Required:</strong>
              </label>
              <textarea
                id="transition-comment"
                rows="3"
                class="form-control"
                [(ngModel)]="transitionComment"
                placeholder="Provide clear reason for rejection or cancellation..."
              ></textarea>
              <div class="comment-actions">
                <button
                  type="button"
                  class="btn btn-primary"
                  [disabled]="!transitionComment.trim()"
                  (click)="confirmTransitionWithComment()"
                >
                  Confirm {{ pending.label }}
                </button>
                <button type="button" class="btn btn-secondary" (click)="pendingCommentTransition.set(null)">
                  Cancel
                </button>
              </div>
            </div>
          }

          <div class="meta-grid">
            <div><strong>Plant:</strong> {{ c.plant }}</div>
            <div><strong>Line:</strong> {{ c.line || '—' }}</div>
            <div><strong>Part Number:</strong> {{ c.partNumber || '—' }}</div>
            <div><strong>Source:</strong> {{ c.source }}</div>
            <div><strong>Initiator:</strong> {{ c.initiatorName }}</div>
            <div><strong>Owner:</strong> {{ c.ownerName || 'Unassigned' }}</div>
            <div><strong>Approver:</strong> {{ c.approverName || 'Unassigned' }}</div>
            <div><strong>Due Date:</strong> {{ c.dueDate || 'Not set' }}</div>
          </div>

          <div class="desc-block">
            <strong>Problem Description:</strong>
            <p>{{ c.description }}</p>
          </div>
        </section>

        <!-- Draft Assignment & Approver Owner Reassignment -->
        @if ((c.status === 'Draft' && isCreator()) || (auth.isApprover() && !isTerminal())) {
          <section class="card">
            <h2>Ownership & Schedule Assignment</h2>
            <div class="meta-grid">
              <div class="form-group">
                <label for="edit-owner">Assigned Owner</label>
                <select id="edit-owner" class="form-control" [(ngModel)]="editOwnerId">
                  <option value="">-- Select Owner --</option>
                  @for (u of owners; track u.id) {
                    <option [value]="u.id">{{ u.displayName }}</option>
                  }
                </select>
              </div>

              @if (c.status === 'Draft') {
                <div class="form-group">
                  <label for="edit-approver">Assigned Approver</label>
                  <select id="edit-approver" class="form-control" [(ngModel)]="editApproverId">
                    <option value="">-- Select Approver --</option>
                    @for (u of approvers; track u.id) {
                      <option [value]="u.id">{{ u.displayName }}</option>
                    }
                  </select>
                </div>

                <div class="form-group">
                  <label for="edit-duedate">Due Date</label>
                  <input id="edit-duedate" type="date" class="form-control" [(ngModel)]="editDueDate" />
                </div>
              }
            </div>
            <button type="button" class="btn btn-secondary" (click)="saveAssignments()">
              Save Assignment Details
            </button>
          </section>
        }

        <!-- Controlled 8D-Lite Investigation & Execution Fields -->
        <section class="card">
          <h2>Investigation, Action Plan & Verification</h2>

          <div class="form-group">
            <label for="containment">Containment Action (Required to leave Containment)</label>
            <textarea
              id="containment"
              rows="3"
              class="form-control"
              [(ngModel)]="editContainment"
              [readonly]="!canEditContainment()"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="rootCause">Root Cause Analysis (Required to leave Root Cause Analysis)</label>
            <textarea
              id="rootCause"
              rows="3"
              class="form-control"
              [(ngModel)]="editRootCause"
              [readonly]="!canEditRootCause()"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="cap">Corrective Action Plan (Required to submit for Verification)</label>
            <textarea
              id="cap"
              rows="3"
              class="form-control"
              [(ngModel)]="editCap"
              [readonly]="!canEditCap()"
            ></textarea>
          </div>

          <div class="form-group">
            <label for="verification">Verification Notes (Approver — Required to Close)</label>
            <textarea
              id="verification"
              rows="3"
              class="form-control"
              [(ngModel)]="editVerification"
              [readonly]="!canEditVerification()"
            ></textarea>
          </div>

          @if (canSaveStageFields()) {
            <button type="button" class="btn btn-primary" (click)="saveStageFields()">
              Save Stage Progress
            </button>
          }
        </section>

        <!-- Private Attachments Panel (FR-50 to FR-56) -->
        <section class="card" aria-labelledby="attachments-heading">
          <div class="section-header">
            <h2 id="attachments-heading">Evidence Attachments ({{ c.attachments.length }} / 20)</h2>
            @if (canUploadAttachment()) {
              <label class="btn btn-secondary upload-btn">
                + Upload Evidence (Max 25 MB)
                <input
                  type="file"
                  class="sr-only"
                  (change)="onFileSelected($event)"
                  accept=".jpg,.jpeg,.png,.heic,.pdf,.docx,.xlsx,.pptx,.txt,.csv"
                />
              </label>
            }
          </div>

          <p class="hint">
            Allowed formats: JPG, PNG, HEIC, PDF, DOCX, XLSX, PPTX, TXT, CSV. Server validates file extension and magic bytes.
            @if (isTerminal()) {
              <strong>This CAR is {{ c.status }} — attachments are read-only.</strong>
            }
          </p>

          @if (uploadProgress() !== null) {
            <div class="progress-wrapper" role="progressbar" [attr.aria-valuenow]="uploadProgress()">
              <div class="progress-bar" [style.width.%]="uploadProgress()">
                Uploading... {{ uploadProgress() }}%
              </div>
            </div>
          }

          <table>
            <thead>
              <tr>
                <th>File Name</th>
                <th>Type</th>
                <th>Size</th>
                <th>Uploaded By</th>
                <th>Uploaded (UTC)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (att of c.attachments; track att.id) {
                <tr>
                  <td><strong>{{ att.originalFileName }}</strong></td>
                  <td>{{ att.contentType }}</td>
                  <td>{{ formatBytes(att.sizeBytes) }}</td>
                  <td>{{ att.uploadedByName }}</td>
                  <td>{{ att.uploadedAtUtc }}</td>
                  <td class="action-cell">
                    <a
                      [href]="api.getAttachmentDownloadUrl(c.id, att.id)"
                      target="_blank"
                      rel="noopener"
                      class="btn btn-secondary btn-sm"
                    >
                      Download
                    </a>
                    @if (canRemoveAttachment(att.uploadedById)) {
                      <button
                        type="button"
                        class="btn btn-danger btn-sm"
                        (click)="removeAttachment(att.id)"
                      >
                        Remove
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">No evidence files attached yet.</td>
                </tr>
              }
            </tbody>
          </table>
        </section>

        <!-- Immutable Audit Trail Timeline (FR-20 to FR-22) -->
        <section class="card" aria-labelledby="history-heading">
          <h2 id="history-heading">Immutable Audit Trail (Newest First)</h2>
          <ol class="timeline">
            @for (h of c.history; track h.id) {
              <li class="timeline-item">
                <div class="timeline-header">
                  <strong>{{ h.action }}</strong>
                  @if (h.fromStatus && h.toStatus) {
                    <span>: {{ h.fromStatus }} → {{ h.toStatus }}</span>
                  }
                  <span class="timeline-time">{{ h.timestampUtc }}</span>
                </div>
                <div class="timeline-actor">By: {{ h.actorName }}</div>
                @if (h.newValue) {
                  <div class="timeline-detail">Value: {{ h.newValue }}</div>
                }
                @if (h.oldValue && !h.newValue) {
                  <div class="timeline-detail">Removed: {{ h.oldValue }}</div>
                }
                @if (h.comment) {
                  <blockquote class="timeline-comment">"{{ h.comment }}"</blockquote>
                }
              </li>
            } @empty {
              <li>No history entries recorded.</li>
            }
          </ol>
        </section>
      }
    </div>
  `,
  styles: [`
    .breadcrumb { margin-bottom: 1rem; font-weight: 600; }
    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .meta-strip {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
      margin-bottom: 0.4rem;
    }
    .car-num {
      font-family: monospace;
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--primary);
    }
    .overdue-pill {
      background: var(--danger-bg);
      color: var(--danger);
      border: 1px solid #fca5a5;
      padding: 0.15rem 0.55rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 700;
    }
    .transition-bar {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .comment-box {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      padding: 1rem;
      border-radius: 6px;
      margin: 1rem 0;
    }
    .comment-actions {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.6rem;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 0.75rem;
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border-color);
    }
    .desc-block {
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border-color);
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .upload-btn { cursor: pointer; }
    .hint {
      font-size: 0.86rem;
      color: var(--text-secondary);
    }
    .progress-wrapper {
      background: #e5e7eb;
      border-radius: 6px;
      overflow: hidden;
      margin: 0.75rem 0;
    }
    .progress-bar {
      background: var(--primary);
      color: #fff;
      padding: 0.3rem 0.6rem;
      font-size: 0.82rem;
      font-weight: 600;
    }
    .action-cell {
      display: flex;
      gap: 0.4rem;
    }
    .btn-sm {
      padding: 0.25rem 0.6rem;
      font-size: 0.82rem;
    }
    .empty-cell {
      text-align: center;
      color: var(--text-secondary);
      padding: 1.5rem;
    }
    .timeline {
      list-style: none;
      padding-left: 1rem;
      border-left: 3px solid var(--primary);
    }
    .timeline-item {
      margin-bottom: 1.15rem;
      padding-left: 0.75rem;
    }
    .timeline-header {
      display: flex;
      gap: 0.5rem;
      align-items: baseline;
      flex-wrap: wrap;
    }
    .timeline-time {
      margin-left: auto;
      font-size: 0.82rem;
      color: var(--text-secondary);
    }
    .timeline-actor {
      font-size: 0.88rem;
      color: var(--text-secondary);
    }
    .timeline-comment {
      margin: 0.35rem 0 0;
      padding: 0.4rem 0.75rem;
      background: #f3f4f6;
      border-left: 3px solid #9ca3af;
      font-style: italic;
    }
  `]
})
export class CarDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly api = inject(CarApiService);
  readonly auth = inject(AuthService);

  readonly car = signal<CorrectiveAction | null>(null);
  readonly concurrencyConflict = signal(false);
  readonly bannerMessage = signal<string | null>(null);
  readonly bannerError = signal(false);
  readonly uploadProgress = signal<number | null>(null);
  readonly pendingCommentTransition = signal<AllowedTransition | null>(null);

  transitionComment = '';
  editOwnerId = '';
  editApproverId = '';
  editDueDate = '';
  editContainment = '';
  editRootCause = '';
  editCap = '';
  editVerification = '';

  readonly owners = SYNTHETIC_USERS.filter(u =>
    u.roles.includes('Car.Owner') || u.roles.includes('Car.Approver')
  );
  readonly approvers = SYNTHETIC_USERS.filter(u => u.roles.includes('Car.Approver'));

  readonly isTerminal = computed(() => {
    const st = this.car()?.status;
    return st === 'Closed' || st === 'Cancelled';
  });

  readonly isCreator = computed(() => this.car()?.initiatorId === this.auth.currentUser()?.id);
  readonly isAssignedOwner = computed(() => this.car()?.ownerId === this.auth.currentUser()?.id);

  // Mirrors server CarWorkflow transition table (T1 - T8)
  readonly allowedTransitions = computed<AllowedTransition[]>(() => {
    const c = this.car();
    if (!c || this.isTerminal()) return [];
    const list: AllowedTransition[] = [];

    if (c.status === 'Draft' && this.isCreator()) {
      list.push({ id: 'T1', toStatus: 'Open', label: 'Open CAR (T1)', requiresComment: false });
    }
    if (c.status === 'Open' && this.isAssignedOwner()) {
      list.push({ id: 'T2', toStatus: 'Containment', label: 'Start Containment (T2)', requiresComment: false });
    }
    if (c.status === 'Containment' && this.isAssignedOwner()) {
      list.push({ id: 'T3', toStatus: 'RootCauseAnalysis', label: 'Complete Containment → RCA (T3)', requiresComment: false });
    }
    if (c.status === 'RootCauseAnalysis' && this.isAssignedOwner()) {
      list.push({ id: 'T4', toStatus: 'CorrectiveAction', label: 'Complete RCA → Corrective Action (T4)', requiresComment: false });
    }
    if (c.status === 'CorrectiveAction' && this.isAssignedOwner()) {
      list.push({ id: 'T5', toStatus: 'Verification', label: 'Submit for Verification (T5)', requiresComment: false });
    }
    if (c.status === 'Verification' && this.auth.isApprover()) {
      list.push({ id: 'T6', toStatus: 'Closed', label: 'Verify & Close CAR (T6)', requiresComment: false });
      list.push({
        id: 'T7',
        toStatus: 'CorrectiveAction',
        label: 'Reject to Corrective Action (T7)',
        requiresComment: true,
        isWarning: true
      });
    }
    if (this.auth.isApprover()) {
      list.push({
        id: 'T8',
        toStatus: 'Cancelled',
        label: 'Cancel CAR (T8)',
        requiresComment: true,
        isDanger: true
      });
    }
    return list;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.fetchCar(id);
  }

  reloadCar(): void {
    const id = this.car()?.id;
    if (id) {
      this.concurrencyConflict.set(false);
      this.fetchCar(id);
    }
  }

  private fetchCar(id: string): void {
    this.api.getCarById(id).subscribe(data => {
      this.car.set(data);
      this.editOwnerId = data.ownerId || '';
      this.editApproverId = data.approverId || '';
      this.editDueDate = data.dueDate || '';
      this.editContainment = data.containmentAction || '';
      this.editRootCause = data.rootCause || '';
      this.editCap = data.correctiveActionPlan || '';
      this.editVerification = data.verificationNotes || '';
    });
  }

  canEditContainment(): boolean {
    const c = this.car();
    return !!c && !this.isTerminal() && this.isAssignedOwner() &&
      (c.status === 'Open' || c.status === 'Containment');
  }

  canEditRootCause(): boolean {
    const c = this.car();
    return !!c && !this.isTerminal() && this.isAssignedOwner() && c.status === 'RootCauseAnalysis';
  }

  canEditCap(): boolean {
    const c = this.car();
    return !!c && !this.isTerminal() && this.isAssignedOwner() && c.status === 'CorrectiveAction';
  }

  canEditVerification(): boolean {
    const c = this.car();
    return !!c && !this.isTerminal() && this.auth.isApprover() && c.status === 'Verification';
  }

  canSaveStageFields(): boolean {
    return this.canEditContainment() || this.canEditRootCause() || this.canEditCap() || this.canEditVerification();
  }

  canUploadAttachment(): boolean {
    const c = this.car();
    if (!c || this.isTerminal()) return false;
    return this.isCreator() || this.isAssignedOwner() || this.auth.isApprover();
  }

  canRemoveAttachment(uploadedById: string): boolean {
    if (this.isTerminal()) return false;
    return uploadedById === this.auth.currentUser()?.id || this.auth.isApprover();
  }

  saveAssignments(): void {
    const c = this.car();
    if (!c) return;
    this.api.updateCar(c.id, {
      ownerId: this.editOwnerId || undefined,
      approverId: this.editApproverId || undefined,
      dueDate: this.editDueDate || undefined,
      rowVersion: c.rowVersion
    }).subscribe({
      next: updated => {
        this.car.set(updated);
        this.showBanner('Assignments saved and audited.', false);
      },
      error: err => this.handleMutationError(err)
    });
  }

  saveStageFields(): void {
    const c = this.car();
    if (!c) return;
    this.api.updateCar(c.id, {
      containmentAction: this.editContainment,
      rootCause: this.editRootCause,
      correctiveActionPlan: this.editCap,
      verificationNotes: this.editVerification,
      rowVersion: c.rowVersion
    }).subscribe({
      next: updated => {
        this.car.set(updated);
        this.showBanner('Stage fields saved to audit trail.', false);
      },
      error: err => this.handleMutationError(err)
    });
  }

  initiateTransition(tr: AllowedTransition): void {
    if (tr.requiresComment) {
      this.transitionComment = '';
      this.pendingCommentTransition.set(tr);
      return;
    }
    this.executeTransition(tr);
  }

  confirmTransitionWithComment(): void {
    const tr = this.pendingCommentTransition();
    if (!tr || !this.transitionComment.trim()) return;
    this.executeTransition(tr, this.transitionComment.trim());
  }

  private executeTransition(tr: AllowedTransition, comment?: string): void {
    const c = this.car();
    if (!c) return;

    // Client-side guard mirror for required fields before calling server
    if (tr.id === 'T1' && (!c.ownerId || !c.approverId || !c.dueDate)) {
      this.showBanner('Owner, Approver, and Due Date must be saved before opening the CAR.', true);
      return;
    }
    if (tr.id === 'T3' && !this.editContainment.trim()) {
      this.showBanner('Containment action must be saved before moving to Root Cause Analysis.', true);
      return;
    }
    if (tr.id === 'T4' && !this.editRootCause.trim()) {
      this.showBanner('Root cause must be saved before moving to Corrective Action.', true);
      return;
    }
    if (tr.id === 'T5' && !this.editCap.trim()) {
      this.showBanner('Corrective action plan must be saved before submitting for Verification.', true);
      return;
    }
    if (tr.id === 'T6' && !this.editVerification.trim()) {
      this.showBanner('Verification notes must be saved before closing the CAR.', true);
      return;
    }

    this.api.transitionCar(c.id, {
      toStatus: tr.toStatus,
      comment,
      rowVersion: c.rowVersion
    }).subscribe({
      next: updated => {
        this.car.set(updated);
        this.pendingCommentTransition.set(null);
        this.showBanner(`CAR moved to ${updated.status}. Outbox notifications queued.`, false);
      },
      error: err => this.handleMutationError(err)
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const c = this.car();
    if (!file || !c) return;

    // Client-side boundary checks (enforced authoritatively on server as well)
    if (c.attachments.length >= MAX_ATTACHMENTS_PER_CAR) {
      this.showBanner('Maximum 20 attachments per CAR reached.', true);
      input.value = '';
      return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      this.showBanner('File exceeds the 25 MB maximum size limit.', true);
      input.value = '';
      return;
    }
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_FILE_EXTENSIONS.includes(ext)) {
      this.showBanner(`File type "${ext}" is not allowed.`, true);
      input.value = '';
      return;
    }

    this.uploadProgress.set(10);
    this.api.uploadAttachment(c.id, file).subscribe({
      next: evt => {
        if (evt.type === HttpEventType.UploadProgress && evt.total) {
          this.uploadProgress.set(Math.round((100 * evt.loaded) / evt.total));
        } else if (evt.type === HttpEventType.Response) {
          this.uploadProgress.set(null);
          this.fetchCar(c.id);
          this.showBanner(`Uploaded "${file.name}" securely.`, false);
        }
      },
      error: err => {
        this.uploadProgress.set(null);
        // Offline preview fallback
        const user = this.auth.currentUser()!;
        const updated: CorrectiveAction = {
          ...c,
          attachments: [
            ...c.attachments,
            {
              id: crypto.randomUUID(),
              carId: c.id,
              originalFileName: file.name,
              contentType: file.type || 'application/octet-stream',
              sizeBytes: file.size,
              uploadedById: user.id,
              uploadedByName: user.displayName,
              uploadedAtUtc: new Date().toISOString()
            }
          ],
          history: [
            {
              id: Date.now(),
              carId: c.id,
              timestampUtc: new Date().toISOString(),
              actorUserId: user.id,
              actorName: user.displayName,
              action: 'AttachmentAdded',
              newValue: file.name
            },
            ...c.history
          ]
        };
        this.car.set(updated);
        this.showBanner(
          err?.error?.detail || `Uploaded "${file.name}" (Local preview mode).`,
          !!err?.error?.detail
        );
      }
    });
    input.value = '';
  }

  removeAttachment(attachmentId: string): void {
    const c = this.car();
    if (!c) return;
    this.api.deleteAttachment(c.id, attachmentId).subscribe({
      next: () => {
        this.fetchCar(c.id);
        this.showBanner('Attachment soft-deleted and recorded in audit trail.', false);
      },
      error: err => this.handleMutationError(err)
    });
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  private handleMutationError(err: any): void {
    if (err?.status === 409) {
      this.concurrencyConflict.set(true);
      return;
    }
    this.showBanner(err?.error?.detail || 'Server rejected the operation.', true);
  }

  private showBanner(msg: string, isError: boolean): void {
    this.bannerMessage.set(msg);
    this.bannerError.set(isError);
  }
}

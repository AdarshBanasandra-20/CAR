import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, catchError, of, throwError } from 'rxjs';
import {
  CarAttachment,
  CarSeverity,
  CarStatus,
  CarSummary,
  CorrectiveAction,
  CreateCarRequest,
  TransitionRequest,
  UpdateCarRequest
} from '../models/car.models';
import { environment } from '../../../environments/environment';
import { AuthService, SYNTHETIC_USERS } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CarApiService {
  private readonly baseUrl = `${environment.apiBaseUrl}/cars`;

  // In-memory synthetic store fallback when running UI standalone without backend
  private mockCars: CorrectiveAction[] = [
    {
      id: 'c0000001-0000-0000-0000-000000000001',
      number: 'CAR-2026-0005',
      title: 'Fixture alignment drift on Assembly B',
      description: 'A fixture position shifted between routine checks causing dimensional variance.',
      source: 'Production Nonconformance',
      severity: 'High',
      plant: 'Acme Rockets - Plant 1',
      line: 'Assembly B',
      partNumber: 'AR-1005',
      status: 'CorrectiveAction',
      initiatorId: '11111111-1111-1111-1111-111111111111',
      initiatorName: 'Alex Rivera (Initiator)',
      ownerId: '22222222-2222-2222-2222-222222222222',
      ownerName: 'Samira Patel (Owner)',
      approverId: '33333333-3333-3333-3333-333333333333',
      approverName: 'Jordan Chen (Approver)',
      dueDate: '2026-12-01', // Overdue relative to Dec 4, 2026
      createdAtUtc: '2026-10-12T09:15:00Z',
      containmentAction: 'Isolated the affected work and checked the fixture.',
      rootCause: 'A locating pin had loosened during repeated use.',
      correctiveActionPlan: 'Replace the locating pin with a locking taper pin and add weekly torque check.',
      rowVersion: 'v1',
      attachments: [
        {
          id: 'a0000001-0000-0000-0000-000000000001',
          carId: 'c0000001-0000-0000-0000-000000000001',
          originalFileName: 'fixture-pin-inspection.pdf',
          contentType: 'application/pdf',
          sizeBytes: 425984,
          uploadedById: '22222222-2222-2222-2222-222222222222',
          uploadedByName: 'Samira Patel (Owner)',
          uploadedAtUtc: '2026-10-14T11:20:00Z'
        }
      ],
      history: [
        {
          id: 3,
          carId: 'c0000001-0000-0000-0000-000000000001',
          timestampUtc: '2026-10-15T14:00:00Z',
          actorUserId: '22222222-2222-2222-2222-222222222222',
          actorName: 'Samira Patel (Owner)',
          action: 'Transitioned',
          fromStatus: 'RootCauseAnalysis',
          toStatus: 'CorrectiveAction'
        },
        {
          id: 2,
          carId: 'c0000001-0000-0000-0000-000000000001',
          timestampUtc: '2026-10-14T11:20:00Z',
          actorUserId: '22222222-2222-2222-2222-222222222222',
          actorName: 'Samira Patel (Owner)',
          action: 'AttachmentAdded',
          newValue: 'fixture-pin-inspection.pdf'
        },
        {
          id: 1,
          carId: 'c0000001-0000-0000-0000-000000000001',
          timestampUtc: '2026-10-12T09:15:00Z',
          actorUserId: '11111111-1111-1111-1111-111111111111',
          actorName: 'Alex Rivera (Initiator)',
          action: 'SeedImported',
          toStatus: 'Open'
        }
      ]
    },
    {
      id: 'c0000002-0000-0000-0000-000000000002',
      number: 'CAR-2026-0020',
      title: 'Weld porosity on frame batch AR-1042',
      description: 'Visual and ultrasonic checks identified surface porosity on 6 frame sub-assemblies.',
      source: 'Production Nonconformance',
      severity: 'Critical',
      plant: 'Acme Rockets - Plant 1',
      line: 'Weld Cell 3',
      partNumber: 'AR-1042',
      status: 'Open',
      initiatorId: '11111111-1111-1111-1111-111111111111',
      initiatorName: 'Alex Rivera (Initiator)',
      ownerId: '22222222-2222-2222-2222-222222222222',
      ownerName: 'Samira Patel (Owner)',
      approverId: '33333333-3333-3333-3333-333333333333',
      approverName: 'Jordan Chen (Approver)',
      dueDate: '2026-12-10',
      createdAtUtc: '2026-12-03T08:30:00Z',
      rowVersion: 'v1',
      attachments: [],
      history: [
        {
          id: 10,
          carId: 'c0000002-0000-0000-0000-000000000002',
          timestampUtc: '2026-12-03T08:30:00Z',
          actorUserId: '11111111-1111-1111-1111-111111111111',
          actorName: 'Alex Rivera (Initiator)',
          action: 'Transitioned',
          fromStatus: 'Draft',
          toStatus: 'Open'
        }
      ]
    },
    {
      id: 'c0000003-0000-0000-0000-000000000003',
      number: 'CAR-2026-0001',
      title: 'Torque check out of range',
      description: 'Final audit found low torque readings on a sample assembly.',
      source: 'Internal Audit',
      severity: 'High',
      plant: 'Acme Rockets - Plant 1',
      line: 'Assembly A',
      partNumber: 'AR-1001',
      status: 'Closed',
      initiatorId: '11111111-1111-1111-1111-111111111111',
      initiatorName: 'Alex Rivera (Initiator)',
      ownerId: '22222222-2222-2222-2222-222222222222',
      ownerName: 'Samira Patel (Owner)',
      approverId: '33333333-3333-3333-3333-333333333333',
      approverName: 'Jordan Chen (Approver)',
      dueDate: '2026-09-20',
      createdAtUtc: '2026-09-01T09:00:00Z',
      closedAtUtc: '2026-09-17T15:00:00Z',
      containmentAction: 'Quarantined the affected assemblies.',
      rootCause: 'The torque tool calibration had drifted.',
      correctiveActionPlan: 'Recalibrated the tool and added a weekly check.',
      verificationNotes: 'Three follow-up checks met the target.',
      rowVersion: 'v4',
      attachments: [],
      history: []
    }
  ];

  constructor(private http: HttpClient, private auth: AuthService) {}

  getSummary(): Observable<CarSummary> {
    return this.http.get<CarSummary>(`${this.baseUrl}/summary`).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        return of(this.computeMockSummary());
      })
    );
  }

  getCars(filters: {
    status?: string;
    severity?: string;
    plant?: string;
    overdue?: boolean;
    search?: string;
    sortBy?: 'dueDate' | 'createdAt';
  }): Observable<CorrectiveAction[]> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.severity) params = params.set('severity', filters.severity);
    if (filters.plant) params = params.set('plant', filters.plant);
    if (filters.overdue) params = params.set('overdue', 'true');
    if (filters.search) params = params.set('search', filters.search);
    if (filters.sortBy) params = params.set('sortBy', filters.sortBy);

    return this.http.get<CorrectiveAction[]>(this.baseUrl, { params }).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        let list = [...this.mockCars];
        if (filters.status) list = list.filter(c => c.status === filters.status);
        if (filters.severity) list = list.filter(c => c.severity === filters.severity);
        if (filters.plant) list = list.filter(c => c.plant.toLowerCase().includes(filters.plant!.toLowerCase()));
        if (filters.overdue) list = list.filter(c => this.isOverdue(c));
        if (filters.search) {
          const q = filters.search.toLowerCase();
          list = list.filter(c =>
            c.number.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            (c.partNumber?.toLowerCase().includes(q) ?? false)
          );
        }
        return of(list);
      })
    );
  }

  getCarById(id: string): Observable<CorrectiveAction> {
    return this.http.get<CorrectiveAction>(`${this.baseUrl}/${id}`).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        const found = this.mockCars.find(c => c.id === id);
        return found ? of({ ...found }) : throwError(() => new Error('CAR not found'));
      })
    );
  }

  createCar(req: CreateCarRequest, idempotencyKey: string): Observable<CorrectiveAction> {
    const headers = new HttpHeaders({ 'Idempotency-Key': idempotencyKey });
    return this.http.post<CorrectiveAction>(this.baseUrl, req, { headers }).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        const user = this.auth.currentUser()!;
        const nextNum = `CAR-2026-00${21 + this.mockCars.length}`;
        const owner = SYNTHETIC_USERS.find(u => u.id === req.ownerId);
        const approver = SYNTHETIC_USERS.find(u => u.id === req.approverId);
        const created: CorrectiveAction = {
          id: crypto.randomUUID(),
          number: nextNum,
          title: req.title,
          description: req.description,
          source: req.source,
          severity: req.severity,
          plant: req.plant,
          line: req.line,
          partNumber: req.partNumber,
          status: 'Draft',
          initiatorId: user.id,
          initiatorName: user.displayName,
          ownerId: owner?.id,
          ownerName: owner?.displayName,
          approverId: approver?.id,
          approverName: approver?.displayName,
          dueDate: req.dueDate,
          createdAtUtc: new Date().toISOString(),
          rowVersion: 'v1',
          attachments: [],
          history: [
            {
              id: Date.now(),
              carId: '',
              timestampUtc: new Date().toISOString(),
              actorUserId: user.id,
              actorName: user.displayName,
              action: 'Created',
              toStatus: 'Draft'
            }
          ]
        };
        this.mockCars.unshift(created);
        return of(created);
      })
    );
  }

  updateCar(id: string, req: UpdateCarRequest): Observable<CorrectiveAction> {
    return this.http.put<CorrectiveAction>(`${this.baseUrl}/${id}`, req).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        const idx = this.mockCars.findIndex(c => c.id === id);
        if (idx === -1) return throwError(() => new Error('Not found'));
        const existing = this.mockCars[idx];
        const user = this.auth.currentUser()!;
        const owner = req.ownerId ? SYNTHETIC_USERS.find(u => u.id === req.ownerId) : undefined;
        const approver = req.approverId ? SYNTHETIC_USERS.find(u => u.id === req.approverId) : undefined;
        const updated: CorrectiveAction = {
          ...existing,
          ...req,
          ownerName: owner ? owner.displayName : existing.ownerName,
          approverName: approver ? approver.displayName : existing.approverName,
          rowVersion: `v${Date.now()}`,
          history: [
            {
              id: Date.now(),
              carId: id,
              timestampUtc: new Date().toISOString(),
              actorUserId: user.id,
              actorName: user.displayName,
              action: 'FieldUpdated',
              comment: 'Updated stage fields'
            },
            ...existing.history
          ]
        };
        this.mockCars[idx] = updated;
        return of(updated);
      })
    );
  }

  transitionCar(id: string, req: TransitionRequest): Observable<CorrectiveAction> {
    return this.http.post<CorrectiveAction>(`${this.baseUrl}/${id}/transitions`, req).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        const idx = this.mockCars.findIndex(c => c.id === id);
        if (idx === -1) return throwError(() => new Error('Not found'));
        const existing = this.mockCars[idx];
        const user = this.auth.currentUser()!;
        const updated: CorrectiveAction = {
          ...existing,
          status: req.toStatus,
          closedAtUtc: req.toStatus === 'Closed' ? new Date().toISOString() : existing.closedAtUtc,
          cancellationComment: req.toStatus === 'Cancelled' ? req.comment : existing.cancellationComment,
          rowVersion: `v${Date.now()}`,
          history: [
            {
              id: Date.now(),
              carId: id,
              timestampUtc: new Date().toISOString(),
              actorUserId: user.id,
              actorName: user.displayName,
              action: 'Transitioned',
              fromStatus: existing.status,
              toStatus: req.toStatus,
              comment: req.comment
            },
            ...existing.history
          ]
        };
        this.mockCars[idx] = updated;
        return of(updated);
      })
    );
  }

  uploadAttachment(carId: string, file: File): Observable<HttpEvent<CarAttachment>> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<CarAttachment>(`${this.baseUrl}/${carId}/attachments`, formData, {
      reportProgress: true,
      observe: 'events'
    });
  }

  getAttachmentDownloadUrl(carId: string, attachmentId: string): string {
    return `${this.baseUrl}/${carId}/attachments/${attachmentId}`;
  }

  deleteAttachment(carId: string, attachmentId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${carId}/attachments/${attachmentId}`).pipe(
      catchError(err => {
        if (!environment.useMockFallbackWhenOffline) return throwError(() => err);
        const car = this.mockCars.find(c => c.id === carId);
        const user = this.auth.currentUser()!;
        if (car) {
          const att = car.attachments.find(a => a.id === attachmentId);
          car.attachments = car.attachments.filter(a => a.id !== attachmentId);
          if (att) {
            car.history.unshift({
              id: Date.now(),
              carId,
              timestampUtc: new Date().toISOString(),
              actorUserId: user.id,
              actorName: user.displayName,
              action: 'AttachmentRemoved',
              oldValue: att.originalFileName
            });
          }
        }
        return of(void 0);
      })
    );
  }

  isOverdue(car: CorrectiveAction): boolean {
    if (!car.dueDate || car.status === 'Closed' || car.status === 'Cancelled') return false;
    const today = new Date().toISOString().slice(0, 10);
    return car.dueDate < today;
  }

  private computeMockSummary(): CarSummary {
    const byStatus: Record<CarStatus, number> = {
      Draft: 0, Open: 0, Containment: 0, RootCauseAnalysis: 0,
      CorrectiveAction: 0, Verification: 0, Closed: 0, Cancelled: 0
    };
    const bySeverity: Record<CarSeverity, number> = {
      Low: 0, Medium: 0, High: 0, Critical: 0
    };
    let totalOpen = 0;
    let overdueCount = 0;

    for (const c of this.mockCars) {
      byStatus[c.status]++;
      bySeverity[c.severity]++;
      if (c.status !== 'Closed' && c.status !== 'Cancelled') {
        totalOpen++;
      }
      if (this.isOverdue(c)) {
        overdueCount++;
      }
    }
    return { totalOpen, overdueCount, byStatus, bySeverity };
  }
}

import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CarApiService } from '../../../core/services/car-api.service';
import { SYNTHETIC_USERS } from '../../../core/services/auth.service';
import { CarSeverity, CarSource } from '../../../core/models/car.models';

@Component({
  selector: 'app-car-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container">
      <div class="header-row">
        <h1>Raise New Corrective Action Request</h1>
        <a routerLink="/cars" class="btn btn-secondary">Cancel</a>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="card" novalidate>
        <div class="form-group">
          <label for="title">Title <span aria-hidden="true">*</span> (max 200 chars)</label>
          <input id="title" type="text" class="form-control" formControlName="title" maxlength="200" required />
          @if (form.controls.title.touched && form.controls.title.invalid) {
            <div class="error-text">Title is required (1–200 characters).</div>
          }
        </div>

        <div class="form-group">
          <label for="description">Description <span aria-hidden="true">*</span> (max 4,000 chars)</label>
          <textarea id="description" rows="4" class="form-control" formControlName="description" maxlength="4000" required></textarea>
          @if (form.controls.description.touched && form.controls.description.invalid) {
            <div class="error-text">Description is required.</div>
          }
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label for="source">Source <span aria-hidden="true">*</span></label>
            <select id="source" class="form-control" formControlName="source">
              @for (src of sources; track src) {
                <option [value]="src">{{ src }}</option>
              }
            </select>
          </div>

          <div class="form-group">
            <label for="severity">Severity <span aria-hidden="true">*</span></label>
            <select id="severity" class="form-control" formControlName="severity">
              @for (sev of severities; track sev) {
                <option [value]="sev">{{ sev }}</option>
              }
            </select>
          </div>
        </div>

        <div class="grid-3">
          <div class="form-group">
            <label for="plant">Plant <span aria-hidden="true">*</span></label>
            <input id="plant" type="text" class="form-control" formControlName="plant" required />
          </div>

          <div class="form-group">
            <label for="line">Production Line</label>
            <input id="line" type="text" class="form-control" formControlName="line" placeholder="e.g. Assembly B" />
          </div>

          <div class="form-group">
            <label for="partNumber">Part Number</label>
            <input id="partNumber" type="text" class="form-control" formControlName="partNumber" placeholder="e.g. AR-1042" />
          </div>
        </div>

        <hr />
        <h2>Assignment & Target Due Date (Required to Open CAR)</h2>

        <div class="grid-3">
          <div class="form-group">
            <label for="ownerId">Assigned Owner</label>
            <select id="ownerId" class="form-control" formControlName="ownerId">
              <option value="">-- Select Owner --</option>
              @for (u of owners; track u.id) {
                <option [value]="u.id">{{ u.displayName }}</option>
              }
            </select>
          </div>

          <div class="form-group">
            <label for="approverId">Assigned Approver</label>
            <select id="approverId" class="form-control" formControlName="approverId">
              <option value="">-- Select Approver --</option>
              @for (u of approvers; track u.id) {
                <option [value]="u.id">{{ u.displayName }}</option>
              }
            </select>
          </div>

          <div class="form-group">
            <label for="dueDate">Due Date (Today or Later)</label>
            <input id="dueDate" type="date" class="form-control" formControlName="dueDate" [min]="todayIso" />
          </div>
        </div>

        <div class="actions">
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'Creating Draft...' : 'Save as Draft CAR' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }
    .actions {
      margin-top: 1.25rem;
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class CarCreateComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CarApiService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  private readonly idempotencyKey = crypto.randomUUID();

  readonly todayIso = new Date().toISOString().slice(0, 10);
  readonly sources: CarSource[] = [
    'Production Nonconformance',
    'Internal Audit',
    'Customer Complaint',
    'Supplier'
  ];
  readonly severities: CarSeverity[] = ['Low', 'Medium', 'High', 'Critical'];

  readonly owners = SYNTHETIC_USERS.filter(u =>
    u.roles.includes('Car.Owner') || u.roles.includes('Car.Approver')
  );
  readonly approvers = SYNTHETIC_USERS.filter(u => u.roles.includes('Car.Approver'));

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.maxLength(4000)]],
    source: ['Production Nonconformance' as CarSource, Validators.required],
    severity: ['High' as CarSeverity, Validators.required],
    plant: ['Acme Rockets - Plant 1', Validators.required],
    line: [''],
    partNumber: [''],
    ownerId: [''],
    approverId: [''],
    dueDate: ['']
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    this.api.createCar({
      title: raw.title,
      description: raw.description,
      source: raw.source,
      severity: raw.severity,
      plant: raw.plant,
      line: raw.line || undefined,
      partNumber: raw.partNumber || undefined,
      ownerId: raw.ownerId || undefined,
      approverId: raw.approverId || undefined,
      dueDate: raw.dueDate || undefined
    }, this.idempotencyKey).subscribe({
      next: created => {
        this.submitting.set(false);
        this.router.navigate(['/cars', created.id]);
      },
      error: err => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.detail || 'Failed to create CAR. Check required fields.');
      }
    });
  }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CarApiService } from '../../../core/services/car-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { CarSeverity, CarStatus, CorrectiveAction } from '../../../core/models/car.models';
import { SeverityBadgeComponent, StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-car-list',
  standalone: true,
  imports: [FormsModule, RouterLink, StatusBadgeComponent, SeverityBadgeComponent],
  template: `
    <div class="container">
      <div class="header-row">
        <h1>Corrective Action Requests</h1>
        @if (auth.isInitiator()) {
          <a routerLink="/cars/new" class="btn btn-primary">+ Raise New CAR</a>
        }
      </div>

      <section class="card filter-bar" aria-label="Filter CARs">
        <div class="filter-grid">
          <div>
            <label for="search-input">Search (Number, Title, Part #)</label>
            <input
              id="search-input"
              type="text"
              class="form-control"
              [(ngModel)]="search"
              (ngModelChange)="loadCars()"
              placeholder="e.g. CAR-2026-0005 or AR-1042"
            />
          </div>

          <div>
            <label for="status-select">Status</label>
            <select id="status-select" class="form-control" [(ngModel)]="selectedStatus" (ngModelChange)="loadCars()">
              <option value="">All Statuses</option>
              @for (st of statuses; track st) {
                <option [value]="st">{{ st }}</option>
              }
            </select>
          </div>

          <div>
            <label for="severity-select">Severity</label>
            <select id="severity-select" class="form-control" [(ngModel)]="selectedSeverity" (ngModelChange)="loadCars()">
              <option value="">All Severities</option>
              @for (sev of severities; track sev) {
                <option [value]="sev">{{ sev }}</option>
              }
            </select>
          </div>

          <div>
            <label for="plant-input">Plant</label>
            <input
              id="plant-input"
              type="text"
              class="form-control"
              [(ngModel)]="plant"
              (ngModelChange)="loadCars()"
              placeholder="Acme Rockets - Plant 1"
            />
          </div>

          <div class="checkbox-align">
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="overdueOnly" (ngModelChange)="loadCars()" />
              Overdue Only
            </label>
          </div>
        </div>
      </section>

      <div class="card table-responsive">
        <table>
          <thead>
            <tr>
              <th>CAR Number</th>
              <th>Title</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Plant / Line</th>
              <th>Owner</th>
              <th>Due Date</th>
            </tr>
          </thead>
          <tbody>
            @for (car of cars(); track car.id) {
              <tr>
                <td>
                  <a [routerLink]="['/cars', car.id]"><strong>{{ car.number }}</strong></a>
                </td>
                <td>
                  <div>{{ car.title }}</div>
                  @if (car.partNumber) {
                    <small class="muted">Part: {{ car.partNumber }}</small>
                  }
                </td>
                <td><app-severity-badge [severity]="car.severity" /></td>
                <td><app-status-badge [status]="car.status" /></td>
                <td>{{ car.plant }} {{ car.line ? '(' + car.line + ')' : '' }}</td>
                <td>{{ car.ownerName || 'Unassigned' }}</td>
                <td>
                  @if (car.dueDate) {
                    <span [class.overdue-tag]="api.isOverdue(car)">
                      {{ car.dueDate }}
                      @if (api.isOverdue(car)) {
                        <strong>(OVERDUE)</strong>
                      }
                    </span>
                  } @else {
                    <span class="muted">—</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="empty-cell">No Corrective Action Requests match the selected filters.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }
    .filter-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      align-items: end;
    }
    .filter-grid label {
      display: block;
      font-weight: 600;
      font-size: 0.85rem;
      margin-bottom: 0.3rem;
    }
    .checkbox-align {
      padding-bottom: 0.45rem;
    }
    .checkbox-label {
      display: inline-flex !important;
      align-items: center;
      gap: 0.4rem;
      cursor: pointer;
    }
    .table-responsive {
      overflow-x: auto;
    }
    .muted {
      color: var(--text-secondary);
    }
    .overdue-tag {
      color: var(--danger);
      font-weight: 700;
    }
    .empty-cell {
      text-align: center;
      padding: 2rem;
      color: var(--text-secondary);
    }
  `]
})
export class CarListComponent implements OnInit {
  readonly api = inject(CarApiService);
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly cars = signal<CorrectiveAction[]>([]);
  readonly statuses: CarStatus[] = [
    'Draft', 'Open', 'Containment', 'RootCauseAnalysis',
    'CorrectiveAction', 'Verification', 'Closed', 'Cancelled'
  ];
  readonly severities: CarSeverity[] = ['Low', 'Medium', 'High', 'Critical'];

  search = '';
  selectedStatus = '';
  selectedSeverity = '';
  plant = '';
  overdueOnly = false;

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.selectedStatus = params['status'] || '';
      this.selectedSeverity = params['severity'] || '';
      this.overdueOnly = params['overdue'] === 'true';
      this.loadCars();
    });
  }

  loadCars(): void {
    this.api.getCars({
      status: this.selectedStatus || undefined,
      severity: this.selectedSeverity || undefined,
      plant: this.plant || undefined,
      overdue: this.overdueOnly || undefined,
      search: this.search || undefined
    }).subscribe(list => this.cars.set(list));
  }
}

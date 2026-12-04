import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CarApiService } from '../../core/services/car-api.service';
import { AuthService } from '../../core/services/auth.service';
import { CarSeverity, CarStatus, CarSummary } from '../../core/models/car.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="container">
      <div class="header-row">
        <div>
          <h1>Quality CAR Dashboard</h1>
          <p class="subtitle">Live overview of open, overdue, and high-severity Corrective Action Requests</p>
        </div>
        @if (auth.isInitiator()) {
          <a routerLink="/cars/new" class="btn btn-primary">+ Raise New CAR</a>
        }
      </div>

      @if (summary(); as s) {
        <div class="kpi-grid">
          <div class="card kpi-card">
            <span class="kpi-label">Total Active / Open CARs</span>
            <span class="kpi-value">{{ s.totalOpen }}</span>
            <a routerLink="/cars" class="kpi-link">View all CARs →</a>
          </div>

          <div class="card kpi-card kpi-overdue">
            <span class="kpi-label">Overdue CARs</span>
            <span class="kpi-value">{{ s.overdueCount }}</span>
            <button type="button" class="link-btn" (click)="goToFilter({ overdue: 'true' })">
              Filter overdue →
            </button>
          </div>

          <div class="card kpi-card">
            <span class="kpi-label">Critical Severity</span>
            <span class="kpi-value">{{ s.bySeverity['Critical'] }}</span>
            <button type="button" class="link-btn" (click)="goToFilter({ severity: 'Critical' })">
              Filter critical →
            </button>
          </div>

          <div class="card kpi-card">
            <span class="kpi-label">Pending Verification</span>
            <span class="kpi-value">{{ s.byStatus['Verification'] }}</span>
            <button type="button" class="link-btn" (click)="goToFilter({ status: 'Verification' })">
              Review verification →
            </button>
          </div>
        </div>

        <div class="two-col">
          <section class="card" aria-labelledby="status-heading">
            <h2 id="status-heading">CARs by Workflow Status</h2>
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Count</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @for (st of statuses; track st) {
                  <tr>
                    <td><strong>{{ st }}</strong></td>
                    <td>{{ s.byStatus[st] }}</td>
                    <td>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="goToFilter({ status: st })">
                        Filter
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </section>

          <section class="card" aria-labelledby="severity-heading">
            <h2 id="severity-heading">CARs by Severity</h2>
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Count</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                @for (sev of severities; track sev) {
                  <tr>
                    <td><strong>{{ sev }}</strong></td>
                    <td>{{ s.bySeverity[sev] }}</td>
                    <td>
                      <button type="button" class="btn btn-secondary btn-sm" (click)="goToFilter({ severity: sev })">
                        Filter
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </section>
        </div>
      } @else {
        <div class="card">Loading dashboard summary...</div>
      }
    </div>
  `,
  styles: [`
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .subtitle {
      color: var(--text-secondary);
      margin: 0.25rem 0 0;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .kpi-card {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .kpi-overdue {
      border-left: 5px solid var(--danger);
    }
    .kpi-label {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-secondary);
    }
    .kpi-value {
      font-size: 2rem;
      font-weight: 800;
    }
    .link-btn {
      background: none;
      border: none;
      padding: 0;
      color: var(--primary);
      font-weight: 600;
      cursor: pointer;
      text-align: left;
      font-size: 0.9rem;
    }
    .link-btn:hover { text-decoration: underline; }
    .two-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
      gap: 1.25rem;
    }
    .btn-sm {
      padding: 0.25rem 0.65rem;
      font-size: 0.82rem;
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(CarApiService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  readonly summary = signal<CarSummary | null>(null);
  readonly statuses: CarStatus[] = [
    'Draft', 'Open', 'Containment', 'RootCauseAnalysis',
    'CorrectiveAction', 'Verification', 'Closed', 'Cancelled'
  ];
  readonly severities: CarSeverity[] = ['Critical', 'High', 'Medium', 'Low'];

  ngOnInit(): void {
    this.api.getSummary().subscribe(data => this.summary.set(data));
  }

  goToFilter(queryParams: Record<string, string>): void {
    this.router.navigate(['/cars'], { queryParams });
  }
}

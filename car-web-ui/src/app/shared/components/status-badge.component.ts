import { Component, Input } from '@angular/core';
import { CarSeverity, CarStatus } from '../../core/models/car.models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="badge" [attr.data-status]="status">
      <span aria-hidden="true">{{ statusIcon }}</span>
      <span>{{ displayLabel }}</span>
    </span>
  `,
  styles: [`
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      border: 1px solid #cbd5e1;
      background: #f1f5f9;
      color: #1e293b;
      white-space: nowrap;
    }
    .badge[data-status="Draft"] { background: #f3f4f6; color: #374151; border-color: #9ca3af; }
    .badge[data-status="Open"] { background: #dbeafe; color: #1e40af; border-color: #93c5fd; }
    .badge[data-status="Containment"] { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
    .badge[data-status="RootCauseAnalysis"] { background: #ede9fe; color: #5b21b6; border-color: #c4b5fd; }
    .badge[data-status="CorrectiveAction"] { background: #ffedd5; color: #9a3412; border-color: #fdba74; }
    .badge[data-status="Verification"] { background: #e0f2fe; color: #075985; border-color: #7dd3fc; }
    .badge[data-status="Closed"] { background: #d1fae5; color: #065f46; border-color: #6ee7b7; }
    .badge[data-status="Cancelled"] { background: #fee2e2; color: #991b1b; border-color: #fca5a5; }
  `]
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: CarStatus;

  get displayLabel(): string {
    switch (this.status) {
      case 'RootCauseAnalysis': return 'Root Cause Analysis';
      case 'CorrectiveAction': return 'Corrective Action';
      default: return this.status;
    }
  }

  get statusIcon(): string {
    switch (this.status) {
      case 'Draft': return '✎';
      case 'Open': return '●';
      case 'Containment': return '🛡';
      case 'RootCauseAnalysis': return '🔍';
      case 'CorrectiveAction': return '⚙';
      case 'Verification': return '✔?';
      case 'Closed': return '✔';
      case 'Cancelled': return '✕';
    }
  }
}

@Component({
  selector: 'app-severity-badge',
  standalone: true,
  template: `
    <span class="sev-badge" [attr.data-severity]="severity">
      <span aria-hidden="true">{{ sevSymbol }}</span>
      <span>{{ severity }}</span>
    </span>
  `,
  styles: [`
    .sev-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.15rem 0.55rem;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 700;
      border: 1px solid transparent;
    }
    .sev-badge[data-severity="Low"] { background: #f3f4f6; color: #374151; border-color: #d1d5db; }
    .sev-badge[data-severity="Medium"] { background: #fef9c3; color: #854d0e; border-color: #fde047; }
    .sev-badge[data-severity="High"] { background: #ffedd5; color: #9a3412; border-color: #fb923c; }
    .sev-badge[data-severity="Critical"] { background: #fee2e2; color: #991b1b; border-color: #f87171; }
  `]
})
export class SeverityBadgeComponent {
  @Input({ required: true }) severity!: CarSeverity;

  get sevSymbol(): string {
    switch (this.severity) {
      case 'Low': return '▽';
      case 'Medium': return '◇';
      case 'High': return '▲';
      case 'Critical': return '⚠';
    }
  }
}

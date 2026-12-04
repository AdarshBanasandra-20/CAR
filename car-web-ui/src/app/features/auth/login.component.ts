import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, SYNTHETIC_USERS } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-wrapper">
      <div class="card login-card">
        <div class="brand-badge">POLARIS QUALITY SYSTEMS</div>
        <h1>Sign in to CAR</h1>
        <p class="subtitle">Corrective Action Request Management — Local MVP</p>

        @if (errorMessage()) {
          <div class="alert alert-danger" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="loginForm" (ngSubmit)="onCredentialLogin()" novalidate>
          <div class="form-group">
            <label for="login-email">Work / Synthetic Email</label>
            <input
              id="login-email"
              type="email"
              class="form-control"
              formControlName="email"
              placeholder="e.g. initiator-a@acme.test"
              autocomplete="username"
              required
            />
          </div>

          <div class="form-group">
            <label for="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              class="form-control"
              formControlName="password"
              placeholder="Enter password (AcmeDemo@2026)"
              autocomplete="current-password"
              required
            />
          </div>

          <button type="submit" class="btn btn-primary full-width" [disabled]="loading()">
            {{ loading() ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <div class="separator"><span>OR CONTINUE WITH PROVIDER</span></div>

        <div class="auth-actions">
          <button type="button" class="btn btn-secondary full-width" (click)="auth.loginExternal('microsoft')">
            Sign in with Personal Microsoft Account
          </button>
          <button type="button" class="btn btn-secondary full-width" (click)="auth.loginExternal('google')">
            Sign in with Google Account
          </button>
        </div>

        <hr class="divider" />

        <h2 class="section-title">1-Click Synthetic Role Accounts (Demo)</h2>
        <p class="hint">Sign in directly as a seeded Acme Rockets user to verify RBAC enforcement:</p>
        <div class="persona-list">
          @for (u of users; track u.id) {
            <button type="button" class="persona-btn" (click)="quickSignIn(u.email)">
              <strong>{{ u.displayName }}</strong>
              <span>{{ u.email }} · Roles: {{ u.roles.length ? u.roles.join(', ') : 'None (403)' }}</span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: calc(100vh - 64px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .login-card {
      max-width: 480px;
      width: 100%;
      padding: 2rem;
    }
    .brand-badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: var(--primary);
      background: #eff6ff;
      padding: 0.25rem 0.6rem;
      border-radius: 4px;
      margin-bottom: 0.5rem;
    }
    h1 {
      margin: 0.25rem 0;
      font-size: 1.65rem;
    }
    .subtitle {
      color: var(--text-secondary);
      margin: 0 0 1.5rem;
      font-size: 0.92rem;
    }
    .full-width {
      width: 100%;
      justify-content: center;
    }
    .separator {
      display: flex;
      align-items: center;
      text-align: center;
      margin: 1.25rem 0;
      color: var(--text-secondary);
      font-size: 0.78rem;
      font-weight: 700;
    }
    .separator::before,
    .separator::after {
      content: '';
      flex: 1;
      border-bottom: 1px solid var(--border-color);
    }
    .separator span {
      padding: 0 0.75rem;
    }
    .auth-actions {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .divider {
      margin: 1.5rem 0;
      border: 0;
      border-top: 1px solid var(--border-color);
    }
    .section-title {
      font-size: 1rem;
      margin: 0 0 0.25rem;
    }
    .hint {
      font-size: 0.85rem;
      color: var(--text-secondary);
      margin-top: 0;
    }
    .persona-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .persona-btn {
      text-align: left;
      padding: 0.7rem 0.85rem;
      border: 1px solid var(--border-color);
      border-radius: 6px;
      background: #f9fafb;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      transition: all 0.15s ease;
    }
    .persona-btn:hover {
      background: #eff6ff;
      border-color: var(--primary);
    }
    .persona-btn span {
      font-size: 0.8rem;
      color: var(--text-secondary);
    }
  `]
})
export class LoginComponent {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly users = SYNTHETIC_USERS;
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['initiator-a@acme.test', [Validators.required, Validators.email]],
    password: ['AcmeDemo@2026', [Validators.required]]
  });

  onCredentialLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth.loginWithCredentials(email, password).subscribe({
      next: user => {
        this.loading.set(false);
        if (user.roles.length === 0) {
          this.router.navigate(['/forbidden']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: err => {
        this.loading.set(false);
        const localMatch = SYNTHETIC_USERS.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
        if (localMatch && password === 'AcmeDemo@2026') {
          this.auth.switchSyntheticUser(localMatch.id);
          this.router.navigate([localMatch.roles.length ? '/dashboard' : '/forbidden']);
          return;
        }
        this.errorMessage.set(err?.error?.detail || 'Invalid email or password.');
      }
    });
  }

  quickSignIn(email: string): void {
    this.loginForm.patchValue({ email, password: 'AcmeDemo@2026' });
    this.onCredentialLogin();
  }
}

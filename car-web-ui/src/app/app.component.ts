import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService, SYNTHETIC_USERS } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="navbar">
      <div class="nav-inner">
        <div class="brand-group">
          <a routerLink="/dashboard" class="brand">POLARIS · CAR MVP</a>
          @if (auth.hasAnyCarRole()) {
            <nav aria-label="Main Navigation" class="nav-links">
              <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
              <a routerLink="/cars" routerLinkActive="active">CAR List</a>
              @if (auth.isInitiator()) {
                <a routerLink="/cars/new" routerLinkActive="active">+ Raise CAR</a>
              }
            </nav>
          }
        </div>

        <div class="user-controls">
          @if (auth.currentUser(); as user) {
            <span class="user-badge">{{ user.displayName }}</span>
            <button type="button" class="btn-logout" (click)="auth.logout()">Sign Out</button>
          } @else {
            <a routerLink="/login" class="btn-link">Sign In</a>
          }
        </div>
      </div>
    </header>

    <main id="main-content">
      <router-outlet />
    </main>
  `,
  styles: [`
    .navbar {
      background: #0f172a;
      color: #ffffff;
      padding: 0.75rem 1.5rem;
    }
    .nav-inner {
      max-width: 1280px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .brand-group {
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }
    .brand {
      color: #ffffff;
      font-weight: 800;
      letter-spacing: 0.04em;
      font-size: 1.05rem;
    }
    .nav-links {
      display: flex;
      gap: 1rem;
    }
    .nav-links a {
      color: #cbd5e1;
      font-weight: 600;
      padding: 0.3rem 0.5rem;
      border-radius: 4px;
    }
    .nav-links a.active,
    .nav-links a:hover {
      color: #ffffff;
      background: #1e293b;
      text-decoration: none;
    }
    .user-controls {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .user-badge {
      font-size: 0.85rem;
      color: #e2e8f0;
      background: #1e293b;
      padding: 0.3rem 0.65rem;
      border-radius: 4px;
      border: 1px solid #334155;
    }
    .btn-logout {
      background: transparent;
      border: 1px solid #64748b;
      color: #f8fafc;
      padding: 0.28rem 0.65rem;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.82rem;
      font-weight: 600;
    }
    .btn-logout:hover {
      background: #334155;
    }
    .btn-link {
      color: #93c5fd;
      font-size: 0.88rem;
      font-weight: 600;
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly users = SYNTHETIC_USERS;
}

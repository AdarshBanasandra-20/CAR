import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { CarRole, UserProfile } from '../models/car.models';
import { environment } from '../../../environments/environment';

export const SYNTHETIC_USERS: UserProfile[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'initiator-a@acme.test',
    displayName: 'Alex Rivera (Initiator)',
    roles: ['Car.Initiator']
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'owner-a@acme.test',
    displayName: 'Samira Patel (Owner)',
    roles: ['Car.Initiator', 'Car.Owner']
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'approver-a@acme.test',
    displayName: 'Jordan Chen (Approver)',
    roles: ['Car.Initiator', 'Car.Owner', 'Car.Approver']
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    email: 'viewer-norole@acme.test',
    displayName: 'Taylor Guest (No CAR Role)',
    roles: []
  }
];

@Injectable({ providedIn: 'root' })
export class AuthService {
  // Starts unauthenticated so the app opens on /login first
  private readonly currentUserSignal = signal<UserProfile | null>(null);

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserSignal() !== null);
  readonly hasAnyCarRole = computed(() => (this.currentUserSignal()?.roles.length ?? 0) > 0);

  readonly isInitiator = computed(() => this.hasRole('Car.Initiator'));
  readonly isOwner = computed(() => this.hasRole('Car.Owner'));
  readonly isApprover = computed(() => this.hasRole('Car.Approver'));

  constructor(private http: HttpClient, private router: Router) {
    this.loadSessionFromServer();
  }

  loadSessionFromServer(): void {
    this.http.get<UserProfile>(`${environment.authBaseUrl}/me`, { withCredentials: true })
      .pipe(catchError(() => of(null)))
      .subscribe(user => {
        if (user) {
          this.currentUserSignal.set(user);
        }
      });
  }

  loginWithCredentials(email: string, password: string) {
    return this.http.post<UserProfile>(
      `${environment.authBaseUrl}/login`,
      { email, password },
      { withCredentials: true }
    ).pipe(
      tap(user => {
        this.currentUserSignal.set(user);
      })
    );
  }

  hasRole(role: CarRole): boolean {
    const roles = this.currentUserSignal()?.roles ?? [];
    if (role === 'Car.Initiator') {
      return roles.includes('Car.Initiator') || roles.includes('Car.Owner') || roles.includes('Car.Approver');
    }
    if (role === 'Car.Owner') {
      return roles.includes('Car.Owner') || roles.includes('Car.Approver');
    }
    return roles.includes('Car.Approver');
  }

  switchSyntheticUser(userId: string): void {
    const found = SYNTHETIC_USERS.find(u => u.id === userId) ?? null;
    this.currentUserSignal.set(found);
    if (!found) {
      this.router.navigate(['/login']);
    } else if (found.roles.length === 0) {
      this.router.navigate(['/forbidden']);
    }
  }

  loginExternal(provider: 'google' | 'microsoft'): void {
    window.location.href = `${environment.authBaseUrl}/login/${provider}`;
  }

  logout(): void {
    this.http.post(`${environment.authBaseUrl}/logout`, {}, { withCredentials: true })
      .pipe(catchError(() => of(null)))
      .subscribe(() => {
        this.currentUserSignal.set(null);
        this.router.navigate(['/login']);
      });
  }
}

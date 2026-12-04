import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="container">
      <div class="card" role="alert">
        <h1>403 — Access Denied (No CAR Role Assigned)</h1>
        <p>
          Signed-in user <strong>{{ auth.currentUser()?.email }}</strong> does not hold
          <code>Car.Initiator</code>, <code>Car.Owner</code>, or <code>Car.Approver</code>.
        </p>
        <p>Application-managed roles must be granted by an administrator.</p>
        <a routerLink="/login" class="btn btn-secondary">Switch Synthetic Account</a>
      </div>
    </div>
  `
})
export class ForbiddenComponent {
  readonly auth = inject(AuthService);
}

import { Routes } from '@angular/router';
import { carRoleGuard } from './core/guards/role.guard';
import { LoginComponent } from './features/auth/login.component';
import { ForbiddenComponent } from './features/auth/forbidden.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { CarListComponent } from './features/cars/car-list/car-list.component';
import { CarCreateComponent } from './features/cars/car-create/car-create.component';
import { CarDetailComponent } from './features/cars/car-detail/car-detail.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [carRoleGuard] },
  { path: 'cars', component: CarListComponent, canActivate: [carRoleGuard] },
  { path: 'cars/new', component: CarCreateComponent, canActivate: [carRoleGuard] },
  { path: 'cars/:id', component: CarDetailComponent, canActivate: [carRoleGuard] },
  { path: '**', redirectTo: 'dashboard' }
];

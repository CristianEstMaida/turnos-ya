import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'admin/login', loadComponent: () => import('./features/admin/login/login.component').then(m => m.LoginComponent) },
  {
    path: 'admin',
    canActivate: [authGuard],
    children: [
      { path: 'agenda', loadComponent: () => import('./features/admin/agenda/agenda.component').then(m => m.AgendaComponent) },
      { path: 'config', loadComponent: () => import('./features/admin/config/config.component').then(m => m.ConfigComponent) },
      { path: '', redirectTo: 'agenda', pathMatch: 'full' }
    ]
  },
  { path: ':slug', loadComponent: () => import('./features/booking/booking.component').then(m => m.BookingComponent) }
];
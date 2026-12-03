import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register').then((m) => m.Register),
  },
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/layout/shell').then((m) => m.Shell),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'crm',
        loadComponent: () =>
          import('./features/crm/crm').then((m) => m.CRM),
      },
      {
        path: 'sales',
        loadComponent: () =>
          import('./features/sales/sales').then((m) => m.Sales),
      },
      {
        path: 'purchasing',
        loadComponent: () =>
          import('./features/purchasing/purchasing').then((m) => m.Purchasing),
      },
      {
        path: 'inventory',
        loadComponent: () =>
          import('./features/inventory/inventory').then((m) => m.Inventory),
      },
      {
        path: 'invoicing',
        loadComponent: () =>
          import('./features/invoicing/invoicing').then((m) => m.Invoicing),
      },
      {
        path: 'employees',
        loadComponent: () =>
          import('./features/employees/employees').then((m) => m.Employees),
      },
      {
        path: 'clients',
        loadComponent: () =>
          import('./features/clients/clients').then((m) => m.Clients),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings').then((m) => m.Settings),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

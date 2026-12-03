# Enfoco ERP — Frontend

Modern ERP web application built with **Angular 20**, **Standalone Components**, **Angular Signals**, **strict TypeScript**, and **Firebase Authentication**. Connects to the Enfoco ERP NestJS Backend API.

---

## Features

- **Dashboard**: Real-time executive KPIs (CRM pipeline breakdown, recent sales, total invoiced, pending collections, and low-stock alerts).
- **CRM Kanban**: Drag-and-drop & accessible button stage transitions with optimistic UI updates, automatic error rollback, notes timeline, and automatic lead-to-client conversion when won.
- **Clients (B2B & B2C)**: Directory with quick-creation modal directly inside Sales and Invoicing flows.
- **Sales & Purchasing**: Multi-line order editors with reactive `computed()` totals, inventory stock synchronization, and one-click invoice generation from confirmed sales orders.
- **Inventory**: Product catalog, SKU management, low-stock alerts, and stock adjustment workflows.
- **Invoicing**: Direct or order-generated invoices, partial/full payment recording, and status filtering (`draft`, `pending`, `partial`, `paid`, `overdue`, `cancel`).
- **Employees & Settings**: Staff directory with active payroll KPIs and company profile configuration.
- **Bilingual UI (ES / EN)**: Signal-powered i18n with compile-time type-checked translation keys (`TranslationKey`), `localStorage` persistence, browser locale detection, and `<html lang>` synchronization.

---

## Architecture & Best Practices

- **100% Standalone & Lazy-Loaded Routes**: Every feature and auth view is code-split via `loadComponent` in [app.routes.ts](src/app/app.routes.ts).
- **Reactive State with Angular Signals**: Uses `signal()` and `computed()` for KPIs, filtering, modals, and translations, plus `forkJoin` for parallel API hydration.
- **Compile-Time Safe i18n (`src/app/core/i18n/`)**: Zero-dependency `I18nService` + `TranslatePipe` (`| t`) where missing keys or typos fail TypeScript compilation (`strictTemplates`).
- **Reusable Accessible UI Primitives**:
  - `LanguageSwitcher` (`ES | EN` segmented toggle with `role="group"`, `aria-pressed`, and `lang`).
  - `ConfirmDialog` (`role="alertdialog"`, `aria-modal`, Escape dismissal) replacing native browser `confirm()` dialogs.

---

## Security Highlights

- **Scoped JWT Interceptor** (`auth.interceptor.ts`): Waits for `firebase.auth.authStateReady()` and attaches `Authorization: Bearer <idToken>` **only** to requests targeting `environment.apiUrl` (never leaks tokens to third-party origins). Automatically signs out and redirects to `/login` on `401 Unauthorized`.
- **Functional Route Guards**: `authGuard` protects ERP views and returns a `UrlTree` redirect; `guestGuard` keeps authenticated users off auth screens.
- **Auth Hardening**: Strong password policy on registration (8+ chars with uppercase, lowercase, and number) and unified invalid-credential error messaging to prevent account enumeration.
- **XSS & Privacy**: Strict Angular template sanitization (zero `innerHTML` or `bypassSecurityTrust*`) and `strict-origin-when-cross-origin` referrer policy.

---

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node 22)
- Running instance of the **Enfoco ERP Backend API**

### Configuration

Update [src/environments/environment.ts](src/environments/environment.ts) (development) and [src/environments/environment.prod.ts](src/environments/environment.prod.ts) (production) with your Firebase Web SDK config and backend `apiUrl`.

### Running & Testing

```bash
# Install dependencies
npm install

# Development server (http://localhost:4200)
npm start

# Production build (0 warnings)
npm run build

# Strict TypeScript checks
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.spec.json --noEmit

# Unit tests (Jasmine + Karma — 27 tests across 9 suites)
npx ng test --watch=false --browsers=ChromeHeadless
```

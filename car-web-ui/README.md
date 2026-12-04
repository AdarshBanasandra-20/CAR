# CAR (Corrective Action Request) — Angular 20+ Frontend

Local-first Angular 20+ web application built with Standalone Components, Signals, strict TypeScript, and WCAG 2.2 AA accessibility semantics.

## Setup & Run (Localhost)

1. Extract this folder into `C:\Users\Adi\Desktop\CarDetails\car-web-ui`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Ensure the `.NET 10` backend (`Car.Web`) is running locally on `https://localhost:7001` (or update `proxy.conf.json`).
4. Start the Angular dev server over HTTPS:
   ```bash
   npm start
   ```
5. Open `https://localhost:4200` in Chrome or Edge.

## Included MVP Features
- **Authentication & Role Simulation / Session Integration**: Supports server session (`/auth/me`) plus local role switching preview (`Car.Initiator`, `Car.Owner`, `Car.Approver`, or No-Role `403` guard verification).
- **Dashboard (`/dashboard`)**: Live counts by Status, Severity, and Overdue CARs with one-click filter navigation.
- **CAR List (`/cars`)**: Filterable by Status, Severity, Plant, Overdue, and Search text; sortable by Due Date and Created Date; accessible status badges (text + icon, never color-only).
- **Raise CAR (`/cars/new`)**: Validation for Title (<=200), Description (<=4000), Source, Severity, Plant, Line, Part Number, Owner, Approver, and Due Date (>= today), with `Idempotency-Key` header support.
- **CAR Detail & Guarded Workflow (`/cars/:id`)**:
  - Role & ownership-aware stage panels (`Containment`, `Root Cause Analysis`, `Corrective Action Plan`, `Verification Notes`).
  - Server-aligned workflow transitions (`T1`–`T8`) including Reject (`T7`) and Cancel (`T8`) comment modals.
  - Optimistic concurrency (`RowVersion`) conflict banner (`409 Conflict` -> Reload prompt).
  - **Attachments Panel**: Client-side pre-check + server upload progress bar (`<= 25 MB`, max `20` files, allow-listed extensions `JPG, PNG, HEIC, PDF, DOCX, XLSX, PPTX, TXT, CSV`), authorized API download, and soft-delete (disabled when `Closed` or `Cancelled`).
  - **Immutable Audit History Timeline**: Newest-first timeline displaying actor, UTC timestamp, status transitions, field diffs, and attachment events.

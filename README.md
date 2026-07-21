# Invoice Tracking System

A high-fidelity, responsive frontend-only Vue.js mockup for a Financial Workflow Pipeline & Invoice Tracking System.

## Features

- **6 Role-Based Interfaces**: Super Admin, MSCS, Sales, SSU, Tax, Treasury
- **Workflow Engine**: Status-driven transitions with domestic/export branching, parallel approvals, and rejection loops
- **29 Transaction Fields**: SAP data, MSCS file uploads, SSU I inputs, Tax, and Treasury fields
- **Search & Filter**: On all table views
- **Approval Modal**: Approve/Reject with optional comments and Treasury correction options

## Workflow Overview

```
MSCS (New/Draft) → Submit
  ├─ Domestic (ID): SSU 0 → SSU I → Tax → SSU II → Treasury → Completed
  └─ Export: Sales + SSU 0 (parallel) → SSU I → Treasury → Completed

Rejection loops:
  - Sales/SSU 0/SSU II → MSCS (resubmit via standard flow)
  - Treasury + Shipping Doc → MSCS (resubmit straight to Treasury)
  - Treasury + Commercial Invoice → SSU I (resubmit via standard SSU I branching)
```

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173 and select a role on the login screen.

## Tech Stack

- Vue 3 + Vite
- Vue Router
- Pinia (state management)
- Pure CSS (no UI framework)

## Mock Data

The app ships with 10 sample transactions across all workflow stages and 8 mock users (one per role plus extras).

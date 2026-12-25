# IRA UI Screenshot Gallery

## Status: BLOCKED in Current Sandbox Environment

Live rendered browser screenshots could **not** be captured automatically during this session because:

- On Windows, a local development server started inside the sandbox is only reachable from the command that spawned it, not from an external browser or the browser subagent tool.
- No live staging deployment URL exists for this transformation pass (deployment is explicitly out of scope).

No fabricated or mock screenshots have been placed in this directory.

## Local Capture Checklist

To capture the gallery on your machine:

1. Start the backend and frontend locally:
   - `cd backend && npm start` (isolated dev database)
   - `cd frontend && npm run dev`
2. Capture each route at `1440 × 900` (desktop), `768 × 1024` (tablet), and `390 × 844` (mobile):
   - `01-landing.png` — `/`
   - `02-login.png` — `/login`
   - `03-signup.png` — `/signup`
   - `04-phone-login.png` — `/phone-login`
   - `05-lender-dashboard.png` — `/lender/dashboard`
   - `06-lender-add-borrower.png` — `/lender/add-borrower`
   - `07-lender-active-loans.png` — `/lender/active-loans`
   - `08-lender-pending-payments.png` — `/lender/pending-payments`
   - `09-lender-record-payment.png` — `/lender/record-payment`
   - `10-lender-payment-history.png` — `/lender/history`
   - `11-lender-borrower-history.png` — `/lender/borrower-history`
   - `12-lender-reports.png` — `/lender/reports`
   - `13-borrower-dashboard.png` — `/borrower/dashboard`
   - `14-borrower-my-loans.png` — `/borrower/my-loans`
   - `15-borrower-upcoming-dues.png` — `/borrower/upcoming-dues`
   - `16-settings-dark-and-light.png` — `/settings`

# Prevntiv frontend

One application, one server, one command:

```bash
npm run dev
```

Then open <http://localhost:5052/> (set `PORT` to change it; if the port is busy the server moves to the next free one and prints the address). There is nothing to install: no dependencies, no build step. Tailwind, the Inter font and the QR library load from CDNs, so an internet connection is needed.

## Routes

| Area | Routes | Page |
| --- | --- | --- |
| Welcome | `/`, `/welcome/role`, `/welcome/phone`, `/welcome/otp` | `frontend pages/welcome.html` |
| Patient onboarding | `/onboarding`, `/onboarding/health`, `/onboarding/history`, `/onboarding/devices`, `/onboarding/complete` | `frontend pages/onboarding.html` |
| Patient dashboard | `/patient` (its screens use `#dashboard`, `#records`, …) | `index.html` |
| Professional sign-in and applications | `/doctor/login`, `/hospital/login`, `/lab/login`, then `/<area>/join/phone`, `/otp`, `/details`, `/documents`, `/review` | `frontend pages/join.html` |
| Doctor | `/doctor`, `/doctor/patients`, `/doctor/messages[/<id>]`, `/doctor/prescribe[/<id>]`, `/doctor/profile` | `frontend pages/doctor.html` |
| Hospital admin | `/hospital`, `/hospital/admissions`, `/hospital/discharge/<id>`, `/hospital/summary/<id>`, `/hospital/staff`, `/hospital/wards`, `/hospital/beds[/<ward>]`, `/hospital/billing` | `frontend pages/hospital.html` |
| Lab admin | `/lab`, `/lab/search`, `/lab/upload/<patient id>`, `/lab/reports[/critical]`, `/lab/settings` | `frontend pages/lab.html` |
| Platform admin | `/admin`, `/admin/verifications`, `/admin/patients`, `/admin/doctors`, `/admin/hospitals`, `/admin/labs`, `/admin/notifications`, `/admin/analytics`, `/admin/audits`, `/admin/settings` | `frontend pages/admin.html` |

Every route can be refreshed or opened directly. Old addresses (`index.html`, `frontend pages/*.html`, `#hash` links) redirect to their routes.

## How it fits together

- **`server.js`** holds the route table. Every path in an area is served that area's page; static files come from `/app/*` (`frontend pages/`) and `/assets`, `/css`, `/js` (the patient dashboard's files).
- **Each area is one page with client-side routing** (`frontend pages/js/router.js`). Moving between screens inside an area updates the URL without reloading; moving to another area loads that area's page. Each role keeps its own layout: welcome and onboarding are focused flows, the doctor, hospital, lab and admin portals share the portal layout, and the patient dashboard keeps its own.
- **Shared code** in `frontend pages/`:
  - `js/tw-config.js`: design tokens (colours, font, widths) for every area
  - `js/router.js`: path routing, link handling, back/forward
  - `js/shell.js`: the portal footer and account menu (doctor, hospital, lab, admin)
  - `css/admin.css` + `js/admin-ui.js`: portal components (nav, cards, tables, drawer, toasts, menus, forms)
  - `css/kit.css` + `js/kit.js`: the analytics and interaction kit every portal uses. It follows the patient dashboard's design language: KPI stat cards with deltas and sparklines; interactive line, bar and donut charts; the "Prevntiv SI" insight panel; validated form modals with loading states; notification and help popovers; settings panels saved in the browser; and the ⌘K / Ctrl+K command palette
  - `css/join.css` + `js/pa-verify.js`: access-flow components (cards, inputs, phone and OTP)
  - `css/app.css`: app-wide view transitions

## What is not connected yet

There is no backend. Everything runs on sample data in the browser, and the portal footers carry a "Demo environment · sample data" badge so nobody mistakes it for live data.

- **In memory, reset on reload:** admissions, discharges, beds and wards, invoices and payments, staff duty, lab reports and the worklist, verifications, registry records, audit reviews, prescriptions and chat messages.
- **Saved in this browser:** portal settings (hospital thresholds, lab critical limits, platform rules), account preferences, the patient app's preferences, the onboarding draft and the access-flow answers.
- **Recorded but not delivered:** anything that would reach another person or system says so where it happens, including payment reminders, physician escalations, applicant reminders, admin invites, announcements and integrations. The video call is a preview with no audio or video.
- **Sample sizes:** registries and lists show the most recently active records, and their subtitles state how many of the network total they show (for example "11 of 12,480 patients"). Dashboard totals, charts and lists come from one dataset per portal, so they agree with each other.
- **The sample "today":** 26 June 2026. New admissions, discharges and lab reports are dated on that day so they sit on the same timeline as the rest of the data.

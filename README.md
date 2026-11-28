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
| Hospital admin | `/hospital`, `/hospital/admissions`, `/hospital/discharge/<id>`, `/hospital/summary/<id>`, `/hospital/staff`, `/hospital/wards`, `/hospital/beds[/<ward>]` | `frontend pages/hospital.html` |
| Lab admin | `/lab`, `/lab/search`, `/lab/upload/<patient id>`, `/lab/reports[/critical]` | `frontend pages/lab.html` |
| Platform admin | `/admin`, `/admin/verifications`, `/admin/patients`, `/admin/doctors`, `/admin/hospitals`, `/admin/labs`, `/admin/notifications` | `frontend pages/admin.html` |

Every route can be refreshed or opened directly. Old addresses (`index.html`, `frontend pages/*.html`, `#hash` links) redirect to their routes.

## How it fits together

- **`server.js`** holds the route table. Every path in an area is served that area's page; static files come from `/app/*` (`frontend pages/`) and `/assets`, `/css`, `/js` (the patient dashboard's files).
- **Each area is one page with client-side routing** (`frontend pages/js/router.js`). Moving between screens inside an area updates the URL without reloading; moving to another area loads that area's page. Each role keeps its own layout: welcome and onboarding are focused flows, the doctor, hospital, lab and admin portals share the portal layout, and the patient dashboard keeps its own.
- **Shared code** in `frontend pages/`:
  - `js/tw-config.js`: design tokens (colours, font, widths) for every area
  - `js/router.js`: path routing, link handling, back/forward
  - `js/shell.js`: the portal footer and account menu (doctor, hospital, lab, admin)
  - `css/admin.css` + `js/admin-ui.js`: portal components (nav, cards, tables, drawer, toasts, menus, forms)
  - `css/join.css` + `js/pa-verify.js`: access-flow components (cards, inputs, phone and OTP)
  - `css/app.css`: app-wide view transitions

## What is not connected yet

There is no backend. Sign-in, SMS codes, file storage, messaging, prescriptions and approvals run on sample data in the browser, and each screen says so where it matters. Most data resets on reload; the onboarding draft and the access-flow answers are kept in browser storage.

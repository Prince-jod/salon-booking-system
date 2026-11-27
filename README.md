# Salon Appointment Booking System

Full-stack project: **Node.js + Express + MySQL (Sequelize)** backend and **React (Vite)** frontend.

## Features
- Register / login with JWT, customer / staff / admin roles
- Services, staff, staff-service assignment, weekly working hours
- Free time slots, booking with overlap and working-hours checks (transaction + row lock stops double booking)
- Confirm, cancel, reschedule, complete appointments
- Razorpay payments (order created and signature verified on the backend)
- Emails: confirmation, cancellation, reminder (node-cron)
- Reviews with ratings and admin / staff replies
- Admin dashboard, customers list, revenue statistics
- Swagger docs at `/api-docs`

## Folder structure
```
backend/    controllers, models, routes, middleware, config, services, jobs, utils, docs
frontend/   src/pages, src/components, src/context, src/api, src/utils
```

## 1. Run the backend
```
cd backend
npm install
copy .env.example .env      (Windows)   or   cp .env.example .env
```
Fill in `.env` (MySQL details, `JWT_SECRET`, Razorpay TEST keys, email). Create an empty database first (`CREATE DATABASE salon_db;`), then:
```
npm run dev
```
Tables are created automatically. API docs: http://localhost:4000/api-docs

**Create the first admin:** register normally on the website, then run in MySQL:
```
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```
Log out and log in again.

## 2. Run the frontend
```
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open http://localhost:5173

## 3. First-time setup inside the admin panel
1. **Services** -> add services (price, duration in minutes)
2. **Staff** -> add staff members
3. **Assign Services** -> choose what each staff member does
4. **Availability** -> add weekly working hours (without this no slots appear)

## Upgrading an existing database (if you already ran the earlier modules)
Run these once in MySQL:
```
-- new column used by reminder emails
ALTER TABLE appointments ADD COLUMN reminderSent TINYINT(1) NOT NULL DEFAULT 0;

-- the old server.js used sync({alter:true}) which added a duplicate index on every start.
-- Look at the list and drop the extra email indexes (keep the first one, named "email"):
SHOW INDEX FROM users;
ALTER TABLE users DROP INDEX email_2;   -- repeat for email_3, email_4 ... as shown
```
If your appointments table only has test data you can also just `DROP TABLE appointments;` and restart the server.

## Razorpay test payments
Use **Test Mode** keys from the Razorpay dashboard. Test card: `4111 1111 1111 1111`, any future expiry, any CVV, any OTP.

## Email
For Gmail use an **App Password** (needs 2-step verification). If email settings are empty the server still works and just logs "Email is not configured".

## Deployment
| Part | Suggested host | Notes |
|---|---|---|
| MySQL | Aiven / Railway | set `DB_PORT` and `DB_SSL=true` if the host asks for it |
| Backend | Render / Railway | build: `npm install`, start: `npm start`, add all `.env` values as environment variables |
| Frontend | Vercel / Netlify | build: `npm run build`, output: `dist`, set `VITE_API_URL=https://your-backend/api` |

After the frontend is live set `CLIENT_URL=https://your-frontend-url` on the backend (CORS), and set the server timezone with `TZ=Asia/Kolkata` so reminder times are right.
`frontend/vercel.json` and `frontend/public/_redirects` already make page refresh work.

## Business rules
- A booking starts as **pending**. Paying successfully makes it **confirmed** automatically. Admin can also confirm manually.
- Pending + unpaid bookings are cancelled after `PAYMENT_TIMEOUT_MINUTES` (default 30) so the slot is freed. `0` turns this off.
- Revenue = paid appointments that are confirmed or completed.
- Cancelling a paid appointment does NOT refund automatically; the salon refunds from the Razorpay dashboard.
- Only completed appointments can be reviewed, one review per appointment.

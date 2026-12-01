# 🏨 The Estate

A complete hotel booking engine and management system built to run a modern stay, bringing together direct guest reservations, live room availability, AI assisted guest support, instant checkout and daily front desk operations in one place.

Guests can explore rooms, dates, apply promotional codes and payments without third party commissions, while hotel staff and administrators manage inventory, pricing, bookings and guest enquiries from a single streamlined workspace.

Live website: https://resort-ten-beta.vercel.app

## 🎬 Demo

<p align="center">
  <img src="frontend/public/demo/demo.gif" width="800" alt="The Estate booking and management demo">
</p>

## 🖼️ Website Preview

| AI Enquiry Assistant |
| :---: |
| ![AI Enquiry Assistant](frontend/public/demo/chat.png) |

| Home | Availability |
| :---: | :---: |
| ![Home](frontend/public/demo/1.png) | ![Rooms & Stays](frontend/public/demo/avai.png) |

| Promo Codes | Payment |
| :---: | :---: |
| ![Promo Codes](frontend/public/demo/promo.png) | ![Checkout & Payment](frontend/public/demo/payment.png) |

| Room Management | Room Details |
| :---: | :---: |
| ![Room Details](frontend/public/demo/room1.png) | ![Availability](frontend/public/demo/room2.png) |

| Sales & Bookings | Guest Enquiries |
| :---: | :---: |
| ![Sales & Bookings](frontend/public/demo/sales.png) | ![Guest Enquiries](frontend/public/demo/enquiry.png) |

## ✨ Features

### Guest Experience
- **Room Discovery & Live Availability:** Browse room categories, amenities and real time availability with dynamic prices.
- **Direct Booking & Promo Codes:** Apply promotional discounts, hold rooms temporarily during checkout to prevent double bookings and payments.
- **AI Guest Concierge:** Get instant 24/7 answers on room options, pricing, policies and stay details.

### Property Management & Admin
- **Inventory & Rate Calendar:** Manage room categories, daily pricing, blocked rooms and maintenance dates from a single platform.
- **Bookings & Revenue Tracking:** Monitor confirmed reservations, payment statuses and overall sales performance in real time.
- **Promo Codes, Enquiries & Staff Access:** Create and toggle promo codes, track and respond to guest enquiries with automated replies and manage staff accounts.

## 🛠️ Tech Stack

- **Frontend:** Next.js, React, Tailwind CSS
- **Backend:** Node.js, Bun.js, Express, Zod
- **Database & ORM:** PostgreSQL, Prisma
- **Deployment & CI/CD:** Vercel (Frontend), Railway (Backend), Neon (Database), GitHub Actions

## 📋 Requirements & Setup

### Prerequisites
- **Runtime & Package Manager:** Bun (`v1.3+`) or Node.js (`v22+` LTS)
- **Database:** PostgreSQL
- **AI (API Key or Local Model):** Either a cloud LLM API key (such as Google Gemini, OpenAI or Groq) or a local/self hosted model endpoint.

### 1. Clone the Repository

```bash
git clone https://github.com/Im-1ucky/Resort.git
cd Resort
```

### 2. Backend Setup

Install dependencies:

```bash
cd backend
bun install
```

Create a `backend/.env` file and add your database, authentication and AI keys:

```env
PORT=5000
NODE_ENV=development

# Neon / PostgreSQL Connection Strings
DATABASE_URL="postgresql://<user>:<password>@<host>/<dbname>?sslmode=require&pgbouncer=true"
DIRECT_URL="postgresql://<user>:<password>@<host>/<dbname>?sslmode=require"

# Authentication & Frontend Origin
JWT_SECRET="replace-with-a-strong-random-secret"
CLIENT_URL="http://localhost:3000"

# AI Guest Concierge Key
AI_API_KEY="your-api-key"
AI_BASE_URL="http://localhost:11434/v1" # Optional: local/self hosted model endpoint
AI_MODEL="model-name"
```

Run Prisma migrations and start the API server:

```bash
bunx prisma migrate deploy
bunx prisma generate
bun run dev
```

### 3. Frontend Setup

Open a second terminal, install dependencies and configure the API URL:

```bash
cd frontend
bun install
```

Create a `frontend/.env.local` file:

```env
NEXT_PUBLIC_API_URL="http://localhost:5000"
```

Start the Next.js development server:

```bash
bun run dev
```

The app will be running at `http://localhost:3000` with the API on `http://localhost:5000`.

## 🚀 Deploying for Production

- **Database:** Set up a PostgreSQL database with SSL and configure `DATABASE_URL` and `DIRECT_URL` to your backend environment.
- **Backend:** Deploy the `backend` directory as a Node/Bun service, configure all production environment variables (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `AI_API_KEY` / `AI_MODEL`, and your production `CLIENT_URL`), and run `prisma migrate deploy` as part of your release step.
- **Frontend:** Deploy the `frontend` directory, set `NEXT_PUBLIC_API_URL` to your production backend URL and build with `bun run build`.
- **Cross-Origin Auth & Cookies:** When serving the frontend and backend from separate domains in production, ensure cookies are configured with `SameSite=None; Secure` and Express CORS allows your production frontend origin with `credentials: true`.

  ## ⚠️ Before Going Live

- **Payment Gateway:** Replace the payment flow with your payment provider and verify webhook signatures before accepting real payments.
- **Email & Booking Verification:** Connect your email service (like Resend or SMTP) and enforce email/OTP verification for actions like booking confirmations, cancellations and refunds.
- **Passwords & Secret Keys:** Update all default admin and staff account passwords, database credentials and `JWT_SECRET` to strong, private values before making the site public.

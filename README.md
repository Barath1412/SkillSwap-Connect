# SkillSwap Connect - Freelancing & Skill Barter Platform

A modern full-stack web application for freelancing, project collaboration, and skill bartering built with Node.js, Express, MongoDB, React, Vite, and Tailwind CSS.

---

## 🚀 Key Features

### 👤 **Authentication & Profile Management**
- JWT-based authentication (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`).
- Personal Profile page with view and edit modes (field whitelisting for security).
- Public User Profiles (`/users/:id`) showcasing skills, user rating, received reviews, and active listings.

### 🌟 **Review & Rating System**
- Dual-sided review mechanism for completed deals (`POST /api/reviews`).
- Automatic rating recomputation (average 1–5 stars and total count updated on the `User` schema).
- Reviews fetched by user ID (`GET /api/reviews/user/:userId`).

### 🔍 **Service Discovery & Marketplace**
- Marketplace `/browse` page with 400ms debounced search, category chips, sort options (`newest`, `popular`), and URL synchronization.
- Detailed listing page (`/listings/:id`) with owner profile card, swap modal, and message integration.
- Full CRUD for user listings (`GET /api/listings/mine`, `POST`, `PUT`, `DELETE`).

### 🔄 **Barter & Deal Lifecycle (Finite State Machine)**
- Skill barter proposal modal supporting service-for-service swaps plus optional cash adjustments.
- Strict FSM transitions:
  - `pending` ➔ `accepted` | `rejected` (Owner)
  - `accepted` ➔ `in_progress` (Either)
  - `in_progress` ➔ `completed` (Dual confirmation required from both buyer and seller)
  - `pending` | `accepted` ➔ `cancelled` (Either)
- Automatic conversation creation upon proposal acceptance.

### 💬 **Messaging Module (Polling & Responsive)**
- Two-pane inbox layout (conversation list + active thread) with mobile single-pane collapse and back navigation.
- Smart HTTP polling (5s thread polling, 15s inbox polling) auto-paused when the browser tab is hidden.
- Unread badge counter in `NavBar`, optimistic message delivery with retry trigger, and thread auto-scroll.

### 💳 **Fail-Safe Payment Escrow**
- Stripe payment intent creation and escrow release system when `STRIPE_SECRET_KEY` is provided.
- Safe fallback mode returning `503 Service Unavailable` with friendly barter-only UI banners when Stripe is unconfigured.
- Offline barter settlement support for deals with cash adjustments.

---

## 🛠️ Tech Stack

### **Backend**
- **Node.js** with **Express.js** framework
- **MongoDB** with **Mongoose ODM**
- **JWT** (`jsonwebtoken`) for secure authentication
- **Stripe** SDK (fail-safe initialization)
- **Centralized Error Handler & 404 Route Guard**

### **Frontend**
- **React 18** with **Vite**
- **Tailwind CSS** for modern UI styling
- **Lucide React** for icons
- Custom State-Based Router with `ErrorBoundary` and `ProtectedRoute` wrappers
- Custom UI Kit (`Button`, `Input`, `TextArea`, `Select`, `Card`, `Badge`, `Avatar`, `Skeleton`, `EmptyState`, `ErrorState`, `Modal`, `ToastProvider`)

---

## 💻 Environment Variables

### Backend (`backend/.env`)
```env
MONGODB_URI=mongodb://localhost:27017/skillswap
JWT_SECRET=your_jwt_secret_key
PORT=5000
CLIENT_URL=http://localhost:5173
STRIPE_SECRET_KEY=optional_stripe_secret_key
STRIPE_WEBHOOK_SECRET=optional_stripe_webhook_secret
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000
VITE_PAYMENTS_ENABLED=false
```

---

## 🚦 Getting Started

### 1. Start Backend
```bash
cd backend
npm install
npm run dev
```

### 2. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Run Tests
```bash
cd frontend
npm test -- --run
```
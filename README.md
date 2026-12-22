# RentNest — Full-Stack MERN Property Rental & Listing Platform

> **"Find Your Perfect Place to Call Home."**

A modern, responsive, full-stack property rental and listing marketplace connecting **Tenants**, **Property Owners**, and **Administrators** — built with **React 19 + Vite 7 + Tailwind CSS 4 + Ant Design + Three.js / React Three Fiber** on the frontend and **Node.js + Express 5 + MongoDB / Mongoose + Socket.IO + JWT + Multer** on the backend.

## Key Features

- **32+ Diverse Demonstration Listings** across 11 Indian cities (8 budget-friendly homes, 6 apartments, 5 independent houses, 3 villas, 3 studio/PG accommodations, 3 commercial/plots, 2 premium residences, plus 2 bonus diverse listings). All seeded properties carry an explicit `Demo Listing` badge.
- **Interactive 3D Property Visualization:** 4 genuine binary glTF 2.0 (`.glb`) architectural house models (`family_house.glb`, `modern_apartment.glb`, `luxury_villa.glb`, `studio_flat.glb`) rendered with Three.js, React Three Fiber, and Drei (`OrbitControls`, 360° rotation, zoom, Exterior / Interior / Top-Down camera presets, auto-rotate, fullscreen, and graceful photo gallery fallback). Owners can also upload custom `.glb`/`.gltf` models (max 15 MB).
- **Secure Role-Based Authentication:** JWT + bcrypt password hashing. Public registration strictly allows `tenant` and `owner` roles only (Admin accounts cannot be created publicly).
- **Dedicated Dashboards:**
  - **Tenant Dashboard:** Wishlist, Enquiries History, Visit & Booking Requests (with cancel), Real-Time Chat, Notifications, Profile.
  - **Property Owner Dashboard:** Admin Verification workflow, My Properties CRUD, Add/Edit Property (images + optional `.glb`/`.gltf`), Availability toggle, Enquiry replies, Visit approvals, Real-Time Chat.
  - **Admin Dashboard:** KPI Overview & activity feed, User Management, Owner Verification approvals, Property Listing moderation, Bookings oversight, General Enquiries management.
- **Real-Time Messaging (Socket.IO):** Authorized conversation rooms, typing indicators, read receipts, unread badges, and MongoDB message persistence.
- **Database-Backed Search & Filters:** Keyword, autocomplete suggestions, city, locality, category, rent/sale, BHK, furnishing, min/max price, availability, 3D tour toggle, sorting, and pagination.

## Running Locally

### 1. Backend (`http://localhost:5000`)

```bash
cd backend
npm install
npm run generate-models   # Generates real .glb architectural models
npm run start             # Boots API + auto-seeds in-memory MongoDB in dev mode
```

To use **MongoDB Atlas** or a local `mongod`, set `MONGO_URI` in `backend/.env` and set `USE_IN_MEMORY_DB=false`, then run:

```bash
npm run seed
```

### 2. Frontend (`http://localhost:5173`)

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

## Accounts & Admin Access

- **Administrator:** Seeded exclusively via `backend/.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`) using bcrypt hashing. Sign in at **`/admin/login`** (redirects to **`/admin/dashboard`**). Admin credentials are never exposed in frontend code, and the initial password must be changed before production deployment.

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Owner (Approved)** | `owner1@rentnest.demo` | `Password@123` | Can publish listings |
| **Owner (Approved)** | `owner2@rentnest.demo` | `Password@123` | Can publish listings |
| **Owner (Pending)** | `owner3@rentnest.demo` | `Password@123` | Demonstrates verification gate |
| **Tenant** | `tenant@rentnest.demo` | `Password@123` | Pre-seeded wishlist, enquiry & visits |

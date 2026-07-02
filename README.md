# Society Maintenance Tracker

An enterprise-ready, production-grade **Society Maintenance Tracker** built using the MERN Stack (MongoDB, Express, React, Node.js, and TypeScript). This system features a role-based workflow (Resident, Admin, Maintenance Staff) with natural language category suggestion, priority prediction, duplicate detection, Excel/PDF exports, automatic SLA breach escalations, and real-time Socket.IO notifications.

---

## 🚀 Key Features

### 🔐 Authentication & Security
- **JWT Session Tokens**: Secure HttpOnly cookies with Auto-Refresh Token Interceptors.
- **failed attempts lock**: Accounts lock automatically for 30 minutes after 5 failed login attempts to prevent brute-force attacks.
- **Email Verification**: User registration triggers automated verification emails.
- **Helmet & Rate Limiting**: Production-ready headers and API request throttling.
- **Audit Logging**: Logs all administration actions, status updates, and login timestamps.

### 🏢 Portals & Workflows
- **Resident Portal**: 
  - Raise complaints with a drag-and-drop multiple image uploader.
  - Track complaint timeline stepper logs.
  - Rate and comment on resolved tickets to close them.
  - Interactive notice board with comment threads and post likes.
- **Admin Portal**:
  - Live statistics dashboard showing trends, category pie shares, and staff ratings.
  - Advanced datagrid supporting pagination, filters, and checkboxes for bulk status/priority updates.
  - Schedule specialist technicians to resolve tickets.
  - Pin important announcements to broadcast email notifications.
- **Staff Portal**:
  - Task board showing daily assigned jobs.
  - Upload before/after photos and complete repairs.
  - Toggle duty availability status.

### 🧠 Local NLP AI Copilot
- **Auto-Category Suggestion**: Suggests complaint categories based on descriptive keywords.
- **Priority Predictor**: Analyzes severity vocabulary (e.g. *flood*, *smoke*, *short-circuit*) to set priority levels.
- **Duplicate Prevention**: Jaccard overlaps detect similar active complaints in the building and warn residents before filing duplicate tickets.

### 📊 Document Generation & Jobs
- **Spreadsheet Exports**: Generates formatted Excel reports with styled priority and status indicators.
- **PDF Summary Sheets**: Generates official summaries and prints reports.
- **SLA Cron Job**: Hourly/Daily background job escalates unserviced overdue tickets to "Urgent" priority and alerts administrators.
- **QR Code Tracker**: Generates scan links for mobile-friendly ticket details.

---

## 🛠️ Technology Stack

### Backend
- **Node.js & Express.js** (ES Modules)
- **Mongoose ODM & MongoDB Atlas**
- **Socket.IO** (Real-Time notification events)
- **Node-Cron** (Background escalations)
- **PDFKit & ExcelJS** (Document exporter)
- **Winston Logger** (Unified file and console tracking)

### Frontend
- **React 19 & Vite**
- **TypeScript**
- **Tailwind CSS** (Aesthetic dark/light layout)
- **TanStack Query** (React Query state cache)
- **React Hook Form & Zod** (Form validations)
- **Recharts** (Analytics bar/pie visualizations)
- **React Hot Toast** (Push toasts)

---

## 📂 Directory Structure

```
society-maintenance-tracker/
├── backend/
│   ├── config/          # DB, Cloudinary connection configs
│   ├── controllers/     # Route controller logic (Auth, Complaint, Notice, Analytics, Staff)
│   ├── models/          # Mongoose database schemas & index rules
│   ├── routes/          # Express API route endpoints
│   ├── middlewares/     # Auth checks, RBAC filters, error handlers, upload helpers
│   ├── services/        # Email, Local NLP AI, PDF, Excel generator scripts
│   ├── validators/      # express-validator schemas
│   ├── utils/           # Winston logger, Custom Error response wrapper
│   ├── jobs/            # SLA auto-escalation cron schedule
│   ├── seed/            # Seeder scripts
│   ├── app.js           # Express app settings
│   └── server.js        # Entry bootstrap point
├── frontend/
│   ├── src/
│   │   ├── components/  # Guard route controls, skeletons
│   │   ├── pages/       # Dashboard portals (Auth, Shared, Resident, Admin, Staff)
│   │   ├── layouts/     # Master responsive layouts (with Sidebar & Notification center)
│   │   ├── services/    # Axios API client (with auto refresh interceptors)
│   │   ├── store/       # React contexts (AuthContext, ThemeContext, SocketContext)
│   │   ├── routes/      # React Router mapping
│   │   └── assets/      # Base HSL index stylesheet and image logos
└── docker-compose.yml   # Multi-container registry map
```

---

## ⚙️ Quick Start Guide

### Prerequisites
- [Node.js v18+](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) (running locally at `mongodb://127.0.0.1:27017/`)

### Setup Instructions

1. **Clone & Extract**:
   Place the project files in your workspace directory.

2. **Database Seeding**:
   Open a terminal and navigate to the backend folder to run the seed script:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   *This seeds standard categories, sample announcements, residents, specialized staff users, and administrator profiles.*

3. **Start Backend Server**:
   ```bash
   npm run dev
   ```
   The backend boots on [http://localhost:5000](http://localhost:5000).

4. **Start Frontend Server**:
   Open a new terminal window:
   ```bash
   cd frontend
   npm install --legacy-peer-deps
   npm run dev
   ```
   The Vite React dev server starts on [http://localhost:5173](http://localhost:5173).

---

## 👥 Seed Accounts Credentials

Log in to the dashboard using these seeded user credentials:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@society.com` | `Admin@123` | Can assign staff, post noticeboard pins, view charts. |
| **Resident** | `john@gmail.com` | `Resident@123` | Flat A-101. Can raise complaints and run AI assist checks. |
| **Resident (Unverified)** | `bob@gmail.com` | `Resident@123` | Flat C-502. Testing unverified banner warnings. |
| **Staff (Plumber)** | `plumber@society.com` | `Staff@123` | Plumbing specialist. Can accept jobs, upload before/after photos. |
| **Staff (Electrician)** | `sparky@society.com` | `Staff@123` | Electrical specialist. |

---

## 🐳 Docker Deployment

To launch the multi-container stack (React frontend served by Nginx + Node backend + MongoDB database) in one command:
```bash
docker-compose up --build
```
- Frontend portal: [http://localhost](http://localhost) (mapped on port 80)
- Backend server: [http://localhost:5000](http://localhost:5000)
- MongoDB Database: [http://localhost:27017](http://localhost:27017)

# SysGuard - AI-Powered Smart Log & Support Ticket Management System

SysGuard is a centralized platform designed to monitor system background logs, ingest customer support tickets, and leverage a local Large Language Model (LLM) via LM Studio to automatically classify (Priority & Category) and route incidents while providing real-time UI streams and push notifications.

## 🚀 Key Features

*   **Real-time Socket.io Sync**: View logs, tickets, and notifications streaming in real-time on a premium dark glassmorphism dashboard.
*   **Local AI Classification**: Seamless integration with LM Studio (Llama-3, Mistral, Qwen, etc.) running on a local port (`http://localhost:1234/v1`) for privacy-first analysis.
*   **Rule-Based AI Fallback**: If the local LLM is offline, the backend seamlessly switches to a rule-based matching engine to preserve full functionality.
*   **FCM & Mock Notification system**: Dispatches real-time push alerts. If no Firebase certificate is loaded, it falls back to terminal and WebSocket mock logs automatically.
*   **Background log simulator**: Periodic background server simulation triggers system errors every 20 seconds, letting you inspect the analysis pipeline immediately.

---

## 🛠️ Tech Stack

*   **Backend**: NestJS, Prisma ORM, Socket.io, Firebase Admin SDK, Axios.
*   **Database**: SQLite (Zero-config local database).
*   **Frontend**: Vite + React, Tailwind-free premium glassmorphism CSS, Lucide icons, Socket.io-client.
*   **AI Engine**: Local LLM API compatibility (OpenAI spec) via LM Studio.

---

## ⚙️ Project Setup

Ensure you have [Node.js](https://nodejs.org) (v18+) installed.

### 1. LM Studio Setup (Optional but recommended)
1. Download and run [LM Studio](https://lmstudio.ai/).
2. Download any lightweight LLM (e.g. `meta-llama-3-8b-instruct` or `qwen-2.5-7b-instruct`).
3. Click the **Local Server** icon on the left tab.
4. Start the server (default port `1234`).
5. *Note: If LM Studio is not running, SysGuard will automatically use its internal regex-based rule analyzer.*

### 2. Backend Installation & Start
Open a terminal in the `backend` folder:
```bash
# 1. Install dependencies
npm install

# 2. Run database migrations to initialize SQLite
npx prisma migrate dev --name init

# 3. Start development server
npm run start:dev
```
The backend will run on `http://localhost:3001`.

### 3. Frontend Installation & Start
Open a terminal in the `frontend` folder:
```bash
# 1. Install dependencies
npm install

# 2. Start Dev server
npm run dev
```
The frontend will run on `http://localhost:5173`.

---

## 📂 Project Architecture

```
sysguard/
├── backend/                  # NestJS server
│   ├── prisma/               # SQLite migrations and schema
│   └── src/
│       ├── ai/               # Local LLM connector
│       ├── gateway/          # Socket.io WebSockets
│       ├── logs/             # Ingestion & Poller simulation
│       ├── notifications/    # Firebase Admin SDK & Mock Alerts
│       └── tickets/          # Support tickets management
└── frontend/                 # Vite React Client
    ├── src/
    │   ├── App.tsx           # Dashboard UI
    │   └── index.css         # Glassmorphic Styling System
    └── index.html            # Main Entry point
```

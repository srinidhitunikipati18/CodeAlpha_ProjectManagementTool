# TaskFlow — Project Management System

> **CodeAlpha Full Stack Development Internship — Task 3: Project Management Tool**

TaskFlow is a full-stack SaaS project management web application inspired by **Trello** and **Asana**. Teams can create group projects, invite collaborators, manage tasks on a drag-and-drop Kanban board, track real-time completion progress, and communicate through threaded task comments backed by **MongoDB** and **Express.js**.

---

## Key Features

- **Secure Authentication & Account Management**
  - User registration, login, and logout with **JWT** authentication and **bcryptjs** password hashing (plain-text passwords are never stored or returned)
  - Protected frontend routes and Express authentication middleware
  - Profile management (avatar color, bio, job title) and Settings (Light/Dark theme, compact board density, notifications, password change)
- **Group Project Management**
  - Create, view, edit, and delete group projects with custom keys, color accents, statuses, and due dates
  - Invite and remove project members by email with owner/member access control
  - Live project completion percentage and task breakdowns
- **Trello/Asana-Style Task Board**
  - Organized 3-column Kanban board (**To Do**, **In Progress**, **Completed**) plus a sortable **List View** toggle
  - HTML5 drag-and-drop card transitions and quick status selectors
  - Create, edit, and delete tasks with descriptions, **Low / Medium / High** priorities, due dates (with overdue indicators), tags, and member assignment
  - Search and filter by project, priority, status, and **Assigned to Me**
- **Task Details & Team Comments**
  - Dedicated task workspace for editing details and discussing work
  - Add, edit, and delete comments with commenter avatars, names, and timestamps stored in MongoDB
- **Live SaaS Dashboard**
  - Real-time metrics computed directly from MongoDB: Total Projects, Total Tasks, Pending Tasks, In-Progress Tasks, Completed Tasks, Completion Rate, Priority Breakdown, Recent Projects, Focus Tasks, and Recent Team Activities

---

## Technology Stack

- **Frontend:** React 18, React Router v6, Vite, Lucide Icons, HTML5, CSS3 (Responsive SaaS Design System with Light/Dark themes)
- **Backend:** Node.js, Express.js, REST API, Helmet, CORS
- **Database:** MongoDB, Mongoose (supports `MONGO_URI` for MongoDB Atlas or local MongoDB, plus automatic `mongodb-memory-server` fallback for zero-setup local dev & testing)
- **Security:** JWT (`jsonwebtoken`), `bcryptjs`, centralized validation & error handling

---

## Application Pages (11 Views)

| Page | Route | Description |
| --- | --- | --- |
| Landing Page | `/` | SaaS marketing overview, interactive board preview, and CTA |
| Register Page | `/register` | New user onboarding with validation |
| Login Page | `/login` | JWT login with quick Demo Sign In option |
| Main Dashboard | `/dashboard` | Live statistics, progress bar, recent projects, and activity feed |
| Projects Page | `/projects` | Searchable, filterable grid of group projects |
| Create Project Page | `/projects/new` | Create project with key, color swatches, and member invites |
| Project Details Page | `/projects/:id` | Overview, progress metrics, member management, edit/delete |
| Task Management Board | `/board`, `/projects/:id/board` | Drag-and-drop Kanban board + List view + multi-filter toolbar |
| Task Details Page | `/tasks/:id` | Full task editor + threaded MongoDB comments |
| User Profile Page | `/profile` | Personal profile customization and assigned tasks list |
| Settings Page | `/settings` | Light/Dark theme, workspace preferences, password update |

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and customize as needed:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
USE_MEMORY_DB_FALLBACK=true
JWT_SECRET=replace_with_a_strong_random_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

> **Note:** If a local MongoDB daemon is not running at `MONGO_URI` and `USE_MEMORY_DB_FALLBACK=true`, the backend automatically boots an isolated `mongodb-memory-server` instance and seeds demo workspace data on startup.

### 3. Run in Development Mode

```bash
npm run dev
```

- **Frontend (Vite):** http://localhost:5173
- **Backend API:** http://localhost:5000

### 4. Production Build & Start

```bash
npm run build
npm start
```

### 5. Run Automated Integration Tests

```bash
npm test
```

---

## Demo Workspace Credentials

When starting with an empty database, TaskFlow seeds sample team accounts, projects, tasks, and comments:

- **Email:** `demo@taskflow.app`
- **Password:** `password123`

---

## REST API Overview

- `GET /api/health` — Service and database status
- `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me`
- `PUT /api/auth/profile` · `PUT /api/auth/settings` · `PUT /api/auth/password`
- `GET /api/users` — Search registered users for project invitations
- `GET /api/dashboard` — Live MongoDB metrics, recent projects, focus tasks, and activities
- `GET /api/projects` · `POST /api/projects` · `GET /api/projects/:id` · `PUT /api/projects/:id` · `DELETE /api/projects/:id`
- `POST /api/projects/:id/members` · `DELETE /api/projects/:id/members/:memberId`
- `GET /api/tasks` · `POST /api/tasks` · `GET /api/tasks/:id` · `PUT /api/tasks/:id` · `PATCH /api/tasks/:id/status` · `DELETE /api/tasks/:id`
- `GET /api/comments/task/:taskId` · `POST /api/comments/task/:taskId` · `PUT /api/comments/:id` · `DELETE /api/comments/:id`

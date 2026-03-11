# 🚀 Scalable Multi-Tenant MERN SaaS Platform

A production-oriented **multi-tenant SaaS platform** built using the MERN stack. The system is designed to support multiple organizations on a single platform with strict tenant isolation, secure authentication, quota enforcement, and complete team collaboration capabilities.

---

## 📌 Overview

This platform enables organizations to manage teams and core resources in an isolated, secure, and scalable environment.

Each organization operates as an independent **tenant**, ensuring that users can only access data belonging to their organization.

The application implements real-world SaaS patterns including authentication flows, usage limits, invitations, audit logging, and role-aware UI behaviour.

---

## ⭐ Core Platform Features

### 🔐 1. Authentication System

- User registration & login
- JWT‑based authentication (**Access + Refresh Tokens**)
- Password hashing using **bcrypt**
- Secure protected backend routes

---

### 🏢 2. Multi‑Tenant Architecture

- Each user belongs to an **organization (tenant)**
- All resources are linked using `orgId` for strict data isolation
- Middleware ensures no data is accessed without tenant validation
- Frontend UI displays only **organization‑scoped data**

---

### 👥 3. Role‑Based Access Control (RBAC)

Three primary roles:

- **Admin** → Manage users, organization settings, usage limits
- **Manager** → Create & manage core resources
- **Member** → View / update assigned items

Additional implementation details:

- Route‑level authorization middleware
- Role‑aware UI rendering

---

### 📦 4. Core Resource Management (Primary SaaS Functionality)

- Full **CRUD APIs** for main resources (projects / tasks / workspaces)
- Audit metadata stored:
  - `createdBy`
  - `createdAt`
- Soft delete support
- UI flows implemented for:
  - Resource listing
  - Resource detail view
  - Create & edit operations

---

### 📊 5. Usage Limits & Quota Enforcement

Business logic implemented at organization level:

- Per‑organization usage tracking
- Enforced limits such as:
  - Maximum users
  - Maximum projects / resources
- Meaningful error responses when limits are exceeded
- Usage indicators displayed in **Admin dashboard**

---

### ✉️ 6. Team Management & Invitation System

- Invite users via secure token / email flow
- Role assignment during onboarding
- Activate / deactivate users
- Admin‑controlled user management interface

---

### 📜 7. Audit Logs & Activity Tracking

- Logs important system actions:
  - Resource creation
  - Deletion
  - Invitations
  - User actions
- Dedicated **Admin activity log page**
- Improves accountability and debugging capabilities

---

## 🏗️ Tech Stack

### Backend

- Node.js
- Express.js
- MongoDB + Mongoose
- JWT Authentication
- bcrypt

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- PostCSS & Autoprefixer

### Dev & Infrastructure

- Git & GitHub
- dotenv configuration

---

## 📂 Backend Project Structure

```
src/
 ├── controllers/
 ├── routes/
 ├── middleware/
 ├── models/
 ├── utils/
 └── server.js
```

---

## ⚙️ Running the Project Locally

### 1. Clone Repository

```
git clone <repo-url>
cd <project-folder>
```

### 2. Install Dependencies

```
npm install
```

### 3. Start Backend Server

```
node server.js
```

### 4. Start Frontend (React + Vite)

```
npm run dev
```

### 5. Environment Variables

Create a `.env` file:

```
PORT=
MONGO_URI=
JWT_SECRET=
JWT_REFRESH_SECRET=
```

---

## 📈 Scalability Considerations

- Tenant‑aware database querying using indexed `orgId`
- Middleware‑driven security enforcement
- Stateless JWT authentication
- Modular backend layering for future service extraction

---

## 🔮 Possible Future Enhancements

- Multi‑organization switching for users
- Subscription & billing integration
- Redis caching layer
- Background job queues (emails, logs processing)
- Microservices decomposition

---

## 👨‍💻 Author

Built to explore and implement **real‑world scalable SaaS architecture patterns** using the MERN stack.


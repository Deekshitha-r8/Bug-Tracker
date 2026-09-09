# 🐛 Bug Tracking System

A comprehensive full-stack bug tracking application built as an internship portfolio project. This system demonstrates modern web development practices with role-based access control, real-time bug management, and detailed audit trails.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Database Schema](#database-schema)
- [Bug Workflow](#bug-workflow)
- [Getting Started](#getting-started)
- [API Documentation](#api-documentation)
- [Demo Accounts](#demo-accounts)
- [Testing](#testing)
- [Project Structure](#project-structure)

---

## ✨ Features

### Core Functionality
- ✅ **User Management** - Registration and login with secure password validation
- ✅ **Role-Based Access Control** - Three distinct roles: Admin, Developer, Tester
- ✅ **Bug Management** - Create, assign, update, and delete bugs
- ✅ **Priority System** - Four priority levels: Low, Medium, High, Critical
- ✅ **Status Workflow** - Complete lifecycle management (Open → Closed)

### Advanced Features
- 💬 **Comments & Discussion** - Collaborate on bugs with threaded comments
- 📊 **Audit Trail** - Complete history of all bug state changes
- 🔍 **Search & Filter** - Search by title/description, filter by status and priority
- 📈 **Dashboard Analytics** - Real-time statistics and bug distribution
- 🔐 **JWT Authentication** - Secure token-based authentication
- 🛠️ **REST API** - Fully functional RESTful API design
- ✔️ **Automated Testing** - Basic test suite for API validation
- 🗂️ **Git-Friendly** - Well-organized project structure with proper .gitignore

---

## 🛠️ Tech Stack

```
Frontend:
├── HTML5
├── CSS3
└── JavaScript (Vanilla)

Backend:
├── Node.js
├── Express.js
├── JWT (Authentication)
└── bcryptjs (Password Hashing)

Database:
└── MySQL

Tools & Utilities:
├── dotenv (Configuration)
├── REST APIs
└── Postman (API Testing)
```

---

## 🏗️ System Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Client Browser]
    B[Express Server]
    C[MySQL Database]
    D[JWT Authentication]
    E[Business Logic]

    A -->|HTTP Requests| B
    B -->|Verify Token| D
    D -->|Valid/Invalid| B
    B -->|Process Logic| E
    E -->|Query/Update| C
    C -->|Results| E
    E -->|JSON Response| B
    B -->|HTTP Response| A

    style A fill:#e1f5ff
    style B fill:#fff3e0
    style C fill:#f3e5f5
    style D fill:#e8f5e9
    style E fill:#fce4ec
```

### Request Flow Diagram

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database
    participant JWT

    User->>Frontend: Enter Credentials
    Frontend->>Backend: POST /api/auth/login
    Backend->>Database: Query User by Email
    Database-->>Backend: User Data
    Backend->>JWT: Verify Password & Create Token
    JWT-->>Backend: JWT Token
    Backend-->>Frontend: Token + User Info
    Frontend->>Frontend: Store Token (localStorage)
    
    Frontend->>Backend: GET /api/bugs (with Token)
    Backend->>JWT: Verify Token
    JWT-->>Backend: Valid Token
    Backend->>Database: Query Bugs
    Database-->>Backend: Bugs List
    Backend-->>Frontend: Bugs Data (JSON)
    Frontend->>User: Display Bugs
```

### Module Architecture

```mermaid
graph LR
    A[Express App] --> B[Auth Module]
    A --> C[User Module]
    A --> D[Bug Module]
    A --> E[Comment Module]
    A --> F[Dashboard Module]

    B --> B1[Register]
    B --> B2[Login]
    B --> B3[Token Verification]

    D --> D1[Create Bug]
    D --> D2[Update Bug]
    D --> D3[Get Bugs]
    D --> D4[Delete Bug]

    E --> E1[Add Comment]
    E --> E2[Get Comments]

    F --> F1[Get Statistics]

    C --> C1[Get Users]

    style A fill:#fff9c4
    style B fill:#c8e6c9
    style C fill:#c8e6c9
    style D fill:#c8e6c9
    style E fill:#c8e6c9
    style F fill:#c8e6c9
```

---

## 🗄️ Database Schema

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ BUGS : "reports"
    USERS ||--o{ BUGS : "assigned_to"
    USERS ||--o{ COMMENTS : "writes"
    USERS ||--o{ BUG_HISTORY : "creates"
    BUGS ||--o{ COMMENTS : "has"
    BUGS ||--o{ BUG_HISTORY : "tracks"

    USERS {
        int id PK
        string name
        string email UK
        string password
        enum role "admin|developer|tester"
        timestamp created_at
    }

    BUGS {
        int id PK
        string title
        text description
        enum priority "Low|Medium|High|Critical"
        enum status "Open|Assigned|In Progress|Fixed|Tested|Closed"
        int reported_by FK
        int assigned_to FK "nullable"
        timestamp created_at
        timestamp updated_at
    }

    COMMENTS {
        int id PK
        int bug_id FK
        int user_id FK
        text comment
        timestamp created_at
    }

    BUG_HISTORY {
        int id PK
        int bug_id FK
        int user_id FK
        string action
        string old_value "nullable"
        string new_value
        timestamp created_at
    }
```

### Table Descriptions

| Table | Purpose |
|-------|---------|
| **users** | Stores user accounts with roles (admin, developer, tester) |
| **bugs** | Core bug records with priority, status, and assignment |
| **comments** | Collaborative comments and discussions on bugs |
| **bug_history** | Audit trail - tracks all changes to bugs |

---

## 📊 Bug Workflow

The system implements a structured workflow with clear state transitions:

```mermaid
stateDiagram-v2
    [*] --> Open: Bug Reported
    Open --> Assigned: Assigned to Developer
    Open --> Closed: Won't Fix/Duplicate
    
    Assigned --> InProgress: Work Started
    Assigned --> Open: Unassigned
    
    InProgress --> Fixed: Code Complete
    InProgress --> Assigned: Blocked/Needs Review
    
    Fixed --> Tested: QA Verification
    Fixed --> InProgress: Test Failed
    
    Tested --> Closed: Verified
    Tested --> InProgress: Issues Found
    
    Closed --> [*]

    style Open fill:#ffebee
    style Assigned fill:#fff3e0
    style InProgress fill:#f3e5f5
    style Fixed fill:#e8f5e9
    style Tested fill:#e1f5ff
    style Closed fill:#f1f8e9
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v14 or higher)
- **MySQL Server** (via XAMPP, Docker, or standalone)
- **npm** (comes with Node.js)

### Installation

#### 1. Clone the Repository
```bash
git clone https://github.com/Deekshitha-r8/Bug-Tracker.git
cd Bug-Tracker
```

#### 2. Install Dependencies
```bash
npm install
```

#### 3. Set Up the Database

**Option A: Using XAMPP**
1. Start Apache and MySQL from XAMPP Control Panel
2. Open phpMyAdmin (http://localhost/phpmyadmin)
3. Click "Import" and select `database.sql`
4. Click "Go"

**Option B: Using Command Line**
```bash
mysql -u root -p < database.sql
```

#### 4. Environment Configuration

Create a `.env` file in the project root:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=bugtracker

# JWT Configuration
JWT_SECRET=your-secret-key-change-in-production

# Server Configuration
PORT=3000
```

#### 5. Start the Application
```bash
# Production mode
npm start

# Development mode with auto-reload
npm run dev
```

#### 6. Access the Application
Open your browser and navigate to:
```
http://localhost:3000
```

---

## 📚 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword",
  "role": "tester"
}
```

**Response (201):**
```json
{
  "message": "Registered successfully",
  "userId": 4
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Admin User",
    "email": "admin@example.com",
    "role": "admin"
  }
}
```

---

### Bug Management Endpoints

#### Get All Bugs
```http
GET /api/bugs?status=Open&priority=High&search=login
Authorization: Bearer {token}
```

**Query Parameters:**
- `status` - Filter by status (Open, Assigned, In Progress, Fixed, Tested, Closed)
- `priority` - Filter by priority (Low, Medium, High, Critical)
- `search` - Search in title and description

**Response (200):**
```json
[
  {
    "id": 1,
    "title": "Login button not working",
    "description": "The login button on the homepage is not responsive",
    "priority": "High",
    "status": "Open",
    "reported_by": 2,
    "assigned_to": null,
    "reporter_name": "Developer User",
    "assignee_name": null,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  }
]
```

#### Create Bug
```http
POST /api/bugs
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "Database connection timeout",
  "description": "App crashes when database is slow to respond",
  "priority": "Critical",
  "assigned_to": 3
}
```

**Response (201):**
```json
{
  "message": "Bug created",
  "bugId": 5
}
```

#### Get Single Bug
```http
GET /api/bugs/{id}
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "id": 1,
  "title": "Login button not working",
  "description": "The login button on the homepage is not responsive",
  "priority": "High",
  "status": "Open",
  "reported_by": 2,
  "assigned_to": null,
  "reporter_name": "Developer User",
  "assignee_name": null,
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

#### Update Bug
```http
PUT /api/bugs/{id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "In Progress",
  "priority": "Medium",
  "assigned_to": 3
}
```

**Response (200):**
```json
{
  "message": "Bug updated"
}
```

#### Delete Bug
```http
DELETE /api/bugs/{id}
Authorization: Bearer {token}
```
⚠️ **Admin only**

**Response (200):**
```json
{
  "message": "Bug deleted"
}
```

---

### Comments Endpoints

#### Add Comment
```http
POST /api/bugs/{id}/comments
Authorization: Bearer {token}
Content-Type: application/json

{
  "comment": "I can reproduce this issue on Chrome"
}
```

**Response (201):**
```json
{
  "message": "Comment added",
  "commentId": 12
}
```

#### Get Comments
```http
GET /api/bugs/{id}/comments
Authorization: Bearer {token}
```

**Response (200):**
```json
[
  {
    "id": 1,
    "comment": "This is a critical issue",
    "created_at": "2024-01-15T11:00:00Z",
    "name": "Developer User",
    "role": "developer"
  }
]
```

---

### History & Dashboard Endpoints

#### Get Bug History
```http
GET /api/bugs/{id}/history
Authorization: Bearer {token}
```

**Response (200):**
```json
[
  {
    "action": "Status changed",
    "old_value": "Open",
    "new_value": "In Progress",
    "created_at": "2024-01-15T12:00:00Z",
    "name": "Developer User"
  }
]
```

#### Get Dashboard Statistics
```http
GET /api/dashboard/stats
Authorization: Bearer {token}
```

**Response (200):**
```json
{
  "total": 15,
  "open_count": 3,
  "assigned_count": 2,
  "progress_count": 4,
  "fixed_count": 3,
  "tested_count": 2,
  "closed_count": 1,
  "critical_count": 2
}
```

---

## 👥 Demo Accounts

The database is pre-populated with three demo users. Use these credentials to explore the system:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@example.com` | `password123` |
| **Developer** | `developer@example.com` | `password123` |
| **Tester** | `tester@example.com` | `password123` |

### Role Permissions

| Action | Admin | Developer | Tester |
|--------|-------|-----------|--------|
| Create Bug | ✅ | ✅ | ✅ |
| View All Bugs | ✅ | ✅ | ✅ |
| Assign Bug | ✅ | ✅ | ✅ |
| Update Bug Status | ✅ | ✅ | ✅ |
| Delete Bug | ✅ | ❌ | ❌ |
| View Dashboard | ✅ | ✅ | ✅ |
| Comment on Bug | ✅ | ✅ | ✅ |

---

## ✅ Testing

### Run Automated Tests
```bash
npm test
```

### Manual Testing with Postman

1. **Import Endpoints** - Import the provided Postman collection (if available)
2. **Set Base URL** - `http://localhost:3000`
3. **Authentication** - Include the JWT token in the Authorization header:
   ```
   Authorization: Bearer {your-token-here}
   ```

### Suggested Test Scenarios

1. **Authentication Flow**
   - Register a new user
   - Login with credentials
   - Verify token expiry after 2 hours

2. **Bug Management**
   - Create a bug
   - Assign it to a developer
   - Update status through workflow
   - Delete a bug (admin only)

3. **Comments & History**
   - Add multiple comments
   - Verify history records all changes
   - Check comment timestamps

4. **Search & Filter**
   - Filter bugs by status
   - Filter bugs by priority
   - Search by keyword

---

## 📁 Project Structure

```
Bug-Tracker/
├── server.js                 # Express server & API endpoints
├── database.sql             # Database schema & sample data
├── package.json             # Project dependencies
├── .env                     # Environment configuration (create this)
├── .gitignore              # Git ignore rules
├── public/                 # Frontend files (if present)
│   ├── index.html
│   ├── css/
│   └── js/
├── README.md               # This file
└── node_modules/           # Dependencies (auto-generated)
```

---

## 🔒 Security Features

- ✅ **Password Hashing** - bcryptjs with salt rounds
- ✅ **JWT Tokens** - Secure token-based authentication
- ✅ **Token Expiry** - 2-hour token lifetime
- ✅ **Role-Based Authorization** - Enforced at endpoint level
- ✅ **SQL Parameterization** - Protection against SQL injection
- ✅ **Environment Variables** - Sensitive data in .env file
- ✅ **Input Validation** - Required field checks
- ✅ **Error Handling** - Secure error messages

---

## 🤝 Contributing

This is a portfolio project. Feel free to fork and enhance it with:
- Additional features (notifications, bulk operations, etc.)
- UI/UX improvements
- Performance optimizations
- Advanced testing frameworks
- Docker containerization
- CI/CD pipeline

---

## 📝 License

This project is open source and available under the MIT License.

---

## 📞 Support

For issues or questions about this project:
1. Check existing GitHub issues
2. Review the API documentation above
3. Refer to database schema for data structure
4. Test endpoints using Postman

---

## 🎓 Learning Resources

This project demonstrates:
- RESTful API design patterns
- Node.js & Express.js best practices
- MySQL database design & normalization
- JWT authentication implementation
- Role-based access control (RBAC)
- Audit trail implementation
- Error handling strategies

---

**Happy Bug Tracking! 🐛✨**

*Last Updated: September 2026*

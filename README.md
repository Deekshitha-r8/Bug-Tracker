# Bug Tracking System

A full-stack bug tracking application designed as an internship portfolio project.

## Features
- User registration and login with password validation
- Role-based access: admin, developer, tester
- Create, assign and update bugs
- Priority and status workflow
- Comments on bugs
- Bug history/audit trail
- Search and filter bugs
- Admin dashboard statistics
- REST API
- Basic automated API tests
- MySQL database
- Git-friendly project structure

## Tech Stack
- Node.js
- Express.js
- MySQL
- HTML5 / CSS3 / JavaScript
- REST APIs
- JWT authentication
- Postman-friendly endpoints

## Bug Workflow
Open -> Assigned -> In Progress -> Fixed -> Tested -> Closed

## Setup

1. Install Node.js.
2. Start MySQL from XAMPP.
3. Create/import the database:
   - Open phpMyAdmin
   - Import `database.sql`
4. In `server.js`, update the MySQL credentials if required.
5. Open a terminal in this folder and run:

```bash
npm install
npm start
```

6. Open:
`http://localhost:3000`

## Demo Accounts
The database contains sample users. Passwords are:
`password123`

- admin@example.com
- developer@example.com
- tester@example.com

## Main REST Endpoints

POST `/api/auth/register`
POST `/api/auth/login`

GET `/api/bugs`
POST `/api/bugs`
GET `/api/bugs/:id`
PUT `/api/bugs/:id`
DELETE `/api/bugs/:id`

POST `/api/bugs/:id/comments`
GET `/api/bugs/:id/comments`
GET `/api/bugs/:id/history`

GET `/api/dashboard/stats`

## Testing

Run:
```bash
npm test
```

You can also import/use the endpoints in Postman.

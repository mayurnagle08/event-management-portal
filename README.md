
# Event Management Portal

A full-stack web application for managing events, categories, media uploads and scheduled publishing. The application provides an admin dashboard for managing event content and user accounts.

## Technology Stack

- React.js – Frontend
- Node.js – Backend runtime
- Express.js – REST API
- PostgreSQL – Database
- Prisma ORM – Database operations
- JWT – Authentication
- Socket.IO – Real-time session management
- Multer – Image uploads
- Zod – Request validation

## Features

### Authentication
- Admin login and logout.
- JWT-based authentication.
- Password hashing using bcrypt.
- Single active session per user.
- Real-time logout notification when the same account logs in from another browser.

### User Management
- Create additional user accounts.
- View registered users.
- Validate usernames and email addresses.
- Securely hash passwords before storing them.
- Admin-only access to user management APIs.

### Event Management
- Create and update events.
- Upload multiple event images.
- Assign events to categories.
- Schedule events for future publishing.
- View all events in the admin dashboard.
- Filter events by Published, Waiting and Trash.
- Soft delete, restore and permanently delete events.

### Category Management
- Create parent categories.
- Create nested subcategories.
- Retrieve the category hierarchy.
- Assign categories to events.

### Image Upload
- Multiple image upload support.
- Images served from the backend uploads directory.
- Event media information available through the API.

### Time Zone Handling
- Publish dates accepted as ISO 8601 timestamps.
- Dates stored and compared as UTC timestamps.
- Dates displayed according to the browser's local timezone.
- Future events remain unpublished until their scheduled time.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get logged-in user |
| POST | `/api/auth/logout` | User logout |

### User Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/admin/users` | Create a new user |
| GET | `/api/admin/users` | Get all users |

**Create User – Request Body**

```json
{
  "username": "admin2",
  "email": "admin2@example.com",
  "password": "Admin2@12345"
}
```

Both user management endpoints require admin authentication. The current implementation creates accounts with the ADMIN role.

### Categories

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/categories` | Get all categories |
| POST | `/api/categories` | Create category |
| DELETE | `/api/categories/:id` | Delete category |

### Events

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/events` | Get published events |
| POST | `/api/events` | Create event |
| PATCH | `/api/events/:id` | Update event |
| DELETE | `/api/events/:id` | Delete event |
| POST | `/api/events/:id/restore` | Restore deleted event |
| GET | `/api/admin/events` | Admin event listing |

### Admin Event Filters

```text
/api/admin/events?status=all
/api/admin/events?status=published
/api/admin/events?status=waiting
/api/admin/events?status=trash
```

## Installation and Setup

### Requirements
- Node.js
- npm
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/event-management-portal.git
cd event-management-portal
```

### 2. Backend setup

```bash
cd backend
npm install
```

## 1. Configure database

Create a PostgreSQL database:

CREATE DATABASE event_portal;

Copy `.env.example` to `backend/.env` and update `DATABASE_URL` and `JWT_SECRET`. Example:

DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/event_portal?schema=public" JWT_SECRET="use-a-long-random-secret" PORT=5000 CLIENT_URL="[http://localhost:5173](http://localhost:5173)"

### 3. Database setup

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

### 4. Start backend

```bash
npm run dev
```

Backend: `http://localhost:5000`

### 5. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Demo Login

For local evaluation:

Username: `admin`  
Password: `Admin@12345`

## Testing

The APIs can be tested using Postman.

Recommended test cases:

1. Login with the admin account.
2. Create additional user accounts.
3. Retrieve the user list.
4. Create parent and child categories.
5. Create an event with multiple images.
6. Verify Published and Waiting event filters.
7. Test event deletion and restoration.
8. Verify scheduled publishing.
9. Test login from two browsers using the same account.

## Author

**Mayur Nagle**

GitHub: https://github.com/mayurnagle08/event-management-portal

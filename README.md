# EventSphere

EventSphere is a MERN-stack web application for managing expos and trade shows. Organizers (admins) create expos and manage booths and schedules, exhibitors apply for booths and promote their company, and attendees discover exhibitors, bookmark sessions and send inquiries.

## Features

| Role | What they can do |
|---|---|
| **Admin (organizer)** | Create, edit and delete expos. Create booths. Review exhibitor applications (approve, or reject with a reason). Assign booths on a floor plan. Manage the session schedule (speaker, room, time). See a live dashboard (attendance, session popularity, booth traffic). Read feedback. Answer exhibitor support requests. |
| **Exhibitor** | Apply to an expo with company details, logo and documents. Keep a company profile. Choose a free booth after approval. See neighbouring exhibitors and their contact details. Message neighbours. Reply to attendee inquiries. Contact the organizers (support requests). Get notifications. |
| **Attendee** | Browse expos and schedules. Register for an expo. Bookmark sessions. Search and filter exhibitors. Send inquiries to exhibitors and read replies. Get notifications when a bookmarked session changes, and "starting soon" reminders for bookmarked sessions in the next 48 hours. |
| **Everyone** | Register, log in, reset a forgotten password, edit their account, send feedback. |

Other highlights: role-based access (JWT), password hashing (bcrypt), security headers (helmet), rate limiting, safe file uploads, automatic refresh of the dashboard, support chat and notifications, responsive design.

## Tech stack

- **Frontend:** React 19, React Router 7, Axios, Vite
- **Backend:** Node.js, Express 5, Mongoose 9
- **Database:** MongoDB
- **Security:** JSON Web Tokens, bcryptjs, helmet, express-rate-limit, multer (uploads)
- **Tests:** Node built-in test runner (`node:test`)

## Project structure

```
eventsphere/
├── client/                 React app (Vite)
│   └── src/
│       ├── api/            Axios instance
│       ├── components/     Navbar, Footer, FloorPlan, ProtectedRoute, ...
│       ├── context/        AuthContext (logged-in user)
│       └── pages/          Public, attendee, exhibitor pages and pages/admin/
└── server/                 Express API
    ├── middleware/         JWT auth and role checks
    ├── models/             Mongoose schemas
    ├── routes/             API routes
    ├── tests/              Automated tests
    ├── utils/              Helpers (notifications)
    └── uploads/            Uploaded logos and documents (created at runtime)
```

## Getting started

### 1. Requirements

- Node.js 20 or newer
- MongoDB (local install or a free MongoDB Atlas cluster)
- npm

### 2. Backend

```bash
cd server
npm install
```

Create a file named `.env` inside the `server` folder with this content:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/eventsphere
JWT_SECRET=put_a_long_random_secret_here
CLIENT_URL=http://localhost:5173
```

Then start the server:

```bash
npm run dev        # http://localhost:5000   (use npm start for normal mode)
```

When it works you will see `MongoDB connected` and `Server running on port 5000`.

### 3. Frontend

```bash
cd client
npm install
npm run dev        # http://localhost:5173
```

The frontend talks to `http://localhost:5000/api` by default. To use another address, create `client/.env` with `VITE_API_URL=https://your-server/api`.

### 4. Create the first admin

Public sign-up only creates **attendee** or **exhibitor** accounts (on purpose, so nobody can make themselves an admin).

1. Register a normal account in the app.
2. In MongoDB (Compass or `mongosh`) change its role:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

3. Log out and log in again. You will now see **Admin Panel** in the navigation bar.

## Environment variables (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Long random secret used to sign login tokens |
| `PORT` | No | Server port (default `5000`) |
| `CLIENT_URL` | No | Frontend address, used for CORS and the password reset link (default `http://localhost:5173`) |
| `NODE_ENV` | No | Set to `production` when deployed |

The server refuses to start if `MONGO_URI` or `JWT_SECRET` is missing. Never commit the `.env` file.

## Scripts

| Where | Command | Purpose |
|---|---|---|
| `server` | `npm run dev` | Start with auto-restart (nodemon) |
| `server` | `npm start` | Start normally |
| `server` | `npm test` | Run the automated tests (13 tests) |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Build the production frontend into `client/dist` |
| `client` | `npm run lint` | Check the code style |

## Try the app (walk-through)

1. Admin creates an expo and some booths (`A1`, `A2`, `B1`...).
2. Exhibitor registers, opens the expo and clicks **Apply as Exhibitor**.
3. Admin opens **Applications** and approves it.
4. Exhibitor opens **My Applications** and picks a booth (or the admin assigns one).
5. Admin adds sessions in **Schedule**.
6. Attendee registers for the expo, bookmarks a session and sends an inquiry to the exhibitor.
7. Exhibitor replies from **Inquiries**.

## Security notes

- Passwords are hashed with bcrypt. Login tokens expire after 7 days.
- Every protected route checks the token, and role-specific routes check the role.
- Users can only reply to inquiries and support requests that belong to them.
- Uploads accept only PNG, JPG, WEBP and PDF up to 2 MB, saved under random names.
- Login, register and forgot-password are rate limited against brute force.
- Password reset links are shown on screen only in development, because no email service is connected.

## Known limitations

- "Real-time" updates use polling (the page asks the server again every 10 to 30 seconds), not WebSockets.
- Attendees bookmark sessions; there is no separate session sign-up.
- No email service is connected yet.

## License

Educational project.
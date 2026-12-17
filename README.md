# College Club Management (MERN)

Manage clubs, students, memberships, events and activities.
**Stack:** MongoDB + Express + React (Vite) + Node.js, JWT auth, role-based access.

## Run it
Needs Node 18+ and MongoDB running locally (or an Atlas URI in `server/.env`).

```bash
# 1. API
cd server
cp .env.example .env
npm install
npm run seed      # demo users + sample data
npm run dev       # http://localhost:5000

# 2. Website (new terminal)
cd client
npm install
npm run dev       # http://localhost:5173
```

## Demo logins (from seed)
| Role | Email | Password |
|---|---|---|
| Admin | admin@college.edu | admin123 |
| Coordinator | coord@college.edu | coord123 |
| Student | student@college.edu | student123 |

## Roles
- **Admin** – everything, including deleting records, students and coordinators.
- **Coordinator** – add/edit clubs, events, activities, students; approve or reject membership requests.
- **Student** – view clubs/events/activities, request to join a club, see/leave own memberships. New sign-ups are always students.

## REST API (all but auth need `Authorization: Bearer <token>`)
| Resource | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Clubs, Events, Activities | `GET/POST /api/<name>`, `PUT/DELETE /api/<name>/:id` |
| Students, Coordinators | same CRUD (staff only) |
| Memberships | `GET/POST /api/memberships`, `PUT /:id` (staff), `DELETE /:id` |
| Dashboard | `GET /api/stats` |

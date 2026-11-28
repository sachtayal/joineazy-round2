# Joineazy Round 2 – Courses, Assignments & Group Submissions

An upgrade of the Round 1 prototype: a polished, responsive React UI, a course-based data model, individual and group assignments, and leader-only acknowledgment for groups.

**Stack:** React 18 (Vite) · Tailwind CSS · Recharts · Node.js + Express · PostgreSQL · JWT · Docker

- **Live app:** https://joineazy-round2-nu.vercel.app/login
- **API:** https://joineazy-round2-6ndj.onrender.com/api/health
- **GitHub:** https://github.com/sachtayal/joineazy-round2
- **Demo video:** To be added

## Screenshots

### Application screens

| Login | Student dashboard | Assignment page |
|---|---|---|
| <img width="280" src="https://github.com/user-attachments/assets/3ee2cd1c-24f5-4609-af68-6484ff093e5b" /> | <img width="280" src="https://github.com/user-attachments/assets/73e2c727-c516-41a6-bd10-cd3d3c9f7a0b" /> | <img width="280" src="https://github.com/user-attachments/assets/54ac0b35-7c58-4ef7-b055-76d1357f02be" /> |

### Professor and group management

| Professor dashboard | Group management | Submissions table |
|---|---|---|
| <img width="280" src="https://github.com/user-attachments/assets/917c5581-dca8-4241-96c6-a5ba10483c06" /> | <img width="280" src="https://github.com/user-attachments/assets/ef4760b3-3dac-4cb7-82ed-bee43b2cbe29" /> | <img width="280" src="https://github.com/user-attachments/assets/dcce257e-912d-488b-9c3f-6e52a66226ad" /> |

## What is new in Round 2

- **Courses:** Professors create courses; students enrol with a join code. Every assignment belongs to a course.
- **Individual vs Group assignments:** Each assignment declares its submission type.
- **Group leader acknowledgment:** Only the group leader can acknowledge a group assignment, and the acknowledgment is shared by every member instantly (one `submissions` row per group).
- **Leader management:** Transfer leadership, remove members, and automatic hand-over if the leader leaves.
- **Assignment lifecycle:** Open/Closed status, late detection, status filters, CSV export.
- **Dashboards:** Course card grids, up-next deadlines, progress rings, area/bar/donut charts.
- **UX polish:** Dark mode, skeleton loaders, toasts, animated progress, checkmark and confetti on acknowledgment, form validation with password strength meter, role-based redirect.

## UI/UX design choices (and why)

| Choice | Reason |
|---|---|
| Course cards in a responsive CSS grid, each with a generated SVG cover | Students think in courses first; distinct colours and patterns make a course recognisable at a glance and need no image uploads. |
| Progress rings and striped progress bars | Completion is the main thing both roles care about; motion makes changes noticeable. |
| Three-step status (Assigned → Upload → Acknowledge) on the assignment page | Makes the external OneDrive step explicit so students know what to do next. |
| Locked state with a plain-language reason | A non-leader sees why they cannot acknowledge, instead of a missing button. |
| Two-step confirmation modal | Acknowledgment cannot be undone and, for groups, affects everyone. |
| Crown badge on the leader's avatar | Leadership is visible everywhere: group panel, people list and submissions table. |
| Colour + text + icon for every status | Never relies on colour alone (accessibility). |
| Dark mode through CSS variables | One set of Tailwind colour tokens drives both themes. |
| Skeletons instead of spinners for page loads | Keeps the layout stable and feels faster; spinners are used only on buttons. |
| `prefers-reduced-motion` respected | Animations switch off for users who ask for it. |

## Run locally

### Docker (easiest)

```bash
docker compose up --build
```

- App: http://localhost:3000
- API: http://localhost:5000/api/health

### Without Docker

```bash
# Backend (needs PostgreSQL running)
cd backend
cp .env.example .env
npm install
npm run dev

# Frontend (second terminal)
cd frontend
npm install
npm run dev
```

Frontend development URL: http://localhost:5173

Tables and demo data are created on first start.

## Demo accounts

These are the local seeded demo credentials. The hosted professor password may differ.

| Role | Email | Password |
|---|---|---|
| Professor | prof@joineazy.test | Admin@123 |
| Students | aarav, diya, kabir, meera, rohan, sara, ishaan, tara `@student.test` | Student@123 |

Join codes for the seeded courses:

- `DBMS26`
- `WEB26`
- `ML26`

Aarav leads **Team Quasar** (DBMS) and **Team Pixel** (Web), so log in as Aarav to acknowledge group work, and as Diya to see the leader-only restriction.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | PostgreSQL database connection |
| `JWT_SECRET` | Backend | Token signing secret |
| `DB_SCHEMA` | Backend | PostgreSQL schema for Round 2 tables (default `round2`) so it can share a database with Round 1 without touching it |
| `ADMIN_SIGNUP_CODE` | Backend | Code needed to register as a professor |
| `ADMIN_EMAIL` | Backend | Seeded professor email |
| `ADMIN_PASSWORD` | Backend | Seeded professor password |
| `SEED_DEMO` | Backend | Set to `false` to skip demo data |
| `CORS_ORIGIN` | Backend | Frontend origin in production |
| `DATABASE_SSL` | Backend | Set to `true` for hosted PostgreSQL requiring SSL |
| `VITE_API_URL` | Frontend build | API base URL, e.g. `https://my-api.onrender.com/api` |

**Security note:** Never commit real `.env` files, database URLs, JWT secrets, or production passwords to GitHub.

## Deployment

### Backend and PostgreSQL – Render

- Repository: `sachtayal/joineazy-round2`
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Database: PostgreSQL
- Database schema: `round2`

Configure the required environment variables in the Render dashboard. Use the database's Internal Database URL and keep credentials private.

### Frontend – Vercel

- Repository: `sachtayal/joineazy-round2`
- Root directory: `frontend`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

Set the following environment variable:

```env
VITE_API_URL=https://joineazy-round2-6ndj.onrender.com/api
```

`vercel.json` rewrites all paths to `index.html` so deep links and refreshes work.

Set `CORS_ORIGIN` on the backend to:

```text
https://joineazy-round2-nu.vercel.app
```

Render's free tier sleeps when idle; the first request can take up to a minute.

## Database design

The assignment brief uses the term "collections"; this implementation uses PostgreSQL tables with foreign-key references.

```mermaid
erDiagram
    users ||--o{ courses : teaches
    users ||--o{ enrollments : enrols
    courses ||--o{ enrollments : has
    courses ||--o{ assignments : contains
    courses ||--o{ groups : has
    users ||--o{ groups : leads
    groups ||--o{ group_members : has
    users ||--o{ group_members : member
    assignments ||--o{ submissions : receives
    users ||--o{ submissions : acknowledges
    groups ||--o{ submissions : acknowledged_for
```

### Key database rules

- `UNIQUE (course_id, student_id)` on `group_members`: a student is in at most one group per course.
- `submissions` has a `CHECK` constraint ensuring exactly one of `student_id` or `group_id` is set.
- Partial unique indexes ensure an assignment can be acknowledged only once per student (individual) or once per group (group).
- Because a group acknowledgment is a single row keyed by group, every member reads the same row. The acknowledgment is reflected across all members without copying or syncing.

## API

All endpoints are under `/api`. Protected routes require a JWT in the `Authorization: Bearer <token>` header.

| Method & path | Role | Description |
|---|---|---|
| `POST /auth/register` · `POST /auth/login` | Public | Returns `{token, user, redirectTo}`; `redirectTo` is `/student` or `/professor` |
| `GET /auth/me` | Any | Current user |
| `GET /courses` | Any | Student: enrolled courses with progress. Professor: taught courses with stats |
| `POST /courses` | Professor | Create course (generates join code) |
| `POST /courses/join` | Student | Enrol using `{code}` |
| `GET /courses/:id` · `GET /courses/:id/people` | Member | Course detail; students with their groups |
| `GET /assignments/course/:courseId` | Member | Student: own status. Professor: assignment counts |
| `POST /assignments/course/:courseId` | Professor | Create assignment |
| `GET /assignments/:id` | Member | Detail; student gets group, status and `can_acknowledge` plus reason |
| `PUT /assignments/:id` | Professor | Edit, open or close assignment |
| `POST /assignments/:id/acknowledge` | Student | `{confirm:true}`. Individual: self. Group: leader only |
| `GET /assignments/:id/submissions?status=` | Professor | Per-student rows, filter by ACKNOWLEDGED, LATE, PENDING, OVERDUE, NO_GROUP |
| `GET /groups/course/:courseId/mine` | Student | My group in a course |
| `POST /groups/course/:courseId` | Student | Create group (creator becomes leader) |
| `POST /groups/:id/members` | Leader | Add member by email or ID; must be enrolled |
| `DELETE /groups/:id/members/:userId` | Leader / self | Remove member or leave (leadership auto-transfers) |
| `POST /groups/:id/leader` | Leader | Transfer leadership |
| `GET /analytics/student` · `GET /analytics/overview` | Student / Professor | Dashboard data |

Authorization is enforced on the server through role middleware, enrolment and ownership checks per course, and the leader rule in `POST /assignments/:id/acknowledge`.

## Component structure

```text
src/
  App.jsx                 Routes, role guards, app shell
  context.jsx             AuthProvider (JWT session), ToastProvider
  api.js                  Fetch wrapper
  ui.jsx                  Ring, Progress, Badge, Countdown, CoursePattern,
                          CourseCard, Modal, Confetti, Skeleton, etc.
  pages/
    Auth.jsx              Login / register with validation
    StudentDash.jsx       Stats, course grid, up-next, join course
    ProfDash.jsx          Stats, charts, course grid, create course
    Course.jsx             Tabs: assignments, my group, people
    GroupPanel.jsx         Create group, members, leader controls
    AssignmentForm.jsx    Create/edit modal
    Assignment.jsx        Student view and professor submissions table
```

## Project notes

- The Round 1 application is untouched.
- Round 2 stores its tables in the separate PostgreSQL `round2` schema.
- The project uses Docker Compose for local development.
- The live application is hosted on Vercel, with the API hosted on Render.
- Render's free service may sleep after inactivity, so the first request can take longer.

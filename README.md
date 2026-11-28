# Joineazy Round 2 – Courses, Assignments & Group Submissions

An upgrade of the Round 1 prototype: a polished, responsive React UI, a course-based data model, individual and group assignments, and leader-only acknowledgment for groups.

**Stack:** React 18 (Vite) · Tailwind CSS · Recharts · Node.js + Express · PostgreSQL · JWT · Docker

- **Live app:** _add your Vercel URL_
- **API:** _add your Render URL_`/api/health`
- **Demo video:** _add your Loom URL_

## Screenshots
Add your own captures to `docs/screenshots/` and keep these links.

| Login | Student dashboard | Assignment page |
|---|---|---|
| ![Login](<img width="959" height="438" alt="Screenshot 2026-11-28 100903" src="https://github.com/user-attachments/assets/3ee2cd1c-24f5-4609-af68-6484ff093e5b" />
) | ![Student](<img width="422" height="372" alt="Screenshot 2026-11-28 085556" src="https://github.com/user-attachments/assets/73e2c727-c516-41a6-bd10-cd3d3c9f7a0b" />
) | ![Assignment](<img width="428" height="312" alt="Screenshot 2026-11-28 084234" src="https://github.com/user-attachments/assets/54ac0b35-7c58-4ef7-b055-76d1357f02be" />

) |
| **Professor dashboard** | **Group management** | **Submissions table** |
| ![Prof](<img width="301" height="362" alt="Screenshot 2026-11-28 100515" src="https://github.com/user-attachments/assets/917c5581-dca8-4241-96c6-a5ba10483c06" />
) | ![Group](<img width="695" height="438" alt="Screenshot 2026-11-28 101432" src="https://github.com/user-attachments/assets/ef4760b3-3dac-4cb7-82ed-bee43b2cbe29" />
) | ![Submissions](<img width="710" height="437" alt="image" src="https://github.com/user-attachments/assets/dcce257e-912d-488b-9c3f-6e52a66226ad" />
) |

## What is new in Round 2
- **Courses:** professors create courses; students enrol with a join code. Every assignment belongs to a course.
- **Individual vs Group assignments:** each assignment declares its submission type.
- **Group leader acknowledgment:** only the group leader can acknowledge a group assignment, and the acknowledgment is shared by every member instantly (one `submissions` row per group).
- **Leader management:** transfer leadership, remove members, and automatic hand-over if the leader leaves.
- **Assignment lifecycle:** Open/Closed status, late detection, status filters, CSV export.
- **Dashboards:** course card grids, up-next deadlines, progress rings, area/bar/donut charts.
- **UX polish:** dark mode, skeleton loaders, toasts, animated progress, checkmark + confetti on acknowledgment, form validation with password strength meter, role-based redirect.

## UI/UX design choices (and why)
| Choice | Reason |
|---|---|
| Course cards in a responsive CSS grid, each with a generated SVG cover | Students think in courses first; distinct colours and patterns make a course recognisable at a glance and need no image uploads. |
| Progress rings and striped progress bars | Completion is the main thing both roles care about; motion makes changes noticeable. |
| Three-step status (Assigned → Upload → Acknowledge) on the assignment page | Makes the external OneDrive step explicit so students know what to do next. |
| Locked state with a plain-language reason | A non-leader sees *why* they cannot acknowledge, instead of a missing button. |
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
App: http://localhost:3000 · API: http://localhost:5000/api/health

### Without Docker
```bash
# backend (needs PostgreSQL running)
cd backend && cp .env.example .env && npm install && npm run dev
# frontend (second terminal)
cd frontend && npm install && npm run dev     # http://localhost:5173
```
Tables and demo data are created on first start.

### Demo accounts
| Role | Email | Password |
|---|---|---|
| Professor | prof@joineazy.test | Admin@123 |
| Students | aarav, diya, kabir, meera, rohan, sara, ishaan, tara `@student.test` | Student@123 |

Join codes for the seeded courses: `DBMS26`, `WEB26`, `ML26`. Aarav leads *Team Quasar* (DBMS) and *Team Pixel* (Web), so log in as Aarav to acknowledge group work, and as Diya to see the leader-only lock.

## Environment variables
| Var | Where | Purpose |
|---|---|---|
| DATABASE_URL, JWT_SECRET | backend | DB connection, token signing |
| DB_SCHEMA | backend | PostgreSQL schema for Round 2 tables (default `round2`) so it can share a database with Round 1 without touching it |
| ADMIN_SIGNUP_CODE | backend | Code needed to register as a professor |
| ADMIN_EMAIL, ADMIN_PASSWORD | backend | Seeded professor |
| SEED_DEMO=false | backend | Skip demo data |
| CORS_ORIGIN | backend | Frontend origin in production |
| DATABASE_SSL=true | backend | For hosted Postgres that needs SSL |
| VITE_API_URL | frontend build | API base, e.g. `https://my-api.onrender.com/api` |

## Deployment
- **Backend + PostgreSQL:** Render. Root directory `backend`, build `npm install`, start `npm start`. Set the variables above (`DATABASE_URL` from the Render database).
- **Frontend:** Vercel. Root directory `frontend`, set `VITE_API_URL`. `vercel.json` rewrites all paths to `index.html` so deep links and refreshes work.
- Set `CORS_ORIGIN` on the backend to the Vercel URL.

## Database design
Brief says "collections"; the stack requires PostgreSQL, so these are tables with foreign-key references.

```mermaid
erDiagram
  users ||--o{ courses : teaches
  users ||--o{ enrollments : "enrols (student)"
  courses ||--o{ enrollments : has
  courses ||--o{ assignments : contains
  courses ||--o{ groups : has
  users ||--o{ groups : leads
  groups ||--o{ group_members : has
  users ||--o{ group_members : "member of"
  assignments ||--o{ submissions : receives
  users ||--o{ submissions : "acknowledges (individual)"
  groups ||--o{ submissions : "acknowledged for (group)"
  users { int id PK
    text email UK
    text role "STUDENT|PROFESSOR" }
  courses { int id PK
    text code
    text join_code UK
    int professor_id FK }
  enrollments { int course_id PK
    int student_id PK }
  groups { int id PK
    int course_id FK
    int leader_id FK }
  group_members { int group_id PK
    int student_id PK
    int course_id "UNIQUE with student_id" }
  assignments { int id PK
    int course_id FK
    timestamptz due_date
    text onedrive_link
    text submission_type "INDIVIDUAL|GROUP"
    text status "OPEN|CLOSED" }
  submissions { int id PK
    int assignment_id FK
    int student_id FK "individual"
    int group_id FK "group"
    int acknowledged_by FK
    timestamptz acknowledged_at }
```

Key rules enforced in the database:
- `UNIQUE (course_id, student_id)` on `group_members`: a student is in at most one group per course.
- `submissions` has a `CHECK` that exactly one of `student_id` / `group_id` is set, plus partial unique indexes, so an assignment can be acknowledged only once per student (individual) or once per group (group).
- Because a group acknowledgment is a single row keyed by group, **every member reads the same row**, so the acknowledgment is reflected across all members with no copying or syncing.

## API (all under `/api`, JWT in `Authorization: Bearer <token>`)
| Method & path | Role | Description |
|---|---|---|
| POST /auth/register · /auth/login | public | Returns `{token, user, redirectTo}`; `redirectTo` is `/student` or `/professor` |
| GET /auth/me | any | Current user |
| GET /courses | any | Student: enrolled courses with progress. Professor: taught courses with stats |
| POST /courses | professor | Create course (generates join code) |
| POST /courses/join | student | `{code}` enrol |
| GET /courses/:id · /courses/:id/people | member | Course detail; students with their groups |
| GET /assignments/course/:courseId | member | Student: with my status. Professor: with counts |
| POST /assignments/course/:courseId | professor | Create assignment |
| GET /assignments/:id | member | Detail; student gets group, status and `can_acknowledge` + reason |
| PUT /assignments/:id | professor | Edit, open/close |
| POST /assignments/:id/acknowledge | student | `{confirm:true}`. Individual: self. Group: leader only |
| GET /assignments/:id/submissions?status= | professor | Per-student rows, filter by ACKNOWLEDGED, LATE, PENDING, OVERDUE, NO_GROUP |
| GET /groups/course/:courseId/mine | student | My group in a course |
| POST /groups/course/:courseId | student | Create group (creator becomes leader) |
| POST /groups/:id/members | leader | `{identifier}` email or ID; must be enrolled |
| DELETE /groups/:id/members/:userId | leader / self | Remove or leave (leadership auto-transfers) |
| POST /groups/:id/leader | leader | `{userId}` transfer leadership |
| GET /analytics/student · /analytics/overview | student / professor | Dashboard data |

Authorization is enforced on the server: role middleware on every route, enrolment/ownership checks per course, and the leader rule in `POST /assignments/:id/acknowledge`.

## Component structure
```
src/
  App.jsx            routes, role guards, app shell
  context.jsx        AuthProvider (JWT session), ToastProvider
  api.js             fetch wrapper
  ui.jsx             Ring, Progress, Badge, Countdown, CoursePattern, CourseCard, Modal, Confetti, Skeleton, ...
  pages/
    Auth.jsx         login / register with validation
    StudentDash.jsx  stats, course grid, up-next, join course
    ProfDash.jsx     stats, charts, course grid, create course
    Course.jsx       tabs: assignments, my group, people
    GroupPanel.jsx   create group, members, leader controls
    AssignmentForm.jsx  create/edit modal
    Assignment.jsx   student view (acknowledge flow) and professor view (submissions table)
```

## Notes
- The Round 1 app is untouched: Round 2 stores its tables in the `round2` schema.
- Render's free tier sleeps when idle; the first request can take up to a minute.

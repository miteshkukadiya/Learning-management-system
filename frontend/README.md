# LearnHub Frontend — Complete LMS

React + Vite (JavaScript, no TypeScript) frontend for the LearnHub LMS backend.
Every screen is wired to real backend endpoints — nothing is mocked.

## Setup

```bash
npm install
npm run dev
```

The app expects the backend running at `VITE_API_URL` in `.env` (defaults to
`http://localhost:5000/api`). To test checkout, set `VITE_RAZORPAY_KEY_ID` to
your Razorpay **public** key id (same value as backend's `RAZORPAY_KEY_ID`).

## Structure

```
src/
  components/
    instructor/   Course builder tabs (basic info, curriculum, quiz, students, analytics)
    layout/        Navbar, Footer
    routing/       ProtectedRoute (auth + role guard)
    ui/            Button, Input, CourseCard, Rating, Badge, ProgressRing, Skeleton, EmptyState
  context/         AuthContext (global auth state)
  hooks/           useAuth, useDebounce
  layouts/         MainLayout, AuthLayout, DashboardLayout, InstructorLayout, AdminLayout
  pages/
    auth/          Login, Register, ForgotPassword, ResetPassword
    courses/       CourseListing, CourseDetail, Checkout, Learn (player), QuizPage
    dashboard/     Overview, MyCourses, Wishlist, Certificates, Profile, Settings
    instructor/    InstructorOverview, InstructorCourses, CourseBuilder, InstructorQuizzes
    admin/         AdminOverview, AdminUsers, AdminCourses, AdminPayments, AdminRevenue, AdminCategories
    certificates/  CertificateView, VerifyCertificate
    errors/        NotFound, Forbidden, ServerError
  routes/          Centralized route table (lazy-loaded, role-protected)
  services/        One file per backend resource — the only place that calls axios
  utils/           formatters, tokenStorage (remember-me)
```

## Design system

Cobalt/gold color tokens + Fraunces/Public Sans type pairing in
`tailwind.config.js`. Signature visual motif: a progress ring (`ProgressRing`)
reused across course cards, dashboards, and the player to represent learning
progress consistently.

## Known gaps vs. the original spec (the backend doesn't support these — nothing here is faked)

- **No OTP verification** — registration is instant.
- **No notifications system** — no unread counts or mark-as-read anywhere.
- **No quiz leaderboard, no persisted quiz attempt history** — quizzes are
  scored server-side and returned immediately; retaking is unlimited but past
  attempts aren't stored, so there's no "quiz results" history page.
- **No lesson notes/resources/PDF uploads on the backend** — the player has a
  "My notes" tab, but it's explicitly labeled as browser-local only (not
  synced), since the backend has no field to persist it. No downloadable
  resources exist because lessons only carry a single video.
- **No in-video resume position** — resume picks up at the last-accessed
  *lesson*, not a timestamp within the video (backend only tracks
  `lastAccessedAt` at the enrollment level).
- **No category management API** — categories are a fixed list from the
  backend; the admin "Categories" page is read-only and says so.
- **No instructor-specific revenue endpoint** — the instructor dashboard shows
  an "Est. revenue" figure computed client-side from `price × enrollmentCount`
  per course, clearly labeled as an estimate (only admins get real payment
  records).
- **No admin site-settings endpoint** — there's no fabricated "Settings" page
  for admins beyond their own profile (accessible via the navbar).
- Pagination is page-based everywhere (matches the backend's `page`/`limit`
  query params), not infinite scroll.

## Recommended backend additions (not required, but would unlock real features)

1. A `QuizAttempt` collection so quiz history / leaderboards become possible.
2. Lesson-level `resources: [{name, url}]` for downloadable PDFs.
3. Per-lesson `notes` persisted per user, or a dedicated `Note` model.
4. An in-video resume position (`lastPosition` seconds) on the enrollment's
   per-lesson progress.
5. An instructor-scoped payments/revenue endpoint (`GET /payments/mine`) so
   instructor revenue doesn't have to be estimated client-side.
6. A lightweight notifications collection + endpoints if that feature matters.

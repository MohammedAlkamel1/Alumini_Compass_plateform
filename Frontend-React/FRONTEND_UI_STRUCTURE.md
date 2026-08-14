# Alumni Compass — Frontend UI Structure

**Stack:** React 18 + Vite + Tailwind CSS v4  
**Language:** JavaScript (No TypeScript)  
**Total Files:** 65 source files  
**Total Lines:** ~10,600 lines  

> This document describes the **frontend UI only** — pages, components, layouts, hooks, and routing.  
> The backend/API integration is handled separately.

---

## 1. Root Directory

```
frontend/
├── index.html                    # SPA entry point
├── package.json                  # Dependencies and scripts
├── vite.config.js                # Vite dev server config
├── .env                          # Environment variables
├── dist/                         # Production build output
└── src/                          # Application source code
```

### Key Dependencies

| Package | Purpose |
|---------|---------|
| `react` + `react-dom` | UI framework |
| `react-router-dom` | Client-side routing |
| `@tanstack/react-query` | Server state management |
| `react-hook-form` + `yup` | Form handling + validation |
| `tailwindcss` | Utility-first CSS |
| `lucide-react` | Icons |
| `react-hot-toast` | Toast notifications |
| `date-fns` | Date formatting |
| `recharts` | Charts and graphs |

---

## 2. Source Code Structure

```
src/
├── main.jsx              # React entry point (9 lines)
├── App.jsx               # Root component with providers (44 lines)
├── App.css               # Global CSS styles (158 lines)
├── index.css             # Tailwind CSS imports (24 lines)
├── assets/               # Static images
├── components/           # Reusable UI components
├── contexts/             # React contexts (Auth + Theme)
├── hooks/                # Custom hooks (WebRTC + Signaling)
├── layouts/              # Page layout wrappers
├── pages/                # All page components
├── routes/               # Routing configuration
└── utils/                # Utility functions
```

---

## 3. Components (`src/components/`)

### `components/common/` — Shared UI Components (22 files)

| Component | Lines | Description |
|-----------|-------|-------------|
| `Avatar.jsx` | 64 | User avatar with initials fallback, sizes: sm/md/lg/xl |
| `Badge.jsx` | 24 | Status badge with color variants |
| `Breadcrumb.jsx` | 35 | Navigation breadcrumbs |
| `Button.jsx` | 61 | Button with loading spinner, variants, sizes, icons |
| `Card.jsx` | 25 | Container card with padding options |
| `Checkbox.jsx` | 41 | Checkbox with label and error state |
| `DataTable.jsx` | 87 | Data table with sorting and empty state |
| `Dialog.jsx` | 35 | Confirmation dialog popup |
| `Drawer.jsx` | 88 | Slide-in drawer panel |
| `FileUpload.jsx` | 145 | Drag-and-drop file upload with preview |
| `FilterPanel.jsx` | 23 | Filter controls panel |
| `Input.jsx` | 77 | Text input with label, icon, error state |
| `Modal.jsx` | 103 | Modal dialog with overlay backdrop |
| `PageHeader.jsx` | 17 | Page title with optional action buttons |
| `PageSkeleton.jsx` | 10 | Loading spinner |
| `Pagination.jsx` | 80 | Page navigation with prev/next/page numbers |
| `SearchBar.jsx` | 38 | Search input with icon |
| `Select.jsx` | 51 | Dropdown select with label |
| `StatsCard.jsx` | 56 | Statistics display card with icon and trend |
| `StatusBadge.jsx` | 13 | Colored status dot indicator |
| `Tabs.jsx` | 33 | Tab navigation with active state |
| `TextArea.jsx` | 39 | Multi-line text input with label |

### `components/feedback/` — Feedback Components (5 files)

| Component | Lines | Description |
|-----------|-------|-------------|
| `EmptyState.jsx` | 20 | Empty data placeholder with icon |
| `ErrorBoundary.jsx` | 41 | Global error boundary (catches React render errors) |
| `ErrorState.jsx` | 36 | Error display with retry button |
| `LoadingSkeleton.jsx` | 74 | Skeleton loading placeholders (cards, rows, etc.) |
| `Toast.jsx` | 24 | Toast notification configuration |

### `components/layout/` — Layout Components (3 files)

| Component | Lines | Description |
|-----------|-------|-------------|
| `Navbar.jsx` | 90 | Top navigation bar with user avatar, notifications bell, logout |
| `Sidebar.jsx` | 77 | Side navigation with role-based menu items |
| `Footer.jsx` | 10 | Page footer with copyright |

### Empty Directories (reserved)

- `components/cards/`
- `components/charts/`
- `components/forms/`
- `components/tables/`

---

## 4. Layouts (`src/layouts/`)

| Layout | Lines | Description |
|--------|-------|-------------|
| `MainLayout.jsx` | 53 | Authenticated layout: Navbar + Sidebar + content area |
| `AdminLayout.jsx` | 46 | Admin layout: Navbar + Admin Sidebar + content |
| `AuthLayout.jsx` | 4 | Minimal layout for login/register pages (just renders children) |

---

## 5. Pages (`src/pages/`)

### Landing Page

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `LandingPage.jsx` | 277 | `/` | Public homepage with hero section, features, call-to-action |

---

### Auth Pages (`pages/auth/`)

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `LoginPage.jsx` | 228 | `/login` | Email/password form, "Remember me" checkbox, links to register and forgot password |
| `RegisterPage.jsx` | 315 | `/register` | Registration form with visual role selector (Student/Mentor), step illustration |
| `VerifyOtpPage.jsx` | 181 | `/verify-otp` | "Check your email" screen, 6-digit OTP input, resend button with 60s countdown |
| `ForgotPasswordPage.jsx` | 82 | `/forgot-password` | Enter email form, "Check your email" success screen |
| `ResetPasswordPage.jsx` | 59 | `/reset-password` | New password + confirm password form |

---

### Dashboard (`pages/dashboard/`)

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `DashboardPage.jsx` | 1102 | `/dashboard` | Main dashboard with stats cards, charts, recent activity, quick actions |

---

### Student & Mentor Pages

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `ProfilePage.jsx` | 526 | `/profile` | View/edit profile, avatar upload, skills, experience, education |
| `MentorsPage.jsx` | 413 | `/mentors` | Mentor directory with search, filters, cards grid |
| `MentorDetailPage.jsx` | 328 | `/mentors/:id` | Mentor profile, bio, availability calendar, reviews, "Book Session" button |
| `BookingsPage.jsx` | 145 | `/bookings` | Booking list with tabs (upcoming/past/cancelled) |
| `BookingDetailPage.jsx` | 360 | `/bookings/:id` | Booking details, status badge, actions (confirm/reject/cancel), video call link |
| `RecommendationsPage.jsx` | 354 | `/recommendations` | AI-powered mentor recommendations with "Why this match?" explanations |
| `CvPage.jsx` | 321 | `/cv` | Upload CV, AI analysis results, suggestions, download optimized version |
| `NotificationsPage.jsx` | 395 | `/notifications` | Notification list, mark as read, notification preferences |
| `VideoPage.jsx` | 822 | `/video` | Video call sessions, WebRTC video interface, chat panel, session cards |
| `ChatPage.jsx` | 218 | `/chat` | Real-time messaging interface with conversation list and message area |
| `SettingsPage.jsx` | 454 | `/settings` | Account settings, password change, theme toggle, notification preferences |
| `SessionHistoryPage.jsx` | 207 | `/session-history` | Past video session history with stats |

---

### Mentor-Only Pages

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `AvailabilityPage.jsx` | 298 | `/availability` | Manage availability time slots (add/edit/delete weekly schedule) |
| `StudentsPage.jsx` | 98 | `/students` | List of students connected to the mentor |

---

### Admin Pages (`pages/admin/`)

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `AdminDashboardPage.jsx` | 172 | `/admin` | Admin overview with key metrics and charts |
| `AdminUsersPage.jsx` | 289 | `/admin/users` | User management table (search, filter, role toggle, ban/unban) |
| `AdminPendingMentorsPage.jsx` | 174 | `/admin/mentors/pending` | Mentor approval queue with approve/reject actions |
| `AdminBookingsPage.jsx` | 268 | `/admin/bookings` | All bookings management |
| `AdminReportsPage.jsx` | 229 | `/admin/reports` | System reports and analytics charts |
| `AdminAuditLogsPage.jsx` | 141 | `/admin/audit-logs` | Audit log viewer with filters |
| `AdminSettingsPage.jsx` | 361 | `/admin/settings` | System settings management |
| `AdminSystemHealthPage.jsx` | 262 | `/admin/system-health` | System health monitoring (database, cache, queue) |

---

### Error Pages (`pages/errors/`)

| Page | Lines | Route | Description |
|------|-------|-------|-------------|
| `NotFoundPage.jsx` | 27 | `/404` | 404 page with link back to home |
| `ForbiddenPage.jsx` | 31 | `/403` | 403 unauthorized page |
| `ServerErrorPage.jsx` | 27 | `/500` | 500 server error page |

---

## 6. Routing (`src/routes/`)

| File | Lines | Description |
|------|-------|-------------|
| `AppRoutes.jsx` | 85 | All route definitions with role-based access |
| `ProtectedRoute.jsx` | | Auth guard — redirects to `/login` if not authenticated |
| `GuestRoute.jsx` | | Redirects authenticated users to their dashboard |

### Complete Route Map

```
PUBLIC (no auth required):
  /                          → LandingPage
  /login                     → LoginPage
  /register                  → RegisterPage
  /forgot-password           → ForgotPasswordPage
  /verify-otp                → VerifyOtpPage
  /reset-password            → ResetPasswordPage

PROTECTED (student + mentor):
  /dashboard                 → DashboardPage
  /profile                   → ProfilePage
  /mentors                   → MentorsPage
  /mentors/:id               → MentorDetailPage
  /bookings                  → BookingsPage
  /bookings/:id              → BookingDetailPage
  /recommendations           → RecommendationsPage
  /cv                        → CvPage
  /notifications             → NotificationsPage
  /video                     → VideoPage
  /settings                  → SettingsPage
  /chat                      → ChatPage
  /session-history           → SessionHistoryPage

MENTOR ONLY:
  /availability              → AvailabilityPage
  /students                  → StudentsPage

ADMIN ONLY:
  /admin                     → AdminDashboardPage
  /admin/users               → AdminUsersPage
  /admin/mentors/pending     → AdminPendingMentorsPage
  /admin/bookings            → AdminBookingsPage
  /admin/reports             → AdminReportsPage
  /admin/settings            → AdminSettingsPage
  /admin/audit-logs          → AdminAuditLogsPage
  /admin/system-health       → AdminSystemHealthPage

ERROR PAGES:
  /403                       → ForbiddenPage
  /404                       → NotFoundPage
  /500                       → ServerErrorPage
```

---

## 7. Contexts (`src/contexts/`)

| Context | Lines | Description |
|---------|-------|-------------|
| `AuthContext.jsx` | 122 | Auth state management: `user`, `loading`, `login()`, `register()`, `logout()`, `fetchUser()`, role checks (`isStudent`, `isMentor`, `isAdmin`) |
| `ThemeContext.jsx` | 66 | Dark/light theme toggle, persists preference to localStorage |

### AuthContext Provides

```js
{
  user,              // User object or null
  loading,           // True while checking auth on mount
  isAuthenticated,   // Boolean
  isStudent,         // Boolean
  isMentor,          // Boolean
  isAdmin,           // Boolean
  login,             // async (credentials) => userData
  register,          // async (formData) => response
  logout,            // async () => void
  fetchUser,         // async () => userData
}
```

---

## 8. Hooks (`src/hooks/`)

| Hook | Lines | Description |
|------|-------|-------------|
| `useWebRTC.js` | 394 | WebRTC peer connection, ICE candidates, SDP exchange, local/remote media streams, mic/cam toggle, screen sharing |
| `useSignaling.js` | 119 | HTTP polling for WebRTC signaling (300ms interval), chat message polling (2s), deduplication |

---

## 9. Styles

| File | Lines | Description |
|------|-------|-------------|
| `index.css` | 24 | Tailwind CSS imports and base styles |
| `App.css` | 158 | Global CSS styles, custom utilities, animations |

---

## 10. Assets

| File | Description |
|------|-------------|
| `assets/hero.png` | Landing page hero image |
| `assets/react.svg` | React logo |
| `assets/vite.svg` | Vite logo |

---

## 11. Summary

### Pages by Role

| Role | Pages | Total Lines |
|------|-------|-------------|
| Public (guest) | 7 | 1,233 |
| Student + Mentor | 16 | 4,986 |
| Mentor only | 2 | 396 |
| Admin only | 8 | 1,896 |
| Error pages | 3 | 85 |
| **Total** | **35** | **7,614** |

### Components Summary

| Category | Files | Lines |
|----------|-------|-------|
| Common UI | 22 | 996 |
| Feedback | 5 | 195 |
| Layout | 3 | 177 |
| **Total** | **30** | **1,368** |

### Overall

| Category | Files | Lines |
|----------|-------|-------|
| Pages | 35 | 7,614 |
| Components | 30 | 1,368 |
| Layouts | 3 | 103 |
| Contexts | 2 | 188 |
| Hooks | 2 | 513 |
| Routes | 3 | 121 |
| Entry/Config | 6 | 276 |
| Utils | 1 | 19 |
| **Total** | **82** | **~10,600** |

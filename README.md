# ShelfShare

**Borrow more. Buy less. Share together.**

ShelfShare is a neighborhood lending library for the Lake Valley community. Neighbors list the things they own but rarely use (tools, outdoor gear, kitchen items, games) and borrow from each other instead of buying.

- **Live site:** https://team8shelfshare.vercel.app
- **Repository:** https://github.com/redheadw/team8shelfshare

## Team 8 members

- Gwyn Wright
- Daniel Rasmuson
- Danae De la Cruz Jiménez
- Emmanuel Nduka Eze

## Features

| Area            | What it does                                                          | Where                      |
| --------------- | --------------------------------------------------------------------- | -------------------------- |
| Home            | Explains the app, featured categories, how it works                   | `/`                        |
| Browse          | Search listings by keyword, filter by category and availability       | `/items`                   |
| Accounts        | Register, sign in, sign out (Auth.js v5, email and password)          | `/register`, `/login`      |
| Profile         | See your account details and update your bio                          | `/profile`                 |
| Dashboard       | Your items, sent and received requests, and notifications at a glance | `/dashboard`               |
| My listings     | Create, edit, and soft-delete listings with an image upload           | `/dashboard/lending`       |
| Borrow requests | Ask to borrow an item; owners approve, decline, or mark it returned   | `/dashboard/requests`      |
| Notifications   | Request received, approved, declined, and due-date reminders          | `/dashboard/notifications` |

Signed-out visitors who open a dashboard or profile page are sent to sign in, then returned to the page they wanted.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions, Cache Components)
- React 19 and TypeScript
- [Auth.js v5](https://authjs.dev) (`next-auth@beta`) with the Credentials provider and bcrypt password hashes
- [Neon](https://neon.tech) serverless PostgreSQL (`@neondatabase/serverless`)
- [Vercel Blob](https://vercel.com/docs/vercel-blob) for listing images
- Tailwind CSS 4, ESLint, and Prettier
- Deployed on [Vercel](https://vercel.com)

## Project structure

```
app/                 Routes (App Router)
  api/               Route handlers: auth, register, requests, upload
  dashboard/         Signed-in pages: overview, lending, requests, notifications
  items/             Browse and search
components/          Reusable UI (header, footer, listing card, forms, buttons)
lib/                 Database queries, validation, and shared types
db/                  SQL: schema.sql, seed.sql, one-active-loan.sql
auth.ts, auth.config.ts, proxy.ts   Auth.js setup and route protection
```

## Getting started

### 1. Requirements

- Node.js 20.9 or newer
- A Neon PostgreSQL database
- A Vercel Blob store (only needed for image uploads)

### 2. Install

```bash
git clone https://github.com/redheadw/team8shelfshare.git
cd team8shelfshare
npm install
```

### 3. Environment variables

Create a `.env.local` file in the project root. Never commit it (it is git-ignored).

| Variable                | Purpose                                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`          | Neon connection string                                                                                                   |
| `AUTH_SECRET`           | Secret for signing Auth.js sessions (read automatically by Auth.js). Generate one with `npx auth secret`                 |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for image uploads (read automatically by `@vercel/blob`; Vercel adds it when you connect a Blob store) |
| `BLOB_HOSTNAME`         | Your Blob store's hostname, used to check image URLs before deleting them                                                |

### 4. Database

Run these files in the Neon SQL editor, in this order:

1. `db/schema.sql`: creates the `users`, `categories`, `items`, `borrow_requests`, and `notifications` tables and their indexes (safe to re-run)
2. `db/seed.sql`: adds the categories and sample users and items (the sample users can't sign in; register your own account)
3. `db/one-active-loan.sql`: makes sure an item can only be on one active loan

### 5. Run

```bash
npm run dev     # http://localhost:3000
npm run lint    # ESLint
npm run build   # production build
```

## Testing

Before opening a pull request, run:

```bash
npm run lint          # ESLint
npx tsc --noEmit      # TypeScript type check
npm run build         # production build
```

Then test the main flows by hand: register and sign in, create and edit a listing, send a borrow request from a second account, approve or decline it as the owner, check notifications, and sign out. Each pull request also gets a Vercel preview deployment to test before merging.

## Deployment

The app is deployed on Vercel from the `main` branch. Every pull request gets its own preview deployment.

1. Import the GitHub repository in Vercel.
2. Add the four environment variables above under **Settings → Environment Variables**.
3. Deploy. Pushing to `main` deploys to production.

## API notes

All route handlers live in `app/api/` and return JSON.

| Method and path        | Auth      | Body                                       | Responses                                                                                                                         |
| ---------------------- | --------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/register`   | None      | `{ name, email, password }`                | `201` created, `400` invalid input, `409` email already registered                                                                |
| `GET /api/requests`    | Signed in | None                                       | `200` the requests you have sent, `401` not signed in                                                                             |
| `POST /api/requests`   | Signed in | `{ itemId, startDate, dueDate, message? }` | `201` created, `400` invalid input, `401`, `404` item not found, `409` item unavailable or already requested, `422` your own item |
| `POST /api/upload`     | Signed in | Vercel Blob client upload                  | JPG, PNG, or WebP, up to 5 MB, saved under the signed-in user's folder                                                            |
| `GET/POST /api/auth/*` | None      | None                                       | Auth.js sign-in and session endpoints                                                                                             |

Example of the client → route handler → database flow: the borrow request form (`components/BorrowRequestForm.tsx`) sends `POST /api/requests`, which checks the signed-in user, validates the input, and saves the request with Neon (`lib/borrow-requests.ts`).

Owner decisions (approve, decline, mark returned), listing changes, the profile bio, and notifications use Server Actions instead of route handlers.

## Accessibility

- Color contrast: with PR #25, all text meets WCAG AA and AAA (checked with axe on every page). Before it, the brand green and some status badges were below AAA.
- Every page has a "Skip to main content" link, one `<h1>`, labeled form fields, and error messages announced to screen readers.
- Lighthouse (mobile) on the home page: Performance 98, Accessibility 100, Best Practices 100, SEO 100.

## How we worked

- Each feature was built on its own branch (`feature/...`) and merged into `main` through a pull request.
- Every pull request was reviewed by a teammate before merging.
- Work was tracked on the [project board](https://github.com/users/redheadw/projects/1).

## Known issues and opportunities

- **Reviews and ratings** (issue #8) are not built yet.
- **Notifications** are shown in the app only; there are no emails yet.
- **"Mark all as read"** has no loading state or error message yet.
- Some pages (browse, my listings, new listing) still use the default "ShelfShare" title instead of their own page title.
- Messaging between borrowers and owners would make arranging pickups easier.
- A "Request to borrow" button on each listing card would save a step (today the request is made from the requests page).
- Search could be improved, for example with sorting and searching by neighborhood.

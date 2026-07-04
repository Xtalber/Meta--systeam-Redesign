# SaveIt — Rethinking "Save" and "Collections"

A full-stack reference implementation of a redesigned save/collections system for social
content. The core idea: **a saved post lives in exactly one place** — either the general
**Saved** bucket or **one** Collection — never both, and never duplicated.

This is not an Instagram clone. The UI is original; the project is a backend/data-model
exercise wearing a usable frontend.

---

## 1. The core design decision

Most apps store a saved post twice: once in a generic "saved posts" list, and again inside
whichever collection you filed it under. That's redundant storage and an easy source of
sync bugs (unsave from a collection but it still shows in "All Posts," etc).

**Here, a post a user has saved is in exactly one of two places:**

- `SavedItem` — the general Saved bucket (no collection attached)
- `CollectionItem` — inside exactly one `Collection`

Both tables carry a unique constraint per user-post (or collection-post) pair, but the
real guarantee — that a post can't be in *both* tables at once for the same user — is an
application-level invariant enforced inside **database transactions**. Every mutation
(`save`, `addToCollection`, `moveToCollection`, `moveToSaved`) starts a transaction that
first deletes any existing location for that `(userId, postId)` pair, then inserts the new
one. See `backend/src/services/save.service.ts` for the implementation — it's the most
important file in this repo.

"Moving" a saved post is therefore a single atomic delete+insert, never a copy.

---

## 2. Tech stack

| Layer | Choice |
|---|---|
| Frontend | React + Vite + TypeScript + Tailwind CSS |
| State | Zustand (auth session + small UI state; server data is fetched live, never duplicated client-side) |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL (works locally or on Supabase) |
| ORM | Prisma |
| Auth | Dual-mode — works standalone out of the box, or against real Supabase Auth |
| Seeding | Faker.js |

### Auth: why "dual-mode"?

The brief asks for Supabase Auth, but also asks for the whole app to work immediately
after `npm install && npm run dev` with no manual setup. Those two requirements conflict
if you require a live Supabase project. So:

- **Dev mode (default):** the backend issues its own JWTs (`src/services/auth.service.ts`),
  hashed passwords with bcrypt, stored in the `users` table. Zero external config.
- **Supabase mode:** set `SUPABASE_URL` + `SUPABASE_JWT_SECRET` in `backend/.env` and point
  the frontend at `supabase-js` for signup/login instead of `/api/auth/*`. The middleware
  (`requireAuth`) verifies whichever JWT it receives the same way, since both modes produce
  an identical `{ sub, email }` payload — no other backend code changes.

---

## 3. Database schema

```
users ──┬──< posts ──┬──< likes
        │            ├──< comments
        ├──< saved_items >── posts          (general bucket; unique [userId, postId])
        └──< collections ──< collection_items >── posts
                                              (unique [collectionId, postId])
```

- `saved_items`: unique `(userId, postId)` — a post can only be generally-saved once per user.
- `collections`: unique `(userId, name)` — no duplicate collection names per user.
- `collection_items`: unique `(collectionId, postId)` — a post appears at most once per collection.
- Foreign keys cascade on delete (deleting a collection deletes its items; deleting a post
  cleans up its saves/likes/comments).
- Indexes on every foreign key and on `posts.createdAt` (feed sort), `users.username` (lookups).

Full schema: [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma).

---

## 4. Getting started

### Prerequisites
- Node.js 20+
- A PostgreSQL database — easiest is a local Postgres (e.g. via `docker run -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16`), or a free [Supabase](https://supabase.com) project.

### Install & run

```bash
git clone <this-repo> saveit && cd saveit
npm run setup          # installs both apps, generates Prisma client, pushes schema, seeds DB
npm run dev            # runs backend (:4000) and frontend (:5173) together
```

Then open **http://localhost:5173**. Log in with any seeded user's email (printed at the
end of the seed script, e.g. `alice123@saveit.dev`) and password `Password123!`, or sign up
fresh.

If `npm run setup` can't reach a database, edit `backend/.env`'s `DATABASE_URL` first (see below), then re-run `npm run setup`.

### Manual step-by-step (equivalent to `npm run setup`)

```bash
cd backend
cp .env.example .env        # edit DATABASE_URL if not using local default
npm install
npm run prisma:generate
npm run prisma:push         # creates tables from schema.prisma
npm run seed                # Faker-generated demo data

cd ../frontend
cp .env.example .env        # defaults to http://localhost:4000/api
npm install
```

### Environment variables

**`backend/.env`**
| Var | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (Prisma) |
| `PORT` | API port (default 4000) |
| `CORS_ORIGIN` | Allowed frontend origin |
| `JWT_SECRET` | Signing secret for dev-mode auth tokens |
| `SUPABASE_URL` / `SUPABASE_JWT_SECRET` / `SUPABASE_SERVICE_ROLE_KEY` | Optional — enables Supabase Auth mode |

**`frontend/.env`**
| Var | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL |

---

## 5. Seed data

`backend/prisma/seed.ts` generates, with Faker:
- 20 users (with bios, avatars, hashed passwords — all share `Password123!` for easy local testing)
- 500 posts (random captions, picsum.photos images, timestamps spread over the past year)
- random likes (0–12 per post, deduplicated) and comments (0–5 per post)
- 1–5 collections per user, named from a realistic pool (Travel, Recipes, Workout Ideas, ...)
- a random subset of saved posts per user, distributed between the general Saved bucket and
  collections — **respecting the no-duplicate invariant** (each post lands in exactly one
  location), so the seed data itself proves the data model works.

Re-run anytime with `npm run seed --prefix backend` (it clears and regenerates everything).

---

## 6. API reference

All routes except `/health`, `/api/auth/signup`, `/api/auth/login` require
`Authorization: Bearer <token>`. Validation is via Zod; failures return `400` with field-level details.

### Auth
| Method | Path | Body | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | `{ email, username, password, displayName }` | Create account, returns `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` | Returns `{ user, token }` |
| POST | `/api/auth/logout` | — | Stateless no-op (client discards token) |
| GET | `/api/auth/me` | — | Current user profile |

### Feed
| Method | Path | Query | Description |
|---|---|---|---|
| GET | `/api/feed` | `page, pageSize` | Paginated posts, newest first. If authenticated, each post is annotated with `saveLocation: null \| {type:'saved'} \| {type:'collection', collection}` |

### Saved (general bucket)
| Method | Path | Body | Description |
|---|---|---|---|
| GET | `/api/saved` | `page, pageSize` | List the user's generally-saved posts |
| POST | `/api/saved` | `{ postId }` | Save a post to the general bucket (clears any prior location first) |
| DELETE | `/api/saved/:postId` | — | Unsave |

### Collections
| Method | Path | Body | Description |
|---|---|---|---|
| GET | `/api/collections` | `?q=` search | List the user's collections (with item counts + 4 cover thumbnails) |
| POST | `/api/collections` | `{ name }` | Create a collection |
| GET | `/api/collections/:id` | `page, pageSize` | View a collection's items |
| PATCH | `/api/collections/:id` | `{ name }` | Rename |
| DELETE | `/api/collections/:id` | — | Delete (cascades to its items) |
| POST | `/api/collections/:id/items` | `{ postId }` | Add a post to this collection (clears any prior location first) |
| DELETE | `/api/collections/:id/items/:postId` | — | Remove a post from this collection |

### Cross-bucket moves
| Method | Path | Body | Description |
|---|---|---|---|
| POST | `/api/move-to-collection` | `{ postId, collectionId }` | Atomically moves a post from wherever it is into the target collection |
| POST | `/api/move-to-saved` | `{ postId }` | Atomically moves a post from a collection back to the general Saved bucket |

---

## 7. Project structure

```
saveit/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # DB schema (source of truth)
│   │   └── seed.ts            # Faker-driven seed script
│   └── src/
│       ├── controllers/       # thin request/response glue
│       ├── routes/            # Express routers + validation wiring
│       ├── middleware/        # auth, validation, error handling
│       ├── services/          # business logic + Prisma transactions (the real app logic)
│       └── utils/             # prisma client, zod schemas, error class
└── frontend/
    └── src/
        ├── components/        # Navbar, PostCard, SaveMenu, ProtectedRoute
        ├── pages/              # Login, Signup, Feed, Saved, Collections, CollectionDetail
        ├── hooks/              # data-fetching hooks (live Postgres data, no fake state)
        ├── store/              # Zustand: authStore (session), uiStore (save-menu popover)
        └── lib/                # axios client with auth interceptor
```

---

## 8. Deployment

- **Database:** create a Supabase project (or any managed Postgres), copy its connection
  string into `DATABASE_URL`, run `npx prisma migrate deploy`.
- **Backend:** deploy `backend/` to Render/Railway/Fly.io. Set all env vars; if using
  Supabase Auth, also set `SUPABASE_JWT_SECRET` from Project Settings → API.
- **Frontend:** deploy `frontend/` (static Vite build) to Vercel/Netlify, with
  `VITE_API_URL` pointing at the deployed backend.
- Run `npx prisma migrate dev --name init` once locally before your first deploy to
  generate a migrations folder (this repo ships with `db push` for fast local iteration;
  use real migrations for production).

---

## 9. Future improvements

- Real-time updates (Supabase Realtime / WebSockets) so saves sync across open tabs/devices
- Drag-and-drop reordering of collection items
- Collaborative/shared collections
- Cursor-based pagination instead of offset for very large feeds
- Image upload pipeline (currently posts use placeholder images for the demo)
- Soft-delete + "recently deleted" recovery for collections
- Rate-limit and audit-log save/move actions per user
- E2E tests (Playwright) covering the save/move/delete invariants directly against Postgres

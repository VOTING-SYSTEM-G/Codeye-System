# GREEN HOPE UNIVERSITY — Student Online Voting & Management System

Official online voting and election management platform for **Green Hope University**, built with **React (Vite)**, **TypeScript**, **Tailwind CSS v4**, and **Supabase** (PostgreSQL, Auth, Storage).

## Security Highlights

- **Strict Role-Based Access Control (RBAC):** Separate `<StudentRoute>` and `<AdminRoute>` guards isolate portals. Unauthenticated visitors always land on `/login`.
- **One Person, One Vote:** Enforced atomically inside PostgreSQL (`public.cast_ballot` and `public.cast_vote` RPCs) using row-level locking on `profiles.has_voted`.
- **Vote Privacy:** The `public.votes` table intentionally contains no `user_id` or `student_id` column, guaranteeing anonymous ballots.
- **Audited Administration:** Student edits, emergency vote resets, candidate changes, and election status transitions record entries in `public.audit_logs`.
- **Safe Exports:** CSV backup and official results exports neutralize spreadsheet formula prefixes before download.

## Authorized Accounts

| Full Name | Internal Email | Role |
| :--- | :--- | :--- |
| Sacdia farax jimcalle | `sacdia.farax@greenhope.edu` | `admin` |
| Mahamed dalmar omar | `mahamed.dalmar@greenhope.edu` | `student` |
| Sahra omar ahmed | `sahra.omar@greenhope.edu` | `student` |
| Sayidali mahamed abukar | `sayidali.mahamed@greenhope.edu` | `student` |
| Dhaqane ahmed husein | `dhaqane.ahmed@greenhope.edu` | `student` |

## Setup & Deployment (GitHub → Netlify)

### 1. Configure Supabase
1. Create the 5 authorized user accounts in **Supabase Dashboard → Authentication → Users** using the emails above.
2. Open **Supabase Dashboard → SQL Editor**, paste the entire contents of `supabase/schema.sql`, and click **Run**. This script is safe to re-run and sets up tables, Row Level Security (RLS), atomic voting RPCs, the `candidate-photos` storage bucket, default positions, seeded candidates, and profile rows linked to `auth.users`.

### 2. Local Development
```bash
npm install
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY inside .env
npm run dev
```

### 3. Deploy to Netlify via GitHub
1. Push this repository to GitHub (`.env` files are already ignored in `.gitignore`).
2. Log in to **Netlify** → **Add new site** → **Import an existing project** → choose your GitHub repository.
3. Build settings are auto-detected from `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Open **Site configuration → Environment variables** and add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Trigger a deploy (SPA routing is pre-configured via both `netlify.toml` and `public/_redirects`).

---

© 2026 Green Hope University. All rights reserved.

# Codeeye System — Greenhope University

Student Online Voting & Management System built with **React (Vite)**, **TypeScript**, **Tailwind CSS v4**, and **Supabase** (PostgreSQL, Auth, Storage).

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

## Setup & Deployment (GitHub → Vercel)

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

### 3. Deploy to Vercel via GitHub
1. Push this repository to GitHub (`.env` files are already ignored in `.gitignore`).
2. Import the GitHub repository in **Vercel → Add New → Project**.
3. Add the following **Environment Variables** in Vercel before deploying:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Build command: `npm run build` · Output directory: `dist` (SPA fallback routing is pre-configured in `vercel.json`).

---

© 2026 Greenhope University. All rights reserved.

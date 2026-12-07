# MIST Nuclear Engineering Club (MNEC) — Web Platform

> **"Nuclear for Peace"** — Official academic portal, technical article forum, resource vault, and membership hub for the **MIST Nuclear Engineering Club (MNEC)**, Department of Nuclear Science & Engineering (NSE), Military Institute of Science and Technology (MIST), Mirpur Cantonment, Dhaka, Bangladesh.

---

## 1. Architecture & Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router v7, Framer Motion, Lucide React, Swiper.js
- **Backend & Security:** Supabase (PostgreSQL, Row Level Security, Supabase Auth with PostgreSQL `SECURITY DEFINER` signup trigger, and Supabase Storage)
- **Hosting & CI/CD:** GitHub + Vercel automatic deployments on every push to `main`

---

## 2. Supabase Backend Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the full contents of `supabase/schema.sql`, and click **Run**.
3. Open a second query, paste the full contents of `supabase/seed.sql`, and click **Run** to populate the verified MNEC club overview, NSE department context, activities, news, and past leadership records.
4. **Bootstrap Your First Admin Account:**
   - In **SQL Editor**, insert your initial offline membership IDs (including one for the club admin):
     ```sql
     INSERT INTO public.valid_memberships (membership_number, assigned_name, batch)
     VALUES
       ('MNEC-2026-001', 'Club System Admin', 'NSE-10'),
       ('MNEC-2026-002', 'General Member', 'NSE-11');
     ```
   - Register on the live app (or local dev server) using `MNEC-2026-001`.
   - Promote that account to `admin` in **SQL Editor**:
     ```sql
     UPDATE public.profiles
     SET role = 'admin'
     WHERE membership_number = 'MNEC-2026-001';
     ```
   - Log out and log back in to access `/admin`.

---

## 3. Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure local environment variables
cp .env.example .env.local
# Edit .env.local and add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 3. Start the Vite dev server
npm run dev

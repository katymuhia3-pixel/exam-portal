# Exam Portal

A simple portal where teachers upload exam papers and an admin reviews and organizes them.

- **Frontend:** Next.js, hosted on Vercel
- **Backend:** Supabase (login, database, file storage)

---

## 1. One more database step (do this before anything else)

Admins need permission to mark exams as "reviewed." Go to your Supabase project → **SQL Editor** → **New query** → paste and run:

```sql
create policy "Admins can update exams" on exams
  for update using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
```

## 2. Make yourself an admin

1. Go to the site (once deployed, see below) and sign up normally through **Create an account** — this makes you a `teacher` by default.
2. In Supabase → **SQL Editor**, run this, replacing the email with the one you signed up with:

```sql
update profiles set role = 'admin' where email = 'you@example.com';
```

3. Sign out and back in on the site — you'll now land on the admin dashboard instead of the teacher one.

Do this once for yourself. Every other signup stays a `teacher` automatically.

---

## 3. Upload this project to GitHub

1. Go to [github.com](https://github.com) and sign in (or sign up — it's free).
2. Click the **+** icon top right → **New repository**.
3. Name it `exam-portal`, keep it **Private**, click **Create repository**.
4. On the next page, look for **"uploading an existing file"** (a blue link).
5. Drag this entire `exam-portal` folder's contents into the browser window (not the outer folder itself — its *contents*: `app`, `lib`, `package.json`, etc.)
6. Scroll down, click **Commit changes**.

**Important:** the `.env.local` file (if you ever create one locally) should never be uploaded — it's already excluded via `.gitignore`. Your Supabase keys go into Vercel directly instead (next step).

---

## 4. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com), sign up/sign in — easiest is "Continue with GitHub."
2. Click **Add New** → **Project**.
3. Find and select your `exam-portal` repository → **Import**.
4. Before clicking Deploy, expand **Environment Variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL` → your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → your Supabase anon public key
5. Click **Deploy**. Wait 1-2 minutes.
6. You'll get a live URL like `exam-portal-yourname.vercel.app` — this is your website.

Any time you upload new/changed files to GitHub, Vercel automatically redeploys within a minute or two. Nothing else needed.

---

## 5. Set up the weekly keep-alive (prevents Supabase from pausing)

Supabase free-tier projects pause after 7 days with no activity. This repo includes a GitHub Actions workflow that pings your project every Monday to keep it awake.

1. In your GitHub repository, go to **Settings** → **Secrets and variables** → **Actions**.
2. Click **New repository secret**, add:
   - Name: `SUPABASE_URL` → value: your Supabase Project URL
   - Name: `SUPABASE_ANON_KEY` → value: your Supabase anon public key
3. That's it — the workflow in `.github/workflows/keep-alive.yml` runs automatically every week. No further action needed.

You can test it manually anytime: go to the **Actions** tab in GitHub → **Keep Supabase Awake** → **Run workflow**.

---

## How the system works

- **Teachers** sign up, log in, and land on `/teacher/dashboard`. They can upload an exam (subject, class, term, file) and see their own upload history.
- **Admin** (you) logs in and lands on `/admin/dashboard`. You see every exam from every teacher, can filter by subject/class/status, and mark each one reviewed.
- Files are stored in Supabase Storage, each teacher in their own private folder. Nobody can see another teacher's files except the admin.

## Project structure

```
exam-portal/
├── app/
│   ├── login/          - sign in page
│   ├── signup/         - teacher account creation
│   ├── teacher/dashboard/ - upload + own history
│   ├── admin/dashboard/   - view all, filter, mark reviewed
│   ├── layout.js
│   ├── page.js          - redirects to the right dashboard
│   └── globals.css
├── lib/
│   └── supabaseClient.js - connects to your Supabase project
├── .github/workflows/keep-alive.yml - weekly Supabase ping
├── package.json
└── .env.local.example
```

## Common problems

**"Invalid API key" or blank page after deploy**
Your environment variables in Vercel are missing or wrong. Go to Vercel → your project → Settings → Environment Variables, double check both values match Supabase exactly, then redeploy (Deployments tab → ⋯ → Redeploy).

**Signed up but landed on a blank/broken dashboard**
Check Supabase → Table Editor → `profiles` — is there a row for that user? If not, the auto-profile trigger (from setup) may not have run — re-check that SQL step was executed successfully.

**Admin can see exams but the "Mark reviewed" button does nothing**
You likely haven't run the admin update policy in Step 1 of this README. Run it.

**A teacher can't see their own file after uploading**
Check Supabase → Storage → `exams` bucket — is the file actually there, inside a folder named with their user ID? If missing, the upload itself failed — check the browser console for the error and bring it to Claude.

**Anything else breaks**
Copy the exact error message (screenshot is fine) and bring it back to this chat, or a new one — include your GitHub repo link if it's a new conversation. Your code (GitHub) and your data (Supabase) are both safe independently of this chat.

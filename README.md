# CloudWise

## 1. Project Overview
- **Project Name:** CloudWise
- **Student Name:** `Ayush Chaubey`
- **University Roll Number:** `2500320100365`
- **Section:** `CSE 1`
- **Problem Chosen:** Problem 2 — CloudWise (Service-model and cost advisor)
- **Summary:** Cloud advisor recommending IaaS/PaaS/SaaS, comparing ABES Cloud costs, simulating elasticity, and saving scenarios.

---

## 2. System Parameters
All system parameters and ABES Cloud rate card values live in a single config file:
**`src/config/cloudwise.ts`**

| Parameter | Value |
| --- | --- |
| Target utilisation | `70%` (`0.70`) per instance |
| Minimum instances | `1`, at every hour |
| Scale-up delay | `1 hour` (new instance serves traffic only from the next hour) |
| Billing month | `30 days` (`720 hours`) |

Formula used in `src/lib/calculator.ts`:
```text
instances needed in an hour = max(minInstances, ceil(requests_per_second / (instance_capacity * target_utilisation)))
```

---

## 3. Technical Architecture

```text
[ Browser / Client ]
        │
        ▼  HTTPS
[ Next.js Frontend & Serverless API Routes on Vercel (PaaS) ]
   ├── UI Pages: /, /scenarios, /scenario/[id], /compare, /how-we-decide
   ├── GET  /health
   ├── POST /api/estimate
   ├── GET/POST /api/scenarios
   └── GET/DELETE /api/scenarios/[id]
        │
        ▼  SQL over TLS (DATABASE_URL)
[ Neon / Supabase Free Postgres Database (PaaS / DBaaS) ]
   └── Table: cloudwise_scenarios (id, name, workload_json, estimate_json, created_at)
```

| Layer | Where It Runs | Service Model | Why This Choice |
| --- | --- | --- | --- |
| **Frontend (UI)** | Vercel Hobby (Next.js App Router + Tailwind + Recharts) | **PaaS** | Zero-ops Git deployments, global CDN, serverless scaling, no servers to patch |
| **Backend (API)** | Vercel Serverless Functions (Next.js Route Handlers) | **PaaS** | Stateless auto-scaling API routes co-located with the UI; scale-to-zero when idle |
| **Database** | Neon Free or Supabase Free (PostgreSQL) | **PaaS / DBaaS** | Managed relational storage with TLS, persistent across redeploys, JSONB support for scenarios |
| **Object Storage** | Not required | — | Problem 2 stores only structured JSON workloads and estimates |
| **Source Code** | GitHub (public repository) | **SaaS** | Managed version control and CI/CD trigger for Vercel |

- **Stateless design:** Nothing is stored in server memory or local disk. All saved scenarios persist in PostgreSQL so restarts or redeploys never lose data.
- **No secrets in code:** `DATABASE_URL` and student metadata are loaded only via environment variables.

![CloudWise System Architecture](docs/architecture-diagram.png)

> Direct diagram link: `https://github.com/AyushChaubey819/cloudwise-abes/blob/main/docs/architecture-diagram.png`

---

## 4. Proof of Zero Cost
Every service used is strictly on a card-free free tier:
- **Vercel Hobby Free Plan:** Personal non-commercial projects (~100 GB bandwidth, 100 GB-hrs serverless functions, 100,000 invocations/month). Pauses if exceeded; never billed.
- **Neon Free (or Supabase Free):** Free PostgreSQL database (Neon: 1 GB storage, 100 compute-hours, no expiry; Supabase: 500 MB Postgres).
- **GitHub Free:** Public repository with commit history.

**Zero-cost confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users
If all **800 students** open CloudWise at the exact same moment:
1. **Frontend & Calculations:** Most of the Advisor's live charting runs in the browser, and static assets are served from Vercel's edge CDN, so UI rendering handles 800 concurrent users comfortably.
2. **What fails first:** Database connection limits on the free PostgreSQL tier (and cold-start latency if Neon is waking from scale-to-zero after 5 minutes idle) when hundreds of simultaneous `GET/POST /api/scenarios` requests hit Postgres at once.
3. **How elasticity handles it:**
   - Vercel Serverless Functions automatically scale out new isolated instances horizontally to absorb concurrent `POST /api/estimate` and `/health` requests, then scale back to zero when idle.
   - Using connection pooling (Neon's `-pooler` URL or Supabase's PgBouncer pooler) and our small `Pool({ max: 5 })` keeps per-function DB connections bounded so the database does not run out of slots.
   - The `cloudwise_scenarios` table is indexed on `created_at DESC` and caps listings to 100 rows to keep queries fast under load.

---

## 6. Setup and API

### Run Locally
```bash
npm install
cp .env.example .env.local
# Fill in DATABASE_URL (Neon or Supabase Postgres connection string) and ROLL_NO
npm run dev
```
Open `http://localhost:3000`.

### Environment Variables (`.env.example`)
- `DATABASE_URL` — PostgreSQL connection string (Neon Free or Supabase Free)
- `ROLL_NO` — Your university roll number (returned by `GET /health`)
- `STUDENT_NAME` — Your full name
- `STUDENT_SECTION` — Your section (e.g. `CSE 1`)
- `GIT_COMMIT` — Optional short commit SHA override (Vercel sets `VERCEL_GIT_COMMIT_SHA` automatically)

### API Endpoints

#### `GET /health`
Returns deployment health and commit info:
```json
{
  "roll_no": "2300320100000",
  "problem": 2,
  "commit": "a1b2c3d"
}
```

#### `POST /api/estimate`
Takes a workload JSON payload and returns the full cost comparison, recommendation, 24-hour elasticity simulation, and 48-month break-even analysis.

Example request:
```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "College ERP",
    "users": 800,
    "storageGb": 250,
    "dataOutGb": 180,
    "osControlNeeded": false,
    "dataOnCampus": true,
    "trafficCurve": [10,8,6,5,6,12,35,90,260,420,480,390,210,320,410,360,240,140,95,70,50,30,20,14]
  }'
```

#### `GET /api/scenarios`
Lists saved scenarios from PostgreSQL (newest first, up to 100).

#### `POST /api/scenarios`
Validates a workload JSON payload, computes the estimate, saves it to PostgreSQL, and returns the saved scenario with its unique `id` (accessible at `/scenario/{id}`).

#### `GET /api/scenarios/{id}`
Returns a single saved scenario by ID.

#### `DELETE /api/scenarios/{id}`
Deletes a saved scenario by ID.

---

## 7. Important Links
- **Live Demo (Frontend):** `https://cloudwise-abes-nine.vercel.app`
- **Health Endpoint:** `https://cloudwise-abes-nine.vercel.app/health`
- **GitHub Repository:** `https://github.com/AyushChaubey819/cloudwise-abes`
- **Demo Video (2–3 min):** `[https://youtu.be/... or Google Drive view link]`

---

## 8. Declaration
This project is my own individual work, completed for Fundamental Cloud Computing (25VA302) Cloud Hackathon 2026 within the 48-hour window. I understand every file and can explain and modify the code during the viva.

**AI tools used:**
- `[Declare any AI assistant used, e.g. Antigravity / Gemini, for scaffolding, UI components, and documentation review]`

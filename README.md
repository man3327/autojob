# ApplyPilot

ApplyPilot is a full-stack MERN job discovery and application-link assistant. It parses your PDF resume, ranks matching jobs from multiple public job portals against your skills and preferences, and collects direct application form links in one place so you can apply and track them effortlessly.

---

## Workflow

1. **Register / Sign In** — JWT-authenticated account with private resume storage.
2. **Resume Intelligence** — Extracts text from uploaded PDFs (`unpdf`) and structures your profile using any OpenAI-compatible API (`OPENAI_BASE_URL` for PlugSky, Groq, Gemini, or OpenAI) with a built-in deterministic fallback when no API key is set.
3. **Preferences** — Set target roles, preferred locations, remote-only filter, and experience years.
4. **Multi-Portal Job Discovery & Matching** — Fetches jobs from **Remotive**, **Arbeitnow**, **Greenhouse**, **Lever**, and **Demo**, deduplicates them in MongoDB, and scores each match transparently across skills overlap (40%), role relevance (20%), experience fit (15%), location/remote (15%), and job type (10%).
5. **Apps (Direct Form Links)** — Save matching roles straight to **Apps**, open each company's official application form (`Open Application Form ↗`), and click **Mark as Applied** to track your history.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router, Lucide Icons |
| **Backend** | Node.js, Express 5 (ES Modules), Zod |
| **Database** | MongoDB, Mongoose (unique compound indexes for job & application deduplication) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Multer private storage |
| **Resume Parsing** | `unpdf`, OpenAI-compatible SDK + deterministic fallback |

---

## Project Structure

```text
autojob/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Topbar layout, route guard, SVG mascot
│       ├── context/         # AuthContext
│       ├── hooks/           # useAuth
│       ├── pages/           # Dashboard, Resume, Preferences, Jobs, Applications, Login, Register
│       └── services/        # Fetch API wrapper
├── server/                  # Express API
│   ├── src/
│   │   ├── config/          # Env & MongoDB connection
│   │   ├── models/          # User, Resume, Job, JobMatch, Application, ApplicationEvent
│   │   ├── middleware/      # JWT protect, Multer PDF upload, central error handler
│   │   ├── modules/         # auth, users, resumes, discovery, matching, applications
│   │   └── services/        # PDF extractor, AI extractor, fallback parser
│   └── test/                # Node test runner integration & unit suites
├── Dockerfile
├── render.yaml
└── package.json
```

---

## Quick Start (Local Development)

**Prerequisites:** Node.js >= 20 and MongoDB (local or MongoDB Atlas).

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment:**
   Copy `.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET` (leave `OPENAI_API_KEY` blank to use the built-in local resume parser, or set `OPENAI_BASE_URL`, `OPENAI_MODEL`, and `OPENAI_API_KEY` for PlugSky/Groq/Gemini/OpenAI).
3. **Start backend & frontend (two terminals):**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   Open `http://localhost:5173`.

4. **Run the test suite:**
   ```bash
   npm test
   ```

---

## Deployment

Express automatically serves the built React app from `client/dist` when `NODE_ENV=production`.

- **Render:** Connect your GitHub repo using `render.yaml` and set `MONGO_URI` and `CLIENT_ORIGIN`.
- **Docker:**
  ```bash
  docker build -t applypilot .
  docker run -p 5000:5000 --env-file server/.env -e NODE_ENV=production applypilot
  ```

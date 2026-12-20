# ApplyPilot

A full-stack MERN web app that parses your PDF resume, pulls open roles from public job boards, scores each listing against your skills and preferences, and keeps direct application links organized in one place.

## Features

- **JWT Auth & Private Resume Storage**: Users register/sign in with `bcryptjs`-hashed passwords and JWT tokens. Uploaded PDFs are stored outside static routes on the server and checked for size, MIME type, and `%PDF` header signature.
- **Resume Parsing with Fallback**: Extracts text with `unpdf` and structures candidate data (`skills`, `education`, `experience`, `projects`, `certifications`) using any OpenAI-compatible API (`OPENAI_BASE_URL` for PlugSky, Groq, Gemini, or OpenAI) validated with Zod, or falls back to a local deterministic parser when no API key is configured.
- **Multi-Portal Job Discovery**: Fetches and normalizes jobs from **Remotive**, **Arbeitnow**, **Greenhouse**, **Lever**, and a local **Demo** source, using a compound `{ source, sourceJobId }` MongoDB unique index to prevent duplicates on repeated runs.
- **Transparent Match Scoring**: Filters by remote preference and blocked companies, then computes a 0–100 score across skills overlap (40%), role relevance (20%), experience fit (15%), location/remote match (15%), and job type (10%), listing exact missing skills so the score is easy to verify.
- **Direct Application Tracker**: Save matched jobs straight to **Apps**, open the company's official application form in a new tab, and mark roles as applied with an append-only status timeline.

## Tech Stack

- **Frontend**: React 19, Vite, React Router, Lucide Icons
- **Backend**: Node.js (ES Modules), Express 5, Zod, Multer, `unpdf`
- **Database**: MongoDB + Mongoose

## Folder Structure

```text
autojob/
├── client/                  # React + Vite SPA
│   └── src/
│       ├── components/      # Topbar layout, route guard, SVG mascot
│       ├── context/         # AuthContext
│       ├── hooks/           # useAuth
│       ├── pages/           # Dashboard, Resume, Preferences, Jobs, Applications, Login, Register
│       └── services/        # Fetch API helper
├── server/                  # Express API
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── models/          # User, Resume, Job, JobMatch, Application, ApplicationEvent
│   │   ├── middleware/      # JWT auth, Multer PDF upload, error handler
│   │   ├── modules/         # auth, users, resumes, discovery, matching, applications
│   │   └── services/        # pdfExtractor, aiExtractor, profileParser
│   └── test/                # Node test runner unit & API integration tests
├── Dockerfile
├── render.yaml
└── package.json
```

## Local Setup

**Requirements:** Node.js >= 20 and MongoDB (local or MongoDB Atlas).

1. Install dependencies for both client and server:
   ```bash
   npm run install:all
   ```
2. Copy `.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET`.
   - Leave `OPENAI_API_KEY` blank to use the local deterministic resume parser, or set `OPENAI_BASE_URL`, `OPENAI_MODEL`, and `OPENAI_API_KEY` for an OpenAI-compatible provider.
3. Run the backend and frontend in two terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   Open `http://localhost:5173`.
4. Run the test suite:
   ```bash
   npm test
   ```

## Deployment

When `NODE_ENV=production`, Express serves the built React bundle from `client/dist`.

- **Render**: Deploy directly using `render.yaml` and set `MONGO_URI` and `CLIENT_ORIGIN` in the environment settings.
- **Docker**:
  ```bash
  docker build -t applypilot .
  docker run -p 5000:5000 --env-file server/.env -e NODE_ENV=production applypilot
  ```

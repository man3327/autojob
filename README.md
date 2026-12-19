# ApplyPilot

ApplyPilot is a full-stack MERN job discovery and application assistant built around **human-in-the-loop control**. Instead of blindly firing off mass applications, it parses your resume, explains why specific roles match your background, lets you approve batches of opportunities, prepares forms safely, and pauses for your explicit confirmation before any final submission.

---

## Why It’s Built This Way

Most job-automation scripts break on real-world edge cases or violate platform rules. ApplyPilot treats application preparation as a **stateful, auditable workflow**:

- **Resume Intelligence with Safe Fallbacks**: Extracts text from uploaded PDFs (`unpdf`) and structures it with OpenAI + Zod when `OPENAI_API_KEY` is provided, or falls back to a deterministic parser locally so the app works out of the box. Uploaded PDFs are stored privately outside static routes, and resume text is treated as untrusted input to prevent prompt injection.
- **Explainable Matching**: Scores jobs deterministically across skills overlap (40%), role relevance (20%), experience fit (15%), location/remote preference (15%), and job type (10%)—showing exact missing skills instead of opaque AI scores.
- **Explicit Approval & Submission Gates**: Approving a batch only queues applications for preparation (`QUEUED`). The automation engine acquires an atomic lock, fills allowed fields in an isolated Puppeteer browser context, pauses if it encounters a verification/CAPTCHA step, and stops at `READY_FOR_FINAL_SUBMISSION` until you click **Confirm & Submit**.
- **Resilient Background Work & Live Updates**: Uses **BullMQ + Redis** when `REDIS_URL` is configured (with an automatic in-process fallback for local development), **Twilio WhatsApp** + in-app notifications, and **Socket.IO** rooms scoped strictly to the authenticated user.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router, Socket.IO Client |
| **Backend** | Node.js, Express 5 (ES Modules), Zod |
| **Database** | MongoDB, Mongoose (compound unique indexes for dedupe & ownership) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Multer private storage |
| **Resume Parsing** | `unpdf`, OpenAI Structured Outputs + deterministic fallback |
| **Automation & Queues** | Puppeteer (isolated contexts), BullMQ, `ioredis` |
| **Notifications** | Socket.IO, Twilio WhatsApp + webhook signature validation |

---

## Project Structure

```text
autojob/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Topbar layout, route guard, SVG mascot
│       ├── context/         # AuthContext
│       ├── hooks/           # useAuth
│       ├── pages/           # Dashboard, Resume, Preferences, Jobs, Approval, Applications, Auth
│       └── services/        # Fetch API wrapper
├── server/                  # Express API + workers
│   ├── src/
│   │   ├── config/          # Env & MongoDB connection
│   │   ├── models/          # User, Resume, Job, JobMatch, ApplicationBatch, Application, ApplicationEvent, AutomationTask, Notification
│   │   ├── middleware/      # JWT protect, Multer PDF upload, central error handler
│   │   ├── modules/         # auth, users, resumes, discovery, matching, batches, applications, notifications
│   │   ├── automation/      # Browser manager, form mapper, adapters, state engine
│   │   ├── queues/          # BullMQ + in-process fallback
│   │   ├── workers/         # Background preparation worker
│   │   ├── webhooks/        # Twilio WhatsApp signature-verified webhook
│   │   ├── sockets/         # Authenticated Socket.IO user rooms
│   │   └── services/        # PDF extractor, AI extractor, fallback parser
│   └── test/                # Node test runner integration & unit suites
├── Dockerfile
├── render.yaml
└── package.json
```

---

## Quick Start (Local Development)

**Prerequisites:** Node.js >= 20 and MongoDB running locally on `27017` (or a MongoDB Atlas URI).

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment:**
   Copy `.env.example` to `server/.env` and update `MONGO_URI` and `JWT_SECRET` (optional keys like `OPENAI_API_KEY`, `REDIS_URL`, and `TWILIO_*` can be left blank for local testing).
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

ApplyPilot is configured to run as a single production Node service (Express serves the built React app from `client/dist` when `NODE_ENV=production`).

- **Render:** Connect your GitHub repo and deploy using `render.yaml`, then set `MONGO_URI` and `CLIENT_ORIGIN` in the Render dashboard.
- **Docker:**
  ```bash
  docker build -t applypilot .
  docker run -p 5000:5000 --env-file server/.env -e NODE_ENV=production applypilot
  ```

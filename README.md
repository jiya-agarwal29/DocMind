# DocMind

An internal knowledge base for teams. Store policies, SOPs and guides in one place, then ask questions in plain English and get answers taken only from your own documents, with sources.

[![CI](https://github.com/jiya-agarwal29/DocMind/actions/workflows/ci.yml/badge.svg)](https://github.com/jiya-agarwal29/DocMind/actions/workflows/ci.yml)

**Live demo:** https://docmind-atnd.onrender.com

> **First load can be slow.** The demo runs on Render's free plan, which puts the service to sleep when it is idle. The first request after a quiet period can take about 50 seconds. After that it is fast.
>
> To try it, sign up with your own email address. The demo runs on a free Gemini tier, which can sometimes be busy, so if an AI answer fails, try again.

## Features

- **Accounts:** sign up and log in with email and password. Passwords need at least 8 characters, with an upper-case letter, a lower-case letter, a number and a special character.
- **Workspaces and roles:** one person can create several workspaces. The creator becomes the admin. Every member has one role per workspace:
  - **Admin:** manages the team, creates folders, writes and edits documents, uses AI search.
  - **Editor:** creates, edits and deletes folders and documents, uses AI search.
  - **Viewer:** reads documents and uses AI search. Cannot change anything.
- **Invites:** admins invite people by email and role. The app creates an invite link to copy and send (it does not send emails). Links expire after 7 days and only work for the invited email address.
- **Folders and documents:** organise documents in folders. Write in Markdown, and read documents rendered as formatted pages.
- **AI search with citations:** ask a question and get an answer built only from your workspace's documents. Each claim points to a numbered source (document, folder and a short snippet). If the documents do not cover the question, the answer says so.
- **Rate limit:** AI search is limited per user, 10 searches per minute by default. Both numbers can be changed with environment variables.

## Screenshots

**Dashboard** – the workspace home with folders and recent documents.

![Dashboard](docs/screenshots/dashboard.png)

**Folder** – the documents inside a folder.

![Folder](docs/screenshots/folder.png)

**Document** – a document rendered from Markdown, with an Edit button for admins and editors.

![Document](docs/screenshots/document.png)

**AI answer** – an answer taken from the documents, with a numbered citation that links to the source.

![AI answer](docs/screenshots/ai-answer.png)

**Question not covered** – when the documents do not cover the question, the answer says so. The Sources list still shows the closest chunks that were found, even though the answer does not use them.

![Question not covered](docs/screenshots/ai-not-covered.png)

**Team (admin only)** – members, pending invites and the invite form.

![Team](docs/screenshots/team.png)

## Tech stack

| Area | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Next.js API routes |
| Database | MongoDB Atlas with Mongoose, plus Atlas Vector Search |
| Embeddings | Voyage AI (`voyage-4`, 1024 dimensions) |
| Answer generation | Anthropic, Gemini or Ollama, set with `LLM_PROVIDER` |
| Auth | NextAuth (email and password, JWT sessions), `bcryptjs` |
| Validation | Zod |
| Markdown | `react-markdown` |
| Packaging | Docker (multi-stage, Next.js standalone output) |
| CI | GitHub Actions |
| Hosting | Render (free plan), MongoDB Atlas, UptimeRobot |

## Architecture

How AI search works:

```mermaid
flowchart LR
    A["Save document"] --> B["Split into chunks<br/>by heading, about 3,200 characters"]
    B --> C["Voyage AI embeddings<br/>1024 dimensions"]
    C --> D[("MongoDB Atlas<br/>vector index")]

    Q["User question"] --> R["Embed the question"]
    R --> S["Vector search<br/>only this workspace<br/>top 8 chunks"]
    D --> S
    S --> T["LLM answers using<br/>only the numbered sources"]
    T --> U["Answer with citations"]
```

1. **Chunk:** when a document is saved, its Markdown is split into chunks at headings. Each chunk is about 3,200 characters, and a document can have at most 200 chunks.
2. **Embed:** each chunk is turned into a vector with Voyage AI. Indexing is best effort: if the embedding service is down, the document still saves, it just is not searchable until it is saved again.
3. **Store:** chunks and vectors are stored in MongoDB Atlas. A vector index (`chunk_vector_index`, cosine similarity) can filter by workspace.
4. **Retrieve:** the question is embedded the same way. Atlas finds the 8 closest chunks, only from the current workspace.
5. **Answer:** the LLM gets those chunks as numbered sources and must answer only from them. Each source document gets one citation number. If the model writes a citation number that does not exist, it is removed.

## Security decisions

| Decision | How it works |
|---|---|
| Workspace isolation | Every query is scoped by `workspaceId`. The vector search filters by workspace, and every returned chunk is checked again before it is used. |
| Roles enforced on the server | Each API route checks the session and the user's membership in that workspace. The role is never taken from the request. |
| Password storage | Passwords are hashed with bcrypt and never stored in plain text. |
| Invite links | Each link has a random 32-byte token, expires after 7 days, works once, and only for the invited email address. |
| Safe login errors | Wrong credentials show one generic message, so it does not reveal whether an email exists. Server failures show a friendly message with no technical details. |
| Safe redirects | When sign-up is opened from an invite link, the app only follows the return address (`callbackUrl`) if it points inside the app, so it cannot send people to another site. |
| Grounded answers | The AI is told to answer only from the retrieved documents and to say so when they do not cover the question. |
| Rate limiting | AI search is limited per user to protect the AI quota. |
| Container | The Docker image runs as a non-root user. `.env` files are excluded from the image. |
| CI | The workflow uses read-only permissions and placeholder values only. No real secrets are in it. |

## Run locally

You need Node.js 20 or newer, a MongoDB Atlas cluster, a Voyage AI API key, and a key for one answer provider (Anthropic or Gemini), or a local Ollama server.

```bash
git clone https://github.com/jiya-agarwal29/DocMind.git
cd DocMind
npm install
cp .env.example .env.local   # then fill in your own values
npm run rag:create-index     # one time: creates the Atlas vector index
npm run dev
```

Open http://localhost:3000 and sign up with your own email address.

If you already have documents saved before AI search existed, run `npm run rag:backfill` once to index them.

### Environment variables

Set these in `.env.local`. The names are listed in `.env.example`.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string (required) |
| `NEXTAUTH_SECRET` | Secret used to sign sessions (required) |
| `NEXTAUTH_URL` | Public URL of the app, also used in invite links (required) |
| `VOYAGE_API_KEY` | Voyage AI key for embeddings (required) |
| `LLM_PROVIDER` | `anthropic` (default), `gemini` or `ollama` |
| `ANTHROPIC_API_KEY` | Needed when `LLM_PROVIDER` is `anthropic` |
| `GEMINI_API_KEY` | Needed when `LLM_PROVIDER` is `gemini` |
| `GEMINI_MODEL` | Optional Gemini model name |
| `OLLAMA_BASE_URL` | Optional, for a local Ollama server |
| `OLLAMA_MODEL` | Optional, for a local Ollama server |
| `SEARCH_RATE_LIMIT` | Optional, searches per user per window (default 10) |
| `SEARCH_RATE_WINDOW_MS` | Optional, window length in milliseconds (default 60000) |

### Useful commands

```bash
npm run typecheck   # next typegen && tsc --noEmit
npm run lint
npm run build
```

## Deployment

- **Docker:** the `Dockerfile` has three stages (install dependencies, build, run). The final image uses Next.js standalone output and starts with `node server.js`.
  ```bash
  docker build -t docmind .
  docker run -p 3000:3000 --env-file .env.local docmind
  ```
- **GitHub Actions CI:** `.github/workflows/ci.yml` runs on every push and pull request to `main`. It installs dependencies, then runs the type check, lint and build. The build uses placeholder values, so it needs no secrets.
- **Render:** the app runs on Render's free plan. Set the environment variables above in the Render dashboard. `NEXTAUTH_URL` must be the public `https://` address of the service. The app has a `/api/health` route for health checks.
- **MongoDB Atlas:** the free Render plan has no fixed IP address, so Atlas network access is set to allow all addresses (`0.0.0.0/0`). To limit the risk, the app connects with a limited database user.
- **UptimeRobot:** an UptimeRobot monitor watches the live app and reports when it is down.

## Roadmap

Not built yet:

- Remove a member or change a member's role.
- A Settings page.
- Sending invite emails (links are copied by hand today).
- Password reset.
- Automated tests.
- A dropdown to switch workspaces (today there is a link back to the dashboard).
- A live preview in the Markdown editor.
- Show sources only when the answer actually uses them.
- Return to the invite after logging in. Sign-up already does this, but the login page ignores `callbackUrl`, so an invited person has to click the invite link again.
- A shared rate limiter that works across several server instances (it is in memory today).
- Move from the deprecated `@google/generative-ai` package to Google's newer SDK.

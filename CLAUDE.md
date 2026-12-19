# DocMind — Project Context

## What this is
An AI-powered internal knowledge base for companies. Employees store 
policy docs, SOPs, onboarding guides, and company info in one place. 
An AI search feature answers employee questions using RAG (retrieval-
augmented generation), grounded only in the company's own documents — 
it never makes up answers. If information isn't in any document, it 
says so instead of guessing.

## Tech stack
- Frontend: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4
  (Next 16 differs from older versions — see AGENTS.md and check
  node_modules/next/dist/docs/ before writing Next.js code)
- Backend: Next.js API routes
- Database: MongoDB Atlas (+ Atlas Vector Search for RAG)
- AI: Voyage AI for embeddings (voyage-4). Answer generation uses one of
  Anthropic, Gemini or Ollama, chosen with the LLM_PROVIDER env var
  (default: anthropic). Code: lib/rag/generateAnswer.ts
- Auth: Role-based access control (admin / editor / viewer), scoped per workspace
- Deployment: Docker (multi-stage, standalone output) + GitHub Actions CI
  (typecheck, lint, build) + Render free plan, with MongoDB Atlas and an
  UptimeRobot monitor. Health check route: /api/health

## Roles
- Admin: create/manage workspace, invite/remove members, assign roles, 
  create folders, write/edit docs, use AI search
  (Built so far: invites. NOT built yet: removing members, changing roles,
  workspace settings.)
- Editor: create, rename and delete folders and documents, write/edit 
  docs, use AI search — cannot manage team or workspace settings
- Viewer: read-only access to docs, use AI search — cannot create/edit

## Data model
- workspaces: { _id, name, plan }
- users: { _id, email, passwordHash, name }
- memberships: { userId, workspaceId, role }
- documents: { _id, workspaceId, folderId, title, content, updatedAt }
- folders: { _id, workspaceId, name }

## Multi-tenancy rule
Every document, folder, and query MUST be scoped by workspaceId. 
No query should ever return data across workspaces.

## Build order
1. Auth + workspace creation + invite flow
2. Folders + document CRUD + markdown editor
3. RAG pipeline: chunk docs → embed → store in MongoDB Atlas Vector 
   Search → retrieve on query → generate answer with citation
4. Dockerize the app — done
5. Deploy — done on Render (the original plan said AWS)
6. CI via GitHub Actions — done (.github/workflows/ci.yml); CD is not set up

## Screens
Login/Signup, Create workspace, Main dashboard, Folder/documents list, 
Document editor, Document viewer (read-only), AI search/chat, Team 
management (admin only), Settings (not built yet)
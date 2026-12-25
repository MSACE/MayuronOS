# MayuronOS

> An interactive AI learning workspace for software engineers—turning technical questions into runnable code labs, 3D & 2D architecture models, multi-perspective design reviews, and SM-2 spaced repetition recall.

![Next.js](https://img.shields.io/badge/Next.js-16.3%20(Turbopack)-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)
![License](https://img.shields.io/badge/license-MIT-green)

## Key Capabilities

- **Adaptive Learning Studio (`/learn`)** — Streaming Generative UI tutor ([use-chat-stream.ts](src/hooks/use-chat-stream.ts)) with **First Principles / Builder / Deep Internals** depth controls, **1-click contextual pivots** (Flow Map, Code Lab, Quiz Me, Recall Deck, 3D Model, Tradeoffs), and curated modern tech tracks (`AI & Agents`, `Web & Runtimes`, `Distributed Systems`, `Databases`).
- **3D Spatial + 2D System Flow + UML Sequence + Mermaid Export (`/visualize`)** — Generates interactive 3D concept worlds using React Three Fiber alongside an industry-standard **2D C4-style flow diagram**, **UML sequence diagram**, and **1-click Mermaid export** (`flowchart LR` and `sequenceDiagram`).
- **Isolated In-Browser Code & Redis Lab** — Runs **JavaScript & TypeScript** inside an isolated browser Web Worker with test-case evaluation, includes a stateful **in-memory Redis 7.2 CLI engine** (`SET`, `GET`, `HSET`, `ZADD`, `OBJECT ENCODING`, `MEMORY USAGE`), and supports remote Piston container execution (`CODE_RUNNER_URL`) or AI dry-run execution tracing.
- **Multi-Perspective Design Review (`/swarm`)** — Evaluates architectural trade-offs across four engineering lenses: System Design, Performance, Security, and Developer Experience.
- **SM-2 Spaced Repetition & Mastery Analytics (`/analytics`)** — Tracks completed quizzes, 90-day cognitive activity heatmaps, Ebbinghaus retention estimates, and a live **Due for Active Recall** SM-2 review queue.
- **API Guardrails & Hybrid Persistence** — Zod schema validation, body-size limits, in-memory rate-limiting ([request-guard.ts](src/lib/api/request-guard.ts)), and automatic local-first fallback when `DATABASE_URL` (PostgreSQL + Drizzle ORM) is not configured.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16.3 (Turbopack, App Router) + React 19 + TypeScript |
| Styling & Motion | Tailwind CSS 4 + Framer Motion |
| AI Orchestration | Vercel AI SDK (`@ai-sdk/google`, `@ai-sdk/groq`) with model failover |
| 3D & Diagrams | Three.js, React Three Fiber, Drei, custom SVG 2D/Sequence + Mermaid export |
| Persistence | Drizzle ORM + PostgreSQL (with local-first `localStorage` fallback) |
| Validation & Testing | Zod 4 + Node.js native test runner (`node --test`) |

## Getting Started

### Prerequisites

- Node.js 22+
- npm 10+
- A Google Gemini API key and/or Groq API key

### Installation

```bash
git clone https://github.com/MSACE/mayuron-os.git
cd mayuron-os
npm install
cp .env.example .env.local
```

Add your AI key(s) in `.env.local`:

- `GOOGLE_GENERATIVE_AI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/))
- `GROQ_API_KEY` (optional failover from [Groq Console](https://console.groq.com/))
- `DATABASE_URL` *(optional)* — PostgreSQL connection string for cross-device session persistence; works locally out of the box without it.
- `CODE_RUNNER_URL` *(optional)* — Self-hosted Piston endpoint for container execution of Python, Go, Rust, Java, C++, SQL, and Bash.

### Scripts

```bash
npm run dev      # Start development server at http://localhost:3000
npm test         # Run unit tests (SM-2 engine, Redis CLI, spatial synthesizer)
npm run lint     # Run ESLint checks
npm run build    # Create production build & run TypeScript verification
```

## Project Structure

```
src/
├── app/
│   ├── page.tsx                  # Landing workspace & interactive globe
│   ├── learn/page.tsx            # Adaptive learning studio & Generative UI stream
│   ├── visualize/page.tsx        # 3D spatial, 2D architecture & sequence explorer
│   ├── swarm/page.tsx            # Multi-perspective architectural decision review
│   ├── analytics/page.tsx        # Mastery telemetry, 90-day heatmap & SM-2 queue
│   └── api/                      # Streaming chat, 3D synth, swarm, code runner & sessions
├── components/
│   ├── generative/               # Quiz, 3D/2D diagrams, Code Sandbox, Spaced Repetition
│   ├── analytics/                # Activity heatmap
│   ├── home/                     # Landing globe & capability tabs
│   └── ui/                       # Chat bubble, input, sidebar, voice visualizer
├── db/                           # Drizzle ORM schema & PostgreSQL client
├── hooks/                        # Streaming Generative UI & voice hooks
└── lib/
    ├── ai/                       # SM-2 spaced repetition, spatial synth, swarm defs
    ├── analytics/                # Mastery & retention decay engine
    ├── api/                      # Rate-limiting & Zod request guards
    ├── storage/                  # Hybrid Postgres / local-first session store
    └── utils/                    # Web Worker JS/TS runner, local Redis CLI, constants
```

## Author & License

Created by **Mayur Saini**.  
Distributed under the MIT License. See [LICENSE](./LICENSE) for details.

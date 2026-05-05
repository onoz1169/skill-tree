# Skill Tree

Personal skill tree visualization app with MBTI profiling and LLM-powered growth recommendations.

Built with **Tauri v2 + React + TypeScript + ReactFlow**.

## Features

- **Skill Tree Graph** — Visualize your skills, goals, challenges, and learning nodes as an interactive graph
- **MBTI Profiling** — 4-axis radar chart (Extraversion / Intuition / Thinking / Judging) with auto-detection or manual input
- **Common vs Unique Skills** — SFIA-based taxonomy (~120 skills) distinguishes general skills from your personal expertise
- **LLM Recommendations** — Two growth directions: incremental (現状延長) and transformative combinatorial leaps (新しい未来)
- **Learn → Share → Reflect cycle**
  - Level-up notes to capture what you learned
  - Auto-generated share text (LinkedIn / X / bio / resume bullets)
  - Weekly/monthly deep reflection with growth score
- **AI Tree Generation** — Generate your skill tree from a Q&A session or career text paste
- **SFIA Organizer** — LLM re-classifies existing nodes as common or unique

## Tech Stack

| Layer | Tech |
|-------|------|
| Desktop | Tauri v2 |
| UI | React 19 + TypeScript |
| Graph | @xyflow/react (ReactFlow) |
| State | Zustand |
| Storage | Dexie (IndexedDB) |
| LLM | Claude / OpenAI / Gemini / Ollama |
| Animation | Framer Motion |

## Getting Started

### Prerequisites

- [Rust](https://rustup.rs/) (for Tauri)
- Node.js 20+
- One of: Anthropic / OpenAI / Google Gemini API key, or [Ollama](https://ollama.com/) running locally

### Setup

```bash
# Install dependencies
npm install

# Copy env file and set your API key
cp .env.example .env.local
# Edit .env.local — set VITE_LLM_PROVIDER and the corresponding API key

# Run in development (opens Tauri window)
npm run tauri dev

# Or run as web app only (http://localhost:5173)
npm run dev
```

### LLM Configuration

Edit `.env.local`:

```env
# Choose provider: claude | openai | gemini | ollama | none
VITE_LLM_PROVIDER=gemini
VITE_GOOGLE_API_KEY=your-key-here
VITE_GEMINI_MODEL=gemini-2.5-flash
```

Set `VITE_LLM_PROVIDER=none` to use the app without LLM (fallback messages only).

## Data Storage

All data is stored locally in the browser's IndexedDB via Dexie. Nothing is sent to any server except LLM API calls.

## License

MIT

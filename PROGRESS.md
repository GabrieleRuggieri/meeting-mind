# PROGRESS.md

## 2026-06-21 — MVP completo

### Completato

- [x] Scaffolding Next.js 15 + TypeScript + Tailwind
- [x] Schema Zod + AI SDK v6 structured output
- [x] Integrazione Groq (`llama-3.3-70b-versatile`)
- [x] API route `/api/analyze`
- [x] Landing page con input testo e upload file
- [x] Parsing PDF, DOCX, TXT, MD
- [x] Pagina risultati: summary, action table, mind map, kanban
- [x] Mind map interattiva (React Flow)
- [x] Kanban drag-and-drop (dnd-kit)
- [x] Export CSV, PNG, PDF
- [x] Persistenza localStorage (Zustand)
- [x] Documentazione (README, ARCHITECTURE)

### Branch strategy

| Branch | Contenuto |
|--------|-----------|
| `main` | Docs iniziali |
| `chore/project-scaffolding` | Next.js setup, UI base |
| `feat/analysis-api` | LLM, schema, API |
| `feat/input-page` | Landing + form input |
| `feat/result-ui` | Componenti output |
| `feat/export-persistence` | Export + store |
| `docs/architecture` | README, ARCHITECTURE, env |

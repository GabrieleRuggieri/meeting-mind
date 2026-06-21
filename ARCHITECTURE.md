# ARCHITECTURE.md — MeetingMind

## Panoramica

MeetingMind è un'app web stateless che analizza testo di riunioni tramite LLM e produce output strutturati visualizzati nel browser.

```
Browser → /api/analyze → Groq (via AI SDK) → JSON validato (Zod) → UI
```

## Stack

| Layer | Tecnologia | Motivazione |
|-------|------------|-------------|
| Framework | Next.js 15 App Router | SSR, API routes, deploy Vercel |
| AI | Vercel AI SDK v6 + Groq | Structured output, provider free tier |
| Validazione | Zod | Schema unico per LLM output + API |
| UI | Tailwind + componenti custom | Leggero, no dipendenze UI pesanti |
| Mind Map | @xyflow/react | Interattiva out-of-the-box |
| Kanban | @dnd-kit | Accessibile, drag-and-drop |
| Stato | Zustand + persist | Kanban e risultati in localStorage |
| File parsing | pdf-parse, mammoth | Estrazione testo server-side |

## Modello dati

```typescript
AnalysisResult {
  summary: string          // max ~100 parole
  mindmap: {
    root: string
    children: MindMapNode[]  // ricorsivo
  }
  actions: ActionItem[] {
    id, task, owner?, deadline?, priority, status
  }
}
```

## Flusso analisi

1. Utente incolla testo o carica file
2. Client valida lunghezza minima (20 char)
3. File → estrazione testo lato client (FormData) o server via buffer
4. POST `/api/analyze` con `{ text }`
5. Server: `validateMeetingText` → `analyzeMeeting`
6. AI SDK `generateText` + `Output.object({ schema })` → Groq
7. Zod valida output, retry automatico (max 2)
8. JSON tipizzato → frontend → Zustand store → `/result`

## Sicurezza

- `GROQ_API_KEY` solo server-side (`.env.local`)
- Validazione input: min/max length, MIME type, file size (5 MB)
- Nessun dato persistito server-side (MVP stateless)
- localStorage solo lato client

## ADR

- **ADR 0001**: Groq invece di Claude — free tier, velocità, sufficiente per estrazione strutturata
- **ADR 0002**: Stateless MVP — no DB/auth fino a V2 (condivisione link, account)

## Ambienti

| Ambiente | Config |
|----------|--------|
| development | `.env.local` con GROQ_API_KEY |
| production | Vercel env vars |

## Limiti noti

- Groq free tier: ~30 RPM, 6K TPM — trascrizioni molto lunghe possono fallire
- PDF scansionati (immagini) non supportati — serve OCR (fuori scope MVP)
- Audio diretto (MP3) non supportato — solo paste trascrizione

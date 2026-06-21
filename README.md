# MeetingMind

Trasforma note e trascrizioni di riunioni in mind map, summary, action items e kanban — in secondi.

## Stack

- **Next.js 15** (App Router) + TypeScript + Tailwind CSS
- **Vercel AI SDK v6** + **Groq** (`llama-3.3-70b-versatile`)
- **Zod** — structured output e validazione
- **React Flow** — mind map interattiva
- **dnd-kit** — kanban drag-and-drop
- **Zustand** — stato client + persistenza localStorage

## Setup

```bash
# 1. Clona e installa
git clone https://github.com/GabrieleRuggieri/meeting-mind.git
cd meeting-mind
npm install

# 2. Configura env
cp .env.example .env.local
# Aggiungi GROQ_API_KEY da https://console.groq.com/keys

# 3. Avvia dev server
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000).

## Deploy su Vercel

1. Importa il repo su [vercel.com](https://vercel.com)
2. Aggiungi la variabile d'ambiente `GROQ_API_KEY`
3. Deploy automatico ad ogni push su `main`

## Funzionalità

- Input testo libero o upload file (PDF, DOCX, TXT, MD)
- Analisi AI con output strutturato (summary, mind map, action items)
- Mind map interattiva (zoom, pan, minimap)
- Kanban board con drag-and-drop
- Export CSV, PNG (mind map), PDF (report)
- Persistenza risultati in localStorage

## Documentazione

| File | Contenuto |
|------|-----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Stack, decisioni, modello dati |
| [RULES.md](./RULES.md) | Best practice di sviluppo |
| [meetingmind-project.md](./meetingmind-project.md) | Specifica prodotto |
| [PROGRESS.md](./PROGRESS.md) | Cronologia sviluppo |
| [BACKLOG.md](./BACKLOG.md) | Roadmap futura |

## Licenza

MIT

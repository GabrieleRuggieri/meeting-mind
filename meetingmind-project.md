# MeetingMind 🧠
### Trasforma le tue riunioni in azione — in secondi

---

## Il Problema

Ogni riunione genera confusione: note sparse, chi ha detto cosa, chi doveva fare cosa, entro quando. Il risultato è che il 60% delle decisioni prese in riunione non vengono mai eseguite.

**MeetingMind risolve questo.** Incolla il testo di una riunione — o carica un file — e ottieni istantaneamente una mappa visiva, le action items con owner e deadline, e un kanban pronto all'uso.

---

## Cosa fa l'utente

1. **Incolla testo** libero (appunti, trascrizione, punti chiave) **oppure carica un file** (PDF, DOCX, TXT) **oppure incolla una trascrizione audio**
2. Clicca **"Analizza riunione"**
3. Riceve in 5-10 secondi tre output affiancati:
   - Una **mind map** dei temi principali
   - Un **summary narrativo** di 3-5 righe
   - Le **action items** con owner, deadline e priorità
   - Un **kanban board** con le task organizzate per stato (To Do / In Progress / Done)
4. Può **esportare** tutto (PNG della mind map, PDF del summary, CSV delle action items)

---

## Output Dettagliati

### 🗺️ Mind Map
Visualizzazione ad albero dei macro-temi emersi nella riunione, con sotto-temi annidati. Interattiva (zoom, pan, click per espandere). Generata con una libreria SVG/canvas lato client.

### 📋 Summary
Paragrafo sintetico che risponde a: *di cosa si è parlato*, *cosa è stato deciso*, *quali sono i prossimi passi*. Tono professionale, max 100 parole.

### ✅ Action Items
Tabella strutturata con:
| # | Task | Owner | Deadline | Priorità |
|---|------|-------|----------|----------|
| 1 | Preparare la demo | Marco | Venerdì 27 | Alta |
| 2 | Revisionare il contratto | Lucia | Prossima settimana | Media |

Owner e deadline vengono estratti dal testo se presenti, altrimenti marcati come `[da assegnare]`.

### 📌 Kanban Board
Le stesse action items organizzate in tre colonne drag-and-drop: **To Do**, **In Progress**, **Done**. L'utente può spostare le card e lo stato si aggiorna in tempo reale.

---

## Stack Tecnico

```
Frontend     → Next.js 14 (App Router) + Tailwind CSS
AI Engine    → Anthropic Claude API (claude-sonnet-4-6)
Mind Map     → React Flow o D3.js (libreria open source)
Kanban       → dnd-kit (drag and drop accessibile)
File Upload  → API Routes di Next.js (parsing lato server)
Hosting      → Vercel (piano gratuito, deploy automatico da GitHub)
Dominio      → .vercel.app gratis / opzione .com ~10€/anno
Database     → nessuno (stateless, tutto in sessione browser)
Auth         → nessuna per MVP
```

**Costo operativo mensile stimato: ~0€** per uso personale/portfolio.  
La Anthropic API ha un costo pay-per-use irrisorio (~$0.001 per analisi).

---

## Architettura (alto livello)

```
[Browser]
    │
    ├── Upload file / Incolla testo
    │
    ▼
[Next.js API Route /api/analyze]
    │
    ├── Estrae testo dal file (pdf-parse, mammoth)
    │
    ├── Chiama Claude API con prompt strutturato
    │       → risponde in JSON: { summary, mindmap, actions }
    │
    ▼
[Frontend React]
    │
    ├── Renderizza Mind Map (React Flow)
    ├── Renderizza Summary (testo)
    ├── Renderizza Action Items (tabella)
    └── Renderizza Kanban (dnd-kit)
```

### Prompt Strategy
Un singolo prompt invia tutto il testo della riunione e chiede a Claude di restituire un JSON con schema fisso:

```json
{
  "summary": "string (max 100 parole)",
  "mindmap": {
    "root": "Nome riunione",
    "children": [
      { "label": "Tema 1", "children": ["Punto A", "Punto B"] },
      { "label": "Tema 2", "children": ["Punto C"] }
    ]
  },
  "actions": [
    {
      "id": 1,
      "task": "string",
      "owner": "string | null",
      "deadline": "string | null",
      "priority": "alta | media | bassa",
      "status": "todo"
    }
  ]
}
```

---

## Input Supportati

| Tipo | Come funziona |
|------|---------------|
| Testo libero | Textarea diretta, paste da qualsiasi fonte |
| PDF | Upload → estrazione testo con `pdf-parse` |
| DOCX | Upload → estrazione testo con `mammoth` |
| TXT / MD | Upload → lettura diretta |
| Trascrizione audio | Paste del testo (es. da Otter.ai, Zoom) |

> Audio diretto (MP3/MP4) è fuori scope per il MVP ma espandibile con Whisper API.

---

## MVP vs Roadmap

### MVP (1-2 settimane)
- [x] Input testo libero
- [x] Summary + Action Items + Kanban
- [x] Mind map statica (non interattiva)
- [x] Export action items in CSV
- [x] Design responsivo

### V2 (futuro)
- [ ] Upload file PDF/DOCX
- [ ] Mind map interattiva (zoom/pan)
- [ ] Salvataggio riunioni (localStorage o account)
- [ ] Condivisione link riunione (URL univoco)
- [ ] Export PDF completo (summary + kanban)
- [ ] Integrazione Notion / Slack / Jira

---

## Potenziale Virale

Il prodotto è shareable per natura: l'output visivo (mind map + kanban) è pensato per essere condiviso su LinkedIn, Twitter/X, e nei gruppi Slack/Teams aziendali. Il copy suggerito per il lancio:

> *"Ho appena analizzato 45 minuti di riunione in 8 secondi. Ecco cosa ne è uscito 👇"*

Target primario: **founder, team lead, consulenti, PM** — persone che vivono di riunioni e odiano prendere note.

---

## Nome e Brand

**MeetingMind** — chiaro, memorabile, descrittivo.

Alternative: `MeetFlow`, `NoteForge`, `Debrief.ai`, `ClearMeet`

---

## Struttura File del Progetto

```
meetingmind/
├── app/
│   ├── page.tsx              # Landing + form input
│   ├── result/page.tsx       # Pagina output (summary, mappa, kanban)
│   └── api/
│       └── analyze/route.ts  # Server action → chiama Claude
├── components/
│   ├── MindMap.tsx           # Componente React Flow
│   ├── KanbanBoard.tsx       # Componente dnd-kit
│   ├── ActionTable.tsx       # Tabella action items
│   └── Summary.tsx           # Card summary
├── lib/
│   ├── claude.ts             # Wrapper Anthropic API
│   └── fileParser.ts         # Estrazione testo da file
├── public/
└── README.md
```

---

## Come Deployarlo Gratis

```bash
# 1. Crea repo su GitHub
# 2. Importa su Vercel (vercel.com → "New Project")
# 3. Aggiungi env variable:
ANTHROPIC_API_KEY=sk-ant-...

# 4. Deploy automatico ad ogni push su main
# Il sito è live su: https://meetingmind.vercel.app
```

---

*Documento generato il 21/06/2026 — pronto per iniziare lo sviluppo.*

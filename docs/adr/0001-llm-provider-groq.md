# ADR 0001: Groq come provider LLM

## Stato
Accettato

## Contesto
MeetingMind richiede analisi testuale con output JSON strutturato. Il doc originale proponeva Anthropic Claude (pay-per-use). Obiettivo: costo operativo ~0€ per portfolio/demo.

## Decisione
Usiamo **Groq** con modello `llama-3.3-70b-versatile` via Vercel AI SDK.

## Conseguenze
+ Free tier generoso (no carta di credito)
+ Velocità inferenza eccellente (~5-10s)
+ AI SDK `Output.object()` + Zod per output affidabile
- Qualità leggermente inferiore a Claude su testi ambigui
- Rate limit TPM può bloccare trascrizioni molto lunghe

## Alternative considerate
- Anthropic Claude — migliore qualità, costo per uso
- Google Gemini Flash — 1M context, privacy free tier dubbia
- OpenRouter — aggregatore, limiti free variabili

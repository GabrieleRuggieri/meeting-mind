/**
 * Diagnostica connessione Groq (non stampa la API key).
 * Uso: node scripts/diagnose-groq.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadGroqKey() {
  const envPath = resolve(process.cwd(), ".env");
  const raw = readFileSync(envPath, "utf8");
  const line = raw.split("\n").find((l) => l.startsWith("GROQ_API_KEY="));
  if (!line) return { key: null, issue: "GROQ_API_KEY mancante in .env" };

  const value = line.slice("GROQ_API_KEY=".length);
  const trimmed = value.trim();

  if (!trimmed) return { key: null, issue: "GROQ_API_KEY vuota" };
  if (value !== trimmed) {
    return { key: trimmed, issue: "GROQ_API_KEY ha spazi/newline extra — verrà usata versione trim()" };
  }
  if (!trimmed.startsWith("gsk_")) {
    return { key: trimmed, issue: "GROQ_API_KEY non inizia con gsk_ — potrebbe essere errata" };
  }

  return { key: trimmed, issue: null };
}

async function testGroq(key) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: "Rispondi solo: ok" }],
      max_tokens: 5,
    }),
  });

  const body = await res.text();
  return { status: res.status, body: body.slice(0, 300) };
}

const { key, issue } = loadGroqKey();

if (issue) console.log("⚠️ ", issue);
if (!key) {
  console.log("❌ Impossibile testare senza GROQ_API_KEY valida.");
  process.exit(1);
}

console.log("🔍 Test connessione diretta a api.groq.com …");
try {
  const result = await testGroq(key);
  console.log(`   HTTP ${result.status}`);
  console.log(`   Risposta: ${result.body}`);

  if (result.status === 200) {
    console.log("✅ Groq risponde correttamente. Il problema potrebbe essere nello structured output.");
  } else if (result.status === 401) {
    console.log("❌ Chiave non valida. Rigenerala su https://console.groq.com/keys");
  } else if (result.status === 403) {
    console.log("❌ Groq/Cloudflare blocca la tua rete (VPN, firewall, IP sospetto).");
    console.log("   Prova: disattiva VPN, cambia rete Wi‑Fi, rigenera la chiave API.");
  } else if (result.status === 429) {
    console.log("❌ Limite rate raggiunto. Riprova tra qualche minuto.");
  } else {
    console.log("❌ Errore inatteso. Controlla console.groq.com");
  }
} catch (error) {
  console.log("❌ Errore di rete:", error instanceof Error ? error.message : error);
}

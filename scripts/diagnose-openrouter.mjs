/**
 * Diagnostica OpenRouter (non stampa la API key).
 * Uso: node scripts/diagnose-openrouter.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const MODEL = process.env.OPENROUTER_MODEL?.trim() || "openrouter/free";

function loadKey(name) {
  const envPath = resolve(process.cwd(), ".env");
  const raw = readFileSync(envPath, "utf8");
  const line = raw.split("\n").find((l) => l.startsWith(`${name}=`));
  if (!line) return { key: null, issue: `${name} mancante in .env` };
  const value = line.slice(`${name}=`.length).trim();
  if (!value) return { key: null, issue: `${name} vuota` };
  return { key: value, issue: null };
}

async function testOpenRouter(key, body, label) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "MeetingMind",
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  return { label, status: res.status, body: text.slice(0, 600) };
}

const { key, issue } = loadKey("OPENROUTER_API_KEY");
if (issue) console.log("⚠️ ", issue);
if (!key) {
  console.log("❌ Impossibile testare senza OPENROUTER_API_KEY.");
  process.exit(1);
}

console.log(`🔍 Modello: ${MODEL}\n`);

const tests = [
  {
    label: "Chat semplice",
    body: {
      model: MODEL,
      messages: [{ role: "user", content: "Rispondi solo: ok" }],
      max_tokens: 10,
    },
  },
  {
    label: "JSON mode (response_format json_object)",
    body: {
      model: MODEL,
      messages: [
        {
          role: "user",
          content:
            'Rispondi con JSON: {"summary":"test","mindmap":{"root":"Riunione","children":[]},"actions":[{"id":1,"task":"t","owner":null,"deadline":null,"priority":"media","status":"todo"}]}',
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 200,
    },
  },
];

for (const test of tests) {
  try {
    const result = await testOpenRouter(key, test.body, test.label);
    console.log(`--- ${result.label} ---`);
    console.log(`HTTP ${result.status}`);
    console.log(result.body);
    console.log();
  } catch (error) {
    console.log(`--- ${test.label} ---`);
    console.log("❌ Errore rete:", error instanceof Error ? error.message : error);
    console.log();
  }
}

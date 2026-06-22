/**
 * Confronta modelli free OpenRouter (non stampa la API key).
 * Uso: node scripts/compare-openrouter-free.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const MODELS = [
  "openrouter/free",
  "qwen/qwen3-next-80b-a3b-instruct:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-nano-30b-a3b:free",
  "meta-llama/llama-3.3-70b-instruct:free",
];

function loadKey() {
  const envPath = resolve(process.cwd(), ".env");
  const raw = readFileSync(envPath, "utf8");
  const line = raw.split("\n").find((l) => l.startsWith("OPENROUTER_API_KEY="));
  return line?.slice("OPENROUTER_API_KEY=".length).trim() ?? null;
}

async function testModel(key, model) {
  const started = Date.now();
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "MeetingMind",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content:
            'Rispondi SOLO con JSON: {"ok":true,"lingua":"italiano"}',
        },
      ],
      max_tokens: 40,
    }),
  });

  const body = await res.text();
  return {
    model,
    status: res.status,
    ms: Date.now() - started,
    snippet: body.slice(0, 180).replace(/\n/g, " "),
  };
}

const key = loadKey();
if (!key) {
  console.log("❌ OPENROUTER_API_KEY mancante in .env");
  process.exit(1);
}

console.log("🔍 Test modelli free OpenRouter...\n");

for (const model of MODELS) {
  try {
    const result = await testModel(key, model);
    const icon = result.status === 200 ? "✅" : "❌";
    console.log(`${icon} ${result.model}`);
    console.log(`   HTTP ${result.status} in ${result.ms}ms`);
    console.log(`   ${result.snippet}`);
    console.log();
  } catch (error) {
    console.log(`❌ ${model}`);
    console.log(`   Errore rete: ${error instanceof Error ? error.message : error}`);
    console.log();
  }
}

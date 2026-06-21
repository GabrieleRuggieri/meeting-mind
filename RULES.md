# RULES.md — Development Best Practices

> Documento di riferimento personale. Stack-agnostic, aggiornabile nel tempo.
> **Principio guida**: il codice viene scritto una volta, letto cento volte. Scrivi sempre per chi leggerà dopo — che spesso sei tu stesso tra 6 mesi.

---

## Indice

1. [Mindset & Principi Fondamentali](#1-mindset--principi-fondamentali)
2. [Gestione Repository GitHub](#2-gestione-repository-github)
3. [Branching Strategy](#3-branching-strategy)
4. [Commit Convention](#4-commit-convention)
5. [Pull Request & Code Review](#5-pull-request--code-review)
6. [Qualità del Codice](#6-qualità-del-codice)
7. [Naming Conventions](#7-naming-conventions)
8. [Gestione degli Errori](#8-gestione-degli-errori)
9. [Testing](#9-testing)
10. [Documentazione](#10-documentazione)
11. [Sicurezza](#11-sicurezza)
12. [Performance](#12-performance)
13. [Gestione delle Dipendenze](#13-gestione-delle-dipendenze)
14. [Environment & Configurazione](#14-environment--configurazione)
15. [Pattern Architetturali](#15-pattern-architetturali)
16. [Osservabilità](#16-osservabilità)
17. [Checklist Pre-Push](#17-checklist-pre-push)

---

## 1. Mindset & Principi Fondamentali

### Regole

- **Capisci prima di scrivere.** Nessuna riga di codice prima di aver compreso il problema reale — non solo quello dichiarato.
- **Fai una cosa sola, fatta bene.** Ogni funzione, modulo, classe deve avere una singola responsabilità chiara.
- **Preferisci la semplicità.** Se non riesci a spiegare la soluzione in 2 frasi, è troppo complessa.
- **Non aggiungere ciò che non serve ora** (YAGNI — You Aren't Gonna Need It).
- **Non ripeterti** (DRY), ma non astrarre prematuramente: tre occorrenze identiche giustificano un'astrazione, una no.
- **Separa lettura e scrittura** (CQS): una funzione o legge lo stato o lo modifica, mai entrambe le cose.
- **Sii liberale in ciò che accetti, rigoroso in ciò che emetti** (Postel's Law): valida e normalizza l'input in ingresso, garantisci un output ben definito.

### Motivazione

La complessità accidentale è il principale nemico della manutenibilità. Ogni strato di astrazione inutile è debito tecnico travestito da eleganza.

### Anti-pattern comuni

| Anti-pattern | Problema | Soluzione |
|---|---|---|
| "Lo aggiusto dopo" | Non succede mai | Fix subito o apri un issue tracciato |
| Over-engineering | Codice incomprensibile | YAGNI + refactor quando serve davvero |
| Copy-paste silenzioso | Bug duplicati | Astrai solo quando hai 3+ casi identici |
| "Funziona, non tocco" | Debito tecnico che cresce | Refactor progressivo con test di copertura |

### Command/Query Separation (CQS)

Una funzione o **legge** lo stato o lo **modifica** — mai entrambe le cose. Rende il codice prevedibile e testabile.

```python
# ❌ Fa due cose: modifica lo stato E restituisce il risultato
def pop_and_get_first(items: list):
    first = items[0]
    items.remove(first)
    return first

# ✅ Separazione netta
def get_first(items: list):        # Query: solo lettura
    return items[0]

def remove_first(items: list):     # Command: solo modifica
    items.pop(0)
```

> **Eccezione accettata**: operazioni atomiche dove separare creerebbe race condition (es. `queue.pop()`, `atomic_increment()`). Documentale esplicitamente.

### Postel's Law (Robustness Principle)

*"Be liberal in what you accept, be conservative in what you send."*

Applicazione pratica: nei punti di ingresso (API, parser, form handler), normalizza e valida l'input il prima possibile. Nei punti di uscita, garantisci un contratto preciso e stabile.

```typescript
// ❌ Input accettato così com'è, output inconsistente
function createUser(data: any) {
  return { name: data.name, email: data.EMAIL || data.email }
}

// ✅ Normalizza in ingresso, contratto preciso in uscita
function createUser(raw: unknown): User {
  const input = parseAndNormalizeInput(raw)   // valida e normalizza
  return {
    name: input.name.trim(),
    email: input.email.toLowerCase(),         // output sempre in formato definito
  }
}
```

---

## 2. Gestione Repository GitHub

### Struttura base di un repository

```
project-name/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── workflows/          # CI/CD (GitHub Actions)
├── src/                    # Codice sorgente
├── tests/                  # Test
├── docs/                   # Documentazione estesa
├── .env.example            # Template variabili d'ambiente (MAI .env reale)
├── .gitignore
├── RULES.md                # Questo file
├── README.md
└── CHANGELOG.md
```

### README.md — cosa deve contenere

Un README è il biglietto da visita del progetto. Deve rispondere a queste domande in ordine:

1. **Cos'è?** — Una riga, max due.
2. **Perché esiste?** — Problema che risolve.
3. **Come si installa?** — Passi copiabili e funzionanti.
4. **Come si usa?** — Esempio minimo funzionante.
5. **Come si contribuisce?** — Link a RULES.md o sezione dedicata.
6. **Licenza.**

### .gitignore

- Genera sempre da [gitignore.io](https://www.toptal.com/developers/gitignore) in base allo stack.
- Aggiungi manualmente: file `.env`, directory di build locali, cache degli IDE.
- **Non committare mai**: chiavi API, password, certificati, token, dati personali.

### GitHub Issues

- Ogni task, bug, o idea va in un Issue — anche se sei solo tu.
- Usa le **label** per categorizzare: `bug`, `feature`, `refactor`, `docs`, `chore`.
- Referenzia gli issue nei commit e nelle PR con `#numero`.

```
# Esempio: chiude automaticamente l'issue al merge
git commit -m "fix: risolve crash su input vuoto (closes #42)"
```

---

## 3. Branching Strategy

Usa **GitHub Flow** per progetti personali e piccoli team — semplice ed efficace.

```
main
  └── feature/login-page
  └── fix/null-pointer-on-submit
  └── refactor/auth-module
  └── chore/update-dependencies
```

### Regole

- `main` è **sempre deployabile**.
- **Flusso predefinito:** branch dedicato → PR → review → merge su `main`. Anche da solo, la PR costringe una pausa di review prima del merge.
- **Eccezione (lavoro solitario):** merge o push diretto su `main` solo se hai verificato il diff, i test passano e sai esattamente cosa stai integrando — non per comodità o «fix veloci» non controllati.
- Crea un branch per ogni unità di lavoro, anche piccola (consigliato anche in solitaria).
- Nomenclatura branch: `tipo/descrizione-in-kebab-case`

| Prefisso | Quando usarlo |
|---|---|
| `feature/` | Nuova funzionalità |
| `fix/` | Bug fix |
| `refactor/` | Ristrutturazione senza cambio funzionalità |
| `chore/` | Task di manutenzione (deps, config, CI) |
| `docs/` | Solo documentazione |
| `test/` | Aggiunta o fix di test |
| `hotfix/` | Fix urgente su produzione |

### Anti-pattern

- ❌ Lavorare direttamente su `main`
- ❌ Branch con nomi generici tipo `test`, `fix`, `new-stuff`
- ❌ Branch vissuti per settimane senza merge (divergono troppo da main)

---

## 4. Commit Convention

Segui **Conventional Commits** ([spec](https://www.conventionalcommits.org)):

```
<tipo>(<scope opzionale>): <descrizione breve in imperativo>

[corpo opzionale: spiega il PERCHÉ, non il cosa]

[footer opzionale: breaking changes, issue refs]
```

### Tipi di commit

| Tipo | Quando usarlo |
|---|---|
| `feat` | Nuova funzionalità visibile all'utente |
| `fix` | Bug fix |
| `refactor` | Cambio interno senza effetti esterni |
| `test` | Aggiunta o modifica di test |
| `docs` | Solo documentazione |
| `chore` | Manutenzione, dipendenze, config |
| `style` | Formattazione, whitespace (no logica) |
| `perf` | Miglioramento di performance |
| `ci` | Modifiche a pipeline CI/CD |
| `revert` | Revert di un commit precedente |

### Esempi

```bash
# ✅ Corretto
feat(auth): aggiunge login con OAuth Google
fix(cart): corregge calcolo totale con coupon applicato
refactor(api): estrae logica di paginazione in utility separata
chore: aggiorna dipendenze a versioni LTS

# ❌ Sbagliato
git commit -m "fix"
git commit -m "aggiornamenti vari"
git commit -m "WIP"
git commit -m "funziona"
```

### Regole per il messaggio

- **Imperativo presente**: "aggiunge", non "aggiunto" o "aggiungere"
- **Max 72 caratteri** nella prima riga
- Il corpo spiega **perché**, non cosa (il cosa lo vede il diff)
- Un commit = una modifica logica. Non mischiare refactor + feature nello stesso commit.

---

## 5. Pull Request & Code Review

Anche lavorando da solo, le PR sono utili: forzano una review consapevole prima del merge su main.

### Template PR (salva in `.github/pull_request_template.md`)

```markdown
## Cosa fa questa PR?
<!-- Descrizione breve e chiara -->

## Perché è necessaria?
<!-- Problema risolto o funzionalità aggiunta -->

## Come è stata testata?
<!-- Manuale / Unit test / Integration test -->

## Breaking changes?
- [ ] Sì (descrivi cosa si rompe e come migrare)
- [ ] No

## Checklist
- [ ] Il codice compila senza errori
- [ ] I test passano
- [ ] Non ho committato file sensibili (.env, chiavi)
- [ ] Ho aggiornato la documentazione se necessario
```

### Regole

- Ogni PR deve essere **piccola e focalizzata**. PR enormi non vengono mai reviewate bene.
- Mai fare self-merge su PR che toccano logica critica senza averla riletta a mente fredda.
- Usa i **draft PR** per lavoro in corso che vuoi tracciare ma non è pronto al merge.
- Squash dei commit al merge per mantenere la history di `main` pulita.

---

## 6. Qualità del Codice

### Leggibilità prima di tutto

```python
# ❌ Oscuro
def p(x, y, z):
    return x * y * (1 - z/100)

# ✅ Auto-documentante
def calculate_discounted_price(unit_price, quantity, discount_percentage):
    return unit_price * quantity * (1 - discount_percentage / 100)
```

### Funzioni

- **Una funzione = una responsabilità**. Se scrivi "e" quando la descrivi, spezzala.
- Lunghezza ideale: visibile in un'unica schermata (~30-40 righe max).
- Argomenti: idealmente ≤3. Oltre, usa un oggetto/struct/dict.
- Evita i **flag arguments** (bool passato per cambiare comportamento):

```javascript
// ❌ Flag argument — fa due cose diverse
renderUser(user, true)  // cosa significa true?

// ✅ Due funzioni esplicite
renderUserWithAvatar(user)
renderUserWithoutAvatar(user)
```

### Nesting

Più di 3 livelli di indentazione è un segnale di allarme. Usa **early return** per appiattire:

```python
# ❌ Nesting profondo
def process_order(order):
    if order:
        if order.items:
            if order.is_paid:
                # logica principale a livello 4
                return process(order)

# ✅ Early return
def process_order(order):
    if not order:
        return None
    if not order.items:
        return None
    if not order.is_paid:
        return None
    return process(order)
```

### Magic numbers e stringhe

```typescript
// ❌ Magic number
if (user.role === 3) { ... }
setTimeout(callback, 86400000)

// ✅ Costanti con significato
const ROLE_ADMIN = 3
const ONE_DAY_MS = 24 * 60 * 60 * 1000
if (user.role === ROLE_ADMIN) { ... }
setTimeout(callback, ONE_DAY_MS)
```

### Dependency Injection

Invece di istanziare dipendenze all'interno di una funzione o classe, ricevile dall'esterno. Il codice dipende da astrazioni (interfacce), non da implementazioni concrete — e diventa testabile senza mock complessi.

```typescript
// ❌ Dipendenza hardcoded — impossibile testare senza colpire il DB reale
class UserService {
  private db = new PostgresDatabase()   // concrezione istanziata internamente

  async getUser(id: string) {
    return this.db.query(`SELECT * FROM users WHERE id = $1`, [id])
  }
}

// ✅ Dipendenza iniettata — in test passi un fake, in prod il DB reale
interface Database {
  query(sql: string, params: unknown[]): Promise<unknown>
}

class UserService {
  constructor(private db: Database) {}  // riceve l'astrazione dall'esterno

  async getUser(id: string) {
    return this.db.query(`SELECT * FROM users WHERE id = $1`, [id])
  }
}

// Produzione
const service = new UserService(new PostgresDatabase())

// Test
const service = new UserService(new InMemoryDatabase())
```

---

## 7. Naming Conventions

### Principio universale

> Il nome deve rivelare l'intenzione. Se devi leggere l'implementazione per capire cosa fa, il nome è sbagliato.

### Linee guida generali (adatta alla lingua/framework)

| Tipo | Stile | Esempio |
|---|---|---|
| Variabili/funzioni | camelCase | `getUserById`, `totalPrice` |
| Classi/Tipi | PascalCase | `UserRepository`, `OrderItem` |
| Costanti | SCREAMING_SNAKE | `MAX_RETRIES`, `API_BASE_URL` |
| File/moduli | kebab-case | `user-service.ts`, `auth-utils.js` |
| Branch | kebab-case | `feature/user-authentication` |
| Database (tabelle/colonne) | snake_case | `user_profiles`, `created_at` |

### Variabili booleane

Usa prefissi che comunicano il valore:

```
is*, has*, can*, should*, was*

isAuthenticated, hasPermission, canEdit, shouldRetry, wasDeleted
```

### Evita abbreviazioni (tranne le universali)

```
❌ usr, btn, err, val, tmp, idx, n, d
✅ user, button, error, value, temp, index, count, date

# Eccezioni accettate: i (loop index), e (error in catch), ctx (context)
```

---

## 8. Gestione degli Errori

### Regole

- **Non silenziare mai gli errori**. Un catch vuoto è quasi sempre sbagliato.
- **Fail fast**: meglio crashare in modo chiaro che procedere con stato corrotto.
- Gli errori devono contenere contesto sufficiente per il debug.
- Distingui tra errori **operazionali** (previsti, gestibili) e **programmer errors** (bug, da correggere).

```typescript
// ❌ Errore silenzioso
try {
  await saveUser(user)
} catch (e) {
  // ¯\_(ツ)_/¯
}

// ❌ Errore senza contesto
throw new Error("Errore")

// ✅ Errore contestualizzato
try {
  await saveUser(user)
} catch (error) {
  logger.error("Impossibile salvare utente", {
    userId: user.id,
    error: error.message,
    stack: error.stack
  })
  throw new DatabaseError(`Salvataggio utente fallito per id=${user.id}`, { cause: error })
}
```

### Logging

- **ERROR**: qualcosa si è rotto, richiede attenzione immediata
- **WARN**: situazione anomala ma recuperabile
- **INFO**: eventi significativi del flusso normale
- **DEBUG**: dettagli per il troubleshooting (disabilitato in produzione)

Non loggare mai: password, token, dati personali (PII), carte di credito.

---

## 9. Testing

### Piramide dei test

```
        /\
       /  \
      / E2E \        ← pochi, lenti, costosi
     /--------\
    /Integration\    ← medi
   /--------------\
  /   Unit Tests   \ ← molti, veloci, economici
 /------------------\
```

### Regole

- Scrivi i test **mentre** sviluppi, non dopo.
- Ogni bug fixato deve avere un test di regressione che lo copre.
- Un test deve avere un **solo motivo per fallire**.
- I test devono essere **deterministici**: stesso input → stesso output, sempre.
- Nomina i test in modo che la failure sia auto-esplicativa.

```javascript
// ❌ Nome oscuro
test('test1', () => { ... })
test('funziona', () => { ... })

// ✅ Nome che documenta il comportamento atteso
test('calculateDiscount: applica 0% se il coupon è scaduto', () => { ... })
test('login: ritorna 401 con credenziali errate', () => { ... })
```

### Pattern AAA (Arrange, Act, Assert)

```python
def test_calcola_prezzo_scontato_con_coupon_valido():
    # Arrange
    prezzo_base = 100.0
    percentuale_sconto = 20

    # Act
    risultato = calcola_prezzo_scontato(prezzo_base, percentuale_sconto)

    # Assert
    assert risultato == 80.0
```

### Anti-pattern da evitare

- Test che dipendono dall'ordine di esecuzione
- Test che toccano risorse esterne reali (DB, API) senza mock nelle unit
- Asserting troppo in un singolo test (testa una cosa alla volta)
- Test senza assert (non testano nulla)

---

## 10. Documentazione

### Cosa documentare

| Cosa | Dove | Quando |
|---|---|---|
| Panoramica progetto | README.md | Sempre |
| Setup & installazione | README.md | Sempre |
| API publiche | Commenti + /docs | Se esponi interfacce |
| Decisioni architetturali | ADR (Architecture Decision Records) | Scelte non ovvie |
| Perché (non cosa) | Commenti inline | Logica complessa |
| Changelog | CHANGELOG.md | Ad ogni release |

### Documentazione progetto (oltre al README)

Per progetti non banali, il README non basta: serve una **mappa vivente** del software. Oltre al README, mantieni questi quattro file nella root (o in `docs/`) e aggiornali a ogni sessione significativa:

| File | Contenuto | Aggiorna quando… |
|---|---|---|
| **ARCHITECTURE.md** | Architettura di sistema: stack, domini, decisioni, modello dati, ambienti, integrazioni | Cambi stack, confini tra moduli, auth, storage, pattern API |
| **CODEMAP.md** | Flusso del software end-to-end: route, job worker, chiamate tra servizi, grafo dipendenze | Aggiungi route, job, package, flussi utente o integrazioni |
| **PROGRESS.md** | Cosa è stato fatto fino a quel momento: cronologia sessioni, stato per area | Completi feature, fix, refactor o milestone |
| **BACKLOG.md** | Cosa manca da fare: priorità (P0/P1/P2), item aperti, note di blocco | Pianifichi lavoro nuovo, chiudi item, ricalibri priorità |

**Regole:**

- Il README punta a questi file (tabella «Documentazione» in fondo).
- **Non duplicare** lo stesso contenuto in quattro posti: README = ingresso; gli altri = profondità.
- `PROGRESS` e `BACKLOG` sono complementari: fatto vs da fare. Sposta gli item completati da backlog a progress (o segna completato nel backlog con riferimento a PROGRESS).
- `ARCHITECTURE` = *perché e come è costruito*; `CODEMAP` = *come scorre l'esecuzione* (chi chiama chi, in che ordine).

### CHANGELOG.md — cos'è

Il **changelog** è il diario delle **release** visibile agli utenti e al team: cosa è cambiato tra una versione e l'altra (nuove feature, fix, breaking changes). Formato consigliato: [Keep a Changelog](https://keepachangelog.com).

```markdown
## [1.2.0] - 2026-06-18
### Added
- Guida interattiva su /guida

### Fixed
- Audit dipendenza multer in CI
```

Non confonderlo con `PROGRESS.md`: il changelog è per **versioni rilasciate**; progress è per **cronologia di sviluppo** (anche work in progress non ancora in release).

### Commenti: il perché, non il cosa

```python
# ❌ Commento inutile — ridice il codice
# Incrementa il contatore di 1
counter += 1

# ✅ Commento utile — spiega il perché
# Le API di questo fornitore hanno un rate limit di 100 req/min.
# Attendiamo 700ms tra le chiamate per stare sotto la soglia con margine.
time.sleep(0.7)
```

### Architecture Decision Records (ADR)

Per ogni decisione architetturale significativa, crea un file `docs/adr/NNNN-titolo.md`:

```markdown
# ADR 0001: Uso di PostgreSQL invece di MongoDB

## Stato
Accettato

## Contesto
Il progetto richiede query relazionali complesse tra entità. I dati hanno struttura definita.

## Decisione
Usiamo PostgreSQL.

## Conseguenze
+ Query JOIN native, ACID, schema enforcement
- Meno flessibile per dati non strutturati futuri
```

---

## 11. Sicurezza

### Regole non negoziabili

- **Mai committare segreti** nel repository (chiavi API, password, token, certificati).
  - Usa `.env` + `.env.example` + `.gitignore`
  - Se lo fai per errore: ruota immediatamente le credenziali, poi rimuovi dalla history
- **Valida sempre l'input** sul server, non solo sul client.
- **Non fidarti mai dell'input** dell'utente — sanifica, valida, esci presto se non valido.
- **Usa HTTPS** sempre, mai HTTP in produzione.
- **Aggiorna le dipendenze** regolarmente — la maggior parte delle CVE sono in librerie di terze parti.

### Principle of Least Privilege

Ogni componente, servizio, utente o processo dovrebbe avere **solo i permessi strettamente necessari** per svolgere il proprio compito — niente di più.

```
Applicazioni pratiche:
- Database user dell'app: SELECT/INSERT/UPDATE, non DROP/ALTER
- API key di un servizio esterno: solo gli scope necessari, non "full access"
- Service account in cloud: policy IAM minima, non AdministratorAccess
- Token JWT: durata breve, audience limitata, scope espliciti
```

> Se un componente viene compromesso, il danno è limitato a ciò che quel componente poteva fare.

### Defense in Depth

Non affidarti a un singolo layer di sicurezza. Valida, controlla e proteggi a ogni livello — anche se il layer precedente dovrebbe già aver bloccato il problema.

```
Livelli di difesa (dall'esterno all'interno):
1. Rete       → firewall, rate limiting, WAF
2. Trasporto  → HTTPS, TLS, certificati
3. API        → autenticazione, autorizzazione, input validation
4. Applicazione → sanitizzazione, business rule enforcement
5. Database   → permessi minimali, query parametrizzate, no raw SQL
6. Audit      → logging di accessi e operazioni critiche
```

Ogni layer fallisce in modo indipendente. Se l'input validation dell'API viene bypassata, la query parametrizzata sul DB previene comunque l'SQL injection.

### Audit delle dipendenze

```bash
# npm
npm audit

# Python
pip-audit  # pip install pip-audit

# GitHub Dependabot: attivalo nelle impostazioni del repo
```

### GitHub Security

Attiva in Settings → Security:
- **Dependabot alerts** — notifiche su vulnerabilità note
- **Dependabot security updates** — PR automatiche per fix
- **Secret scanning** — blocca push con segreti rilevati
- **Code scanning** (CodeQL) — analisi statica del codice

---

## 12. Performance

### Gerarchia dell'ottimizzazione

> **Misura prima di ottimizzare.** L'intuizione sulle bottleneck è quasi sempre sbagliata.

1. **Profila** — identifica dove si spende realmente il tempo
2. **Algoritmi e strutture dati** — O(n²) → O(n log n) batte qualsiasi micro-ottimizzazione
3. **I/O** — riduci chiamate a DB, rete, disco (spesso il vero collo di bottiglia)
4. **Caching** — aggiungi solo dopo aver misurato, e progetta l'invalidazione
5. **Parallelismo** — solo se il problema è effettivamente parallelizzabile

### Segnali di allarme

- **N+1 queries**: query dentro un loop che genera N query per N elementi
- **Blocking operations** in contesti asincroni
- **Caricamento di tutto** quando serve solo una parte (usa paginazione, lazy loading)
- **Re-render inutili** (frontend) o elaborazioni ridondanti

---

## 13. Gestione delle Dipendenze

### Regole

- **Minimal dependencies**: aggiungi una dipendenza solo se il valore supera il costo (sicurezza, manutenzione, bundle size).
- Prima di installare una libreria, chiediti: *posso implementarlo in 20 righe? È veramente necessario?*
- Usa **versioni pinned** (lockfile) per build riproducibili: `package-lock.json`, `pnpm-lock.yaml`, `Pipfile.lock`, `go.sum`.
- Committa sempre i lockfile.
- **Non usare `latest`** come versione: specifica sempre la versione, o almeno il range compatibile.

### Criteri per valutare una nuova dipendenza

| Criterio | Domanda |
|---|---|
| Manutenzione | È mantenuta attivamente? Ultimo commit? |
| Popolarità | Ha abbastanza adozione da garantire longevità? |
| Sicurezza | Ha CVE note? Come risponde il maintainer? |
| Dimensione | Quale impatto ha sul bundle/runtime? |
| Licenza | È compatibile con il tuo progetto? |

---

## 14. Environment & Configurazione

### Regole

- Non hardcodare mai configurazione nel codice — tutto in variabili d'ambiente.
- Mantieni sempre un `.env.example` aggiornato e committato.
- Usa nomi di variabili **descrittivi e con prefisso** per namespace:

```bash
# ✅ Ben strutturato
DB_HOST=localhost
DB_PORT=5432
DB_NAME=myapp

AUTH_JWT_SECRET=...
AUTH_TOKEN_EXPIRY_HOURS=24

SMTP_HOST=smtp.example.com
SMTP_PORT=587
```

### I tre ambienti fondamentali

| Ambiente | Scopo | Note |
|---|---|---|
| `development` | Sviluppo locale | Debug attivo, dati fake |
| `staging` | Test pre-produzione | Mirror di produzione, dati anonimi |
| `production` | Utenti reali | Log minimali, nessun debug, secrets reali |

**Non riusare mai le credenziali di produzione in sviluppo.**

---

## 15. Pattern Architetturali

Questa sezione raccoglie pattern strutturali per la progettazione di sistemi affidabili. Alcuni sono rilevanti fin dal primo giorno; altri entrano in gioco quando il sistema scala o diventa distribuito.

---

### Idempotency by Design

Ogni operazione che **modifica stato** (POST, PUT, webhook handler, job di coda) dovrebbe produrre lo stesso risultato se eseguita più volte con gli stessi parametri.

**Perché**: le reti falliscono, i client fanno retry, i job vengono rieseguiti. Se le tue operazioni non sono idempotenti, ogni retry è un potenziale doppio addebito, doppio invio email, doppio inserimento record.

```typescript
// ❌ Non idempotente — ogni chiamata crea un nuovo record
async function createOrder(data: OrderData) {
  return db.insert('orders', data)
}

// ✅ Idempotente — usa un idempotency key fornito dal client
async function createOrder(data: OrderData, idempotencyKey: string) {
  const existing = await db.findOne('orders', { idempotency_key: idempotencyKey })
  if (existing) return existing   // restituisce il risultato precedente

  return db.insert('orders', { ...data, idempotency_key: idempotencyKey })
}
```

**Regola pratica**: se un'operazione ha effetti collaterali (email, pagamento, inserimento DB), progettala come idempotente dal primo giorno. Il costo è minimo; il beneficio in produzione è enorme.

---

### Circuit Breaker

Quando un servizio esterno sta fallendo, **smetti di chiamarlo** invece di continuare ad aspettare timeout. Aspetta un periodo di recupero, poi riprova gradualmente.

Senza Circuit Breaker, un servizio lento a rispondere può bloccare tutti i thread disponibili e propagare il failure all'intero sistema (cascade failure).

```
Stati del Circuit Breaker:

  CLOSED ──(soglia errori superata)──► OPEN
    ▲                                    │
    │                                    │ (timeout scaduto)
    │                                    ▼
    └────(chiamata ok)────────── HALF-OPEN
                                  │
                                  └─(chiamata fallisce)──► OPEN
```

```typescript
class CircuitBreaker {
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED'
  private failureCount = 0
  private lastFailureTime?: number

  constructor(
    private readonly threshold: number = 5,      // errori prima di aprire
    private readonly timeout: number = 60_000,   // ms prima di ritentare
  ) {}

  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime! > this.timeout) {
        this.state = 'HALF_OPEN'
      } else {
        throw new Error('Circuit breaker OPEN: servizio non disponibile')
      }
    }

    try {
      const result = await fn()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }

  private onSuccess() {
    this.failureCount = 0
    this.state = 'CLOSED'
  }

  private onFailure() {
    this.failureCount++
    this.lastFailureTime = Date.now()
    if (this.failureCount >= this.threshold) this.state = 'OPEN'
  }
}
```

> In produzione preferisci librerie battle-tested: `opossum` (Node.js), `resilience4j` (Java), `Polly` (.NET).

---

### Strangler Fig Pattern

Sostituisci un sistema legacy **un pezzo alla volta**, senza riscrivere tutto da zero. Il nuovo sistema cresce attorno al vecchio finché quest'ultimo può essere rimosso — come un fico che avvolge progressivamente un albero ospite.

```
Fase 1: Proxy davanti a entrambi i sistemi
  Client → Proxy → Legacy (tutto il traffico)
                 → New System (nessun traffico)

Fase 2: Migrazione progressiva per funzionalità
  Client → Proxy → Legacy (funzionalità A, B)
                 → New System (funzionalità C ← migrata)

Fase 3: Migrazione completata
  Client → Proxy → New System (tutto il traffico)
  (Legacy rimosso)
```

**Quando usarlo**: hai un sistema esistente che funziona ma non vuoi (o non puoi) riscrivere tutto in una volta. Il proxy può essere un API gateway, un feature flag, o semplice routing a livello applicativo.

**Anti-pattern opposto**: il Big Bang Rewrite — riscrivere tutto da zero in parallelo. Quasi sempre finisce male: il nuovo sistema non raggiunge mai la parità funzionale con il vecchio e i costi esplodono.

---

### Outbox Pattern

Quando devi **scrivere su DB e pubblicare un evento** (message queue, webhook, email) nella stessa operazione, non farlo in due step separati. Un crash tra i due crea inconsistenza.

```
❌ Due operazioni separate — finestra di inconsistenza:
  1. db.save(order)          ← ok
  2. [CRASH]
  3. queue.publish(event)    ← mai eseguito → ordine salvato ma evento perso

✅ Outbox Pattern — atomico per design:
  1. Transaction {
       db.save(order)
       db.save(outbox_event)   ← scritto nella stessa transazione
     }
  2. Worker separato legge outbox → pubblica evento → marca come processato
```

```sql
-- Tabella outbox
CREATE TABLE outbox_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type  VARCHAR(100) NOT NULL,
  payload     JSONB NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ          -- NULL = da processare
);
```

```typescript
// Nel servizio — tutto in una transazione
async function createOrder(data: OrderData) {
  await db.transaction(async (tx) => {
    const order = await tx.insert('orders', data)
    await tx.insert('outbox_events', {
      event_type: 'ORDER_CREATED',
      payload: { orderId: order.id, ...data }
    })
  })
}

// Worker separato (polling o CDC)
async function processOutbox() {
  const events = await db.query(
    `SELECT * FROM outbox_events WHERE processed_at IS NULL ORDER BY created_at LIMIT 10`
  )
  for (const event of events) {
    await messageQueue.publish(event.event_type, event.payload)
    await db.query(`UPDATE outbox_events SET processed_at = NOW() WHERE id = $1`, [event.id])
  }
}
```

> **Nota**: richiede che il worker sia idempotente (vedi sezione precedente) — un evento potrebbe essere processato più di una volta in caso di crash del worker dopo la pubblicazione ma prima dell'aggiornamento del DB.

---

### Container / Presenter Separation (Frontend)

Separa il componente che sa **come recuperare i dati** da quello che sa **come mostrarli**. Applicabile in React, Vue, e qualsiasi framework component-based.

```typescript
// ❌ Componente che fa tutto — impossibile testare la UI senza rete
function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState(null)
  useEffect(() => {
    fetch(`/api/users/${userId}`).then(r => r.json()).then(setUser)
  }, [userId])

  if (!user) return <Spinner />
  return <div>{user.name} — {user.email}</div>
}

// ✅ Separazione netta
// Presenter: pura UI, testabile con qualsiasi dato
function UserCard({ name, email }: { name: string; email: string }) {
  return <div>{name} — {email}</div>
}

// Container: gestisce fetch e stato, passa dati al presenter
function UserProfileContainer({ userId }: { userId: string }) {
  const [user, setUser] = useState(null)
  useEffect(() => {
    fetch(`/api/users/${userId}`).then(r => r.json()).then(setUser)
  }, [userId])

  if (!user) return <Spinner />
  return <UserCard name={user.name} email={user.email} />
}
```

**Benefici**: il presenter è testabile con dati statici, riusabile in storybook, indipendente dalla sorgente dati. Il container può essere sostituito (fetch → GraphQL → mock) senza toccare la UI.

---

### Optimistic UI

Aggiorna l'interfaccia **prima** della conferma del server, assumendo che l'operazione andrà a buon fine. In caso di errore, fai rollback allo stato precedente.

```typescript
// ❌ Pessimistic: aspetta la risposta prima di aggiornare la UI
async function toggleLike(postId: string) {
  setLoading(true)
  await api.toggleLike(postId)     // l'utente aspetta
  setIsLiked(prev => !prev)
  setLoading(false)
}

// ✅ Optimistic: aggiorna subito, rollback se fallisce
async function toggleLike(postId: string) {
  const previousState = isLiked

  setIsLiked(prev => !prev)        // aggiornamento immediato
  setLikeCount(prev => isLiked ? prev - 1 : prev + 1)

  try {
    await api.toggleLike(postId)
  } catch {
    setIsLiked(previousState)      // rollback in caso di errore
    setLikeCount(prev => isLiked ? prev + 1 : prev - 1)
    showError("Operazione fallita, riprova")
  }
}
```

**Quando usarlo**: operazioni con alta probabilità di successo e bassa latenza percepita (like, toggle, riordinamento drag&drop). **Evitalo** per operazioni ad alto rischio (pagamenti, cancellazioni irreversibili) dove mostrare prima una conferma è più sicuro.

---

### Health Check Pattern

Esponi endpoint separati per **liveness** e **readiness** — servono a scopi diversi.

```
GET /health/live   → "Il processo è vivo?"
                     Risponde finché l'applicazione gira.
                     Se fallisce: il container viene riavviato.

GET /health/ready  → "L'applicazione è pronta ad accettare traffico?"
                     Controlla DB, cache, dipendenze critiche.
                     Se fallisce: il load balancer smette di inviare richieste.
```

```typescript
// Liveness: risponde sempre finché il processo è su
app.get('/health/live', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Readiness: verifica le dipendenze critiche
app.get('/health/ready', async (req, res) => {
  try {
    await db.query('SELECT 1')          // DB raggiungibile?
    await cache.ping()                  // Redis raggiungibile?
    res.json({ status: 'ok' })
  } catch (error) {
    res.status(503).json({
      status: 'unavailable',
      reason: error.message
    })
  }
})
```

> Utile anche senza Kubernetes: un semplice `/health` con check delle dipendenze ti permette di sapere subito se l'app in produzione è degradata prima che lo segnalino gli utenti.

---

## 16. Osservabilità

L'osservabilità è la capacità di capire cosa sta succedendo dentro il sistema a partire dagli output che produce. I tre pilastri sono: **log**, **metriche**, **trace**.

### Structured Logging

I log devono essere **machine-readable** (JSON) oltre che human-readable. Includono sempre campi standard che permettono di filtrare e aggregare.

```typescript
// ❌ Log non strutturato — impossibile filtrare per userId o traceId
console.log("Ordine creato per utente 42, totale 99.99")

// ✅ Log strutturato — filtrabile, aggregabile, correlabile
logger.info("order.created", {
  userId: "42",
  orderId: "ord_xyz",
  total: 99.99,
  traceId: ctx.traceId,     // vedi Correlation ID sotto
  timestamp: new Date().toISOString()
})
```

### Correlation ID (Trace ID)

Ogni request in ingresso deve ricevere un **ID univoco** (`X-Request-ID` o `trace_id`) che viene:
- propagato a tutti i log generati durante quella request
- passato agli eventuali servizi downstream nelle header HTTP
- restituito al client nelle response header (per debugging)

Senza correlation ID, ricostruire il flusso di una singola request tra log di più servizi è quasi impossibile.

```typescript
// Middleware Express — genera o propaga il trace ID
import { randomUUID } from 'crypto'

app.use((req, res, next) => {
  const traceId = req.headers['x-request-id'] as string ?? randomUUID()
  req.traceId = traceId
  res.setHeader('X-Request-ID', traceId)

  // Inietta il traceId nel logger per questa request
  req.logger = logger.child({ traceId })
  next()
})

// Uso nei handler
app.post('/orders', async (req, res) => {
  req.logger.info('order.processing', { userId: req.user.id })

  // Propaga alle chiamate downstream
  await paymentService.charge(data, {
    headers: { 'X-Request-ID': req.traceId }
  })

  req.logger.info('order.created', { orderId: result.id })
  res.json(result)
})
```

```
Esempio di log correlati — stesso traceId, ricostruisce l'intera request:

  {"level":"info", "event":"order.processing", "traceId":"abc-123", "userId":"42"}
  {"level":"info", "event":"payment.charged",  "traceId":"abc-123", "amount":99.99}
  {"level":"info", "event":"order.created",    "traceId":"abc-123", "orderId":"ord_xyz"}
```

### I tre pilastri dell'osservabilità

| Pilastro | Cosa misura | Strumenti comuni | Quando aggiungere |
|---|---|---|---|
| **Log** | Eventi discreti, errori, audit trail | Winston, Pino, structlog | Subito, dal giorno 1 |
| **Metriche** | Aggregati nel tempo (latenza p99, error rate, throughput) | Prometheus, Datadog, CloudWatch | Quando vai in produzione |
| **Trace** | Flusso di una singola request attraverso più servizi | OpenTelemetry, Jaeger, Zipkin | Quando hai più di un servizio |

> **Regola pratica**: inizia con log strutturati + correlation ID dal giorno 1. Aggiungi metriche quando vai live. Aggiungi trace distribuito quando hai effettivamente più servizi da correlare.

---

## 17. Checklist Pre-Push

Esegui mentalmente (o come hook pre-push) prima di ogni push:

```
CODICE
[ ] Il codice compila/parte senza errori
[ ] Ho rimosso tutti i debug print/console.log/breakpoint
[ ] Non ci sono TODO urgenti non tracciati in un issue
[ ] Le funzioni rispettano il principio di singola responsabilità
[ ] Le funzioni che leggono stato non modificano stato (CQS)
[ ] L'input viene validato e normalizzato nei punti di ingresso

SICUREZZA
[ ] Non ho committato file .env o segreti
[ ] Nessuna credenziale hardcodata nel codice
[ ] I nuovi componenti/servizi hanno solo i permessi necessari (least privilege)
[ ] git status / git diff controllato prima del commit

TEST
[ ] I test esistenti passano
[ ] Ho aggiunto test per la nuova logica
[ ] I casi limite sono coperti
[ ] Le operazioni con side effect sono idempotenti (o ho verificato che non serve)

GIT
[ ] I commit seguono la Conventional Commits convention
[ ] Il branch ha un nome descrittivo
[ ] Ho fatto rebase/merge da main recentemente (no conflitti a sorpresa)

DOCUMENTAZIONE
[ ] Il README è aggiornato se ho cambiato il setup
[ ] Le funzioni pubbliche hanno documentazione sufficiente
[ ] Se ho preso una decisione architetturale importante, ho scritto un ADR
[ ] PROGRESS.md aggiornato se ho completato una feature o milestone
```

---

## Riferimenti

- [Conventional Commits](https://www.conventionalcommits.org)
- [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow)
- [Keep a Changelog](https://keepachangelog.com)
- [The Twelve-Factor App](https://12factor.net)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Google Engineering Practices](https://google.github.io/eng-practices/)
- [OpenTelemetry](https://opentelemetry.io)
- [Martin Fowler — Circuit Breaker](https://martinfowler.com/bliki/CircuitBreaker.html)
- [Martin Fowler — Strangler Fig Application](https://martinfowler.com/bliki/StranglerFigApplication.html)
- [Transactional Outbox Pattern](https://microservices.io/patterns/data/transactional-outbox.html)

---
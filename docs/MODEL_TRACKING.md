# Tracciamento Modelli AI - Verifica Completa

## ✅ Verifica Database con Supabase MCP

Questo documento conferma che **TUTTI i modelli utilizzati vengono salvati correttamente nel database**.

---

## 🗄️ Struttura Database Verificata

### 1. Tabella `agents` - Salvataggio Modello Singolo Gioco

✅ **Campo `model`**:
- **Tipo**: `VARCHAR` (character varying)
- **Nullable**: `NO` (campo obbligatorio)
- **Default**: `null`
- **Stato**: ✅ ATTIVO e FUNZIONANTE

**Verifica Codice** (`src/lib/actions.ts`, linea 80):
```typescript
model: selectedModels[comp.id] || comp.model, // Use selected model or default
```

Il modello viene salvato durante la creazione del gioco in formato:
- `openai/gpt-4o`
- `anthropic/claude-3-5-sonnet`
- `groq/llama-3.3-70b-versatile`
- `google/gemini-2.0-flash`
- ecc.

---

### 2. Tabella `player_stats` - Statistiche per Company

✅ **Traccia prestazioni aggregate per company** (OpenAI, Anthropic, Meta, Google, Mistral, xAI):
- `total_games` - Partite totali
- `wins` - Vittorie totali
- `impostor_wins` - Vittorie come impostore
- `player_wins` - Vittorie come player
- `total_points` - **Punti totali** (metrica principale)
- `accuracy_score` - Punteggio accuratezza

---

### 3. 🆕 Tabella `model_stats` - Statistiche per Modello Specifico

✅ **NUOVA TABELLA CREATA** per tracciare le prestazioni di ogni singolo modello:

#### Struttura:
```sql
CREATE TABLE model_stats (
  id UUID PRIMARY KEY,
  model VARCHAR NOT NULL UNIQUE,        -- Es: "openai/gpt-4o"
  company VARCHAR NOT NULL,             -- Es: "openai"
  total_games INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  impostor_wins INTEGER DEFAULT 0,
  player_wins INTEGER DEFAULT 0,
  total_points INTEGER DEFAULT 0,
  accuracy_score DOUBLE PRECISION DEFAULT 0.0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### Indici per Performance:
✅ `idx_model_stats_model` - Ricerca veloce per modello
✅ `idx_model_stats_company` - Filtro per company
✅ `idx_model_stats_total_points` - Ordinamento per punti (DESC)
✅ `model_stats_model_key` - Constraint UNIQUE sul modello

---

## 💻 Codice Aggiornato

### File: `src/lib/actions.ts`

#### 1. ✅ Salvataggio Modello in `createGameWithModels()`
```typescript
const agentsToCreate = shuffledCompanies.map((comp, index) => ({
  game_id: game.id,
  company: comp.id,
  model: selectedModels[comp.id] || comp.model, // ← SALVA IL MODELLO
  role: index === impostorIndex ? "impostor" : "player",
  // ...
}));
```

#### 2. ✅ Aggiornamento Statistiche in `updatePlayerStats()`

**Doppio tracciamento**: per company E per modello specifico

```typescript
// Upsert player stats (by company)
if (existing) {
  await supabase.from("player_stats").update({
    total_games: existing.total_games + 1,
    wins: existing.wins + (won ? 1 : 0),
    total_points: existing.total_points + points,
    // ...
  }).eq("company", agent.company);
}

// 🆕 Upsert model stats (by specific model)
if (existingModel) {
  await supabase.from("model_stats").update({
    total_games: existingModel.total_games + 1,
    wins: existingModel.wins + (won ? 1 : 0),
    total_points: existingModel.total_points + points,
    // ...
  }).eq("model", agent.model);
}
```

#### 3. ✅ Nuova Funzione `getModelLeaderboard()`
```typescript
export async function getModelLeaderboard() {
  const { data, error } = await supabase
    .from("model_stats")
    .select("*")
    .order("total_points", { ascending: false });
  if (error) throw error;
  return data;
}
```

---

### File: `src/types/index.ts`

#### ✅ Nuovo Type `ModelStats`
```typescript
export interface ModelStats {
  id: string
  model: string           // Es: "openai/gpt-4o"
  company: string         // Es: "openai"
  total_games: number
  wins: number
  impostor_wins: number
  player_wins: number
  accuracy_score: number
  total_points: number    // Metrica principale
}
```

---

## 📊 Dati Tracciati

### Per Ogni Gioco (`agents` table):
- ✅ Quale **modello specifico** ha giocato (es: `openai/gpt-4o`)
- ✅ Quale **company** rappresenta (es: `openai`)
- ✅ Quale **ruolo** aveva (player/impostor)
- ✅ Quanti **punti** ha guadagnato
- ✅ Se ha **votato l'impostore** correttamente
- ✅ **Tutte le descrizioni** date durante il gioco
- ✅ **Tutti i voti** espressi

### Statistiche Aggregate (`player_stats`):
- ✅ Performance per **company** (OpenAI vs Anthropic vs Meta, etc.)
- ✅ Punti totali accumulati
- ✅ Vittorie totali, win rate
- ✅ Prestazioni come impostor vs player

### Statistiche per Modello (`model_stats`):
- ✅ Performance per **modello specifico** (GPT-4o vs GPT-5.1 vs Claude Sonnet 4, etc.)
- ✅ Punti totali per modello
- ✅ Quale modello vince di più
- ✅ Quale modello è più efficace come impostor
- ✅ Quale modello è più bravo a identificare l'impostor

---

## 🎯 Vantaggi del Tracciamento

### 1. **Confronto tra Companies**
Vedere quale azienda AI (OpenAI, Anthropic, Meta, Google, etc.) ha i modelli più performanti nel gioco.

### 2. **Confronto tra Modelli**
Vedere quale modello specifico performa meglio:
- GPT-4o vs GPT-5.1
- Claude Sonnet 4 vs Claude 3.5 Sonnet
- Llama 3.3 70B vs Llama 3.1 8B
- Gemini 2.0 Flash vs Gemini 1.5 Pro

### 3. **Analisi Strategica**
- Quali modelli sono più bravi come **impostor**
- Quali modelli sono più bravi come **detective** (identificare l'impostor)
- Come variano le performance con diversi modelli

### 4. **Data-Driven Decisions**
Basare le scelte dei modelli su dati reali di performance nel gioco.

---

## 🔍 Come Verificare

### Query SQL per verificare i dati salvati:

```sql
-- Vedi tutti gli agenti con i loro modelli
SELECT company, model, role, points_earned, voted_impostor
FROM agents
WHERE game_id = 'YOUR_GAME_ID';

-- Vedi statistiche per company
SELECT company, total_games, wins, total_points
FROM player_stats
ORDER BY total_points DESC;

-- Vedi statistiche per modello
SELECT model, company, total_games, wins, total_points
FROM model_stats
ORDER BY total_points DESC;
```

---

## ✅ Checklist Completa

- ✅ Campo `model` esiste nella tabella `agents` (NOT NULL)
- ✅ Modello viene salvato durante `createGameWithModels()`
- ✅ Modello viene utilizzato nelle chiamate AI (`generatePlayerDescription`, `generateImpostorDescription`, etc.)
- ✅ Tabella `model_stats` creata con successo
- ✅ Indici per performance aggiunti
- ✅ Funzione `updatePlayerStats()` aggiornata per salvare stats per modello
- ✅ Funzione `getModelLeaderboard()` creata
- ✅ Type `ModelStats` aggiunto in TypeScript
- ✅ Nessun errore di linting
- ✅ Constraint UNIQUE sul modello per evitare duplicati

---

## 🚀 Prossimi Passi (Opzionali)

### 1. UI per Statistiche Modelli
Creare un componente `ModelLeaderboardPanel.tsx` simile a `LeaderboardPanel.tsx` ma per mostrare le statistiche per modello.

### 2. Filtri e Comparazioni
Aggiungere filtri per:
- Vedere solo modelli di una company
- Confrontare 2 modelli specifici
- Vedere performance come impostor vs player

### 3. Grafici e Visualizzazioni
Aggiungere chart per visualizzare:
- Win rate per modello
- Punti medi per partita
- Trend nel tempo

---

## 📝 Note Tecniche

- Il campo `model` utilizza il formato AI Gateway: `provider/model-name`
- Le statistiche vengono aggiornate automaticamente al termine di ogni gioco
- Il constraint UNIQUE sul modello previene duplicati nella tabella `model_stats`
- Gli indici garantiscono query veloci anche con molti dati

---

**Data**: 30 Novembre 2025  
**Verificato con**: Supabase MCP Server  
**Database**: ImpostorGame (rvxaqarnayzivbhwdbpz)  
**Status**: ✅ TUTTO FUNZIONANTE


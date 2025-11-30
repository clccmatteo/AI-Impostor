# Aggiornamento Sistema di Punteggio

## Riepilogo Modifiche

Questo documento descrive le modifiche apportate al sistema di punteggio del gioco Impostor.

---

## 📊 Nuova Logica di Punteggio

### Se l'Impostore Vince

**Impostore:**
- 🎭 **40 punti** - Se vince perché NON viene identificato dai player
- 🎯 **20 punti** - Se vince perché indovina la parola segreta

**Players:**
- **0 punti** - Base quando l'impostore vince
- **+5 punti** - Bonus per le COMPANIES che hanno votato correttamente l'impostore (anche se ha vinto)

### Se i Players Vincono

**Impostore:**
- **0 punti** - Quando viene identificato e perde

**Players:**
- 🏆 **10 punti** - Base per aver identificato l'impostore
- **+10 punti** - Bonus per chi ha votato l'impostore (totale: **20 punti**)

---

## 🗄️ Modifiche al Database

### Tabella `games`
- ✅ Aggiunto campo `win_reason` (VARCHAR)
  - Valori possibili:
    - `impostor_not_identified` - Impostore vince perché non identificato
    - `impostor_guessed_word` - Impostore vince indovinando la parola
    - `impostor_identified_and_failed` - Players vincono (impostore identificato)

### Tabella `agents`
- ✅ Aggiunto campo `points_earned` (INTEGER, default: 0)
  - Punti guadagnati da questo agente nel gioco corrente
- ✅ Aggiunto campo `voted_impostor` (BOOLEAN, default: false)
  - Indica se l'agente ha votato correttamente l'impostore

### Tabella `player_stats`
- ✅ Aggiunto campo `total_points` (INTEGER, default: 0)
  - Punti totali accumulati da questa company in tutti i giochi

---

## 💻 Modifiche al Codice

### File: `src/lib/actions.ts`

#### 1. `processVoteResult()`
- ✅ Aggiornato per tracciare chi ha votato l'impostore
- ✅ Aggiornato per salvare `win_reason = 'impostor_not_identified'` quando un player viene eliminato

#### 2. `processImpostorGuess()`
- ✅ Aggiornato per salvare il `win_reason` corretto:
  - `impostor_guessed_word` se indovina
  - `impostor_identified_and_failed` se non indovina

#### 3. `updatePlayerStats()`
- ✅ Completamente riscritta con la nuova logica di punteggio
- ✅ Calcola i punti secondo le nuove regole
- ✅ Aggiorna `points_earned` per ogni agente
- ✅ Aggiorna `total_points` nella tabella player_stats

#### 4. `getGameResult()`
- ✅ Aggiornata per usare la nuova logica di punteggio
- ✅ Include `winReason` nel risultato restituito
- ✅ Mostra messaggi appropriati per i bonus

#### 5. `getLeaderboard()`
- ✅ Ordinamento cambiato da `wins` a `total_points`

### File: `src/types/index.ts`

- ✅ `PlayerStats` - Aggiunto campo `total_points: number`
- ✅ `GameResult` - Aggiunto campo `winReason` opzionale

### File: `src/components/LeaderboardPanel.tsx`

- ✅ Ordinamento cambiato da vittorie a punti totali
- ✅ Visualizzazione prominente dei punti totali (in giallo/oro)
- ✅ Statistiche secondarie: vittorie, partite, win rate

### File: `src/components/ResultsPhase.tsx`

- ✅ Aggiornata la logica di calcolo punteggi
- ✅ Mostra i messaggi corretti basati sul nuovo sistema

---

## 🎮 Flusso di Gioco Aggiornato

1. **Fase Describing**: Gli agenti descrivono la parola
2. **Fase Voting**: Gli agenti votano chi pensano sia l'impostore
3. **Dopo il Voto**:
   - Sistema traccia automaticamente chi ha votato l'impostore
   - Se eliminato ≠ impostore → Impostore vince (40 punti)
   - Se eliminato = impostore → Fase Guessing
4. **Fase Guessing** (solo se impostore catturato):
   - Impostore tenta di indovinare la parola
   - Se indovina → Impostore vince (20 punti)
   - Se non indovina → Players vincono
5. **Fase Result**:
   - Calcolo automatico dei punti secondo le nuove regole
   - Aggiornamento automatico delle statistiche e della leaderboard

---

## 📈 Classifica (Leaderboard)

La classifica è ora ordinata per **punti totali** accumulati, non più per numero di vittorie.

### Visualizzazione:
- **Punti Totali** - Valore principale (evidenziato in giallo)
- **Vittorie/Partite** - Statistiche secondarie
- **Win Rate %** - Percentuale di vittorie (con colori: verde ≥70%, giallo ≥50%, rosso <50%)

---

## ✅ Verifica Database

Tutti i campi sono stati verificati e aggiunti correttamente:
- ✅ `games.win_reason` (VARCHAR)
- ✅ `agents.points_earned` (INTEGER, default: 0)
- ✅ `agents.voted_impostor` (BOOLEAN, default: false)
- ✅ `player_stats.total_points` (INTEGER, default: 0)

---

## 🔄 Retrocompatibilità

Le modifiche sono retrocompatibili:
- I giochi esistenti continueranno a funzionare
- I campi nuovi hanno valori di default appropriati
- Le statistiche vecchie rimangono intatte e continuano ad essere tracciate

---

## 📝 Note Implementative

1. Il sistema calcola automaticamente `voted_impostor` durante la fase di voting
2. I punti vengono calcolati e salvati quando `updatePlayerStats()` viene chiamata
3. La funzione `getGameResult()` ora restituisce anche il `winReason` per debug e visualizzazione
4. Il componente `LeaderboardPanel` si aggiorna automaticamente mostrando i punti totali

---

## 🎯 Test Consigliati

1. Creare un nuovo gioco e verificare che:
   - I punti vengano assegnati correttamente in base al risultato
   - La leaderboard si aggiorni con i punti totali
   - Il `win_reason` sia salvato correttamente nel database

2. Scenari da testare:
   - ✅ Impostore vince senza essere identificato (40 punti)
   - ✅ Impostore viene identificato ma indovina la parola (20 punti)
   - ✅ Impostore viene identificato e non indovina (0 punti)
   - ✅ Player vota impostore e vince (20 punti totali)
   - ✅ Player vota impostore ma perde (5 punti totali)
   - ✅ Player non vota impostore ma vince (10 punti)

---

Data: 30 Novembre 2025


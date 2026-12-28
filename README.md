# Impostor

A browser game. You sit at a 3D table with five AI models. Everyone gets the same secret word except the impostor, who only knows the category. Two rounds of one-word clues, then a vote. A caught impostor can still win by naming the word.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

`npm test` checks the rules, `npm run typecheck` and `npm run lint` check the code.

### Database

The game uses its own `impostor` schema in Supabase, which the public API does not expose. To set up a new project, apply the files in `supabase/migrations`, then register the server's token:

```bash
openssl rand -hex 32                       # GAME_SERVER_TOKEN
printf %s "<token>" | shasum -a 256        # its hash
```

```sql
insert into impostor.server_key (token_sha256) values ('<hash>');
```

The tables from the first version (`public.games`, `agents`, and so on) are no longer used.

## How it fits together

| Folder | What is in it |
| --- | --- |
| `src/game` | Rules, words and the list of models. No I/O, shared by server and browser. |
| `src/server` | Prompts, OpenRouter calls, Supabase storage. Holds the secrets. |
| `src/app/api/game` | The one endpoint the browser talks to. |
| `src/scene` | The 3D room (React Three Fiber). Every model and texture is built in code. |
| `src/ui` | Title screen, controls, scores, sound. |

The browser never receives the word (if you are the impostor) or the impostor's identity before the game reveals them. If WebGL is missing, the game is still playable as text.

Nobody may say the secret word in a clue. Players who know it are refused; an impostor who says it loses on the spot, because refusing the clue would confirm the word.

Each model writes a short private note on every call. It reads only its own notes on later turns and when voting; they are stored with the game and never sent to the browser.

## Languages

The game is in English and Italian. The first visit follows the browser's language, and the switch in the header changes it. A game keeps the language it started in.

- `src/game/words.ts` has one deck of words per language, written separately rather than translated.
- `src/server/prompts.ts` has what the models are told, `src/ui/copy.ts` the interface, `src/game/lang.ts` the refusals.
- `src/game/rules.ts` compares words by language, so Italian plurals and articles count.

## Changing who plays

Edit `src/game/roster.ts`. Each entry needs an OpenRouter model id with structured outputs, plus a head in `src/scene/heads.tsx` and a logo in `public/logos`. Prices and Artificial Analysis scores there were checked on 28 December 2026.

`GAMES_PER_IP_PER_HOUR` and `GAMES_PER_DAY` limit what strangers can spend. Set a limit on the OpenRouter key too.

Logos come from [lobe-icons](https://github.com/lobehub/lobe-icons) (MIT) and belong to their owners.

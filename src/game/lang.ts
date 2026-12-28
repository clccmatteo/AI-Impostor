export const LANGS = ["en", "it"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

/** Why the game refuses something, in the player's language. */
export const REFUSALS = {
  en: {
    oneWord: "Type one word.",
    onlyOne: "One word only.",
    tooLong: "Type one word, 24 letters at most.",
    said: (clue: string) => `${clue} has already been said.`,
    givesAway: "That gives the word away.",
    noGuess: "Type your guess.",
    pickSomeone: "Pick someone at the table.",
    gone: "This game no longer exists. Start a new one.",
    lost: "The table lost its connection. Try again.",
    hourly: "You’ve played a lot this hour. Try again in a while.",
    daily: "The table is full for today. Come back tomorrow.",
    bad: "Bad request.",
  },
  it: {
    oneWord: "Scrivi una parola.",
    onlyOne: "Una parola sola.",
    tooLong: "Scrivi una parola, massimo 24 lettere.",
    said: (clue: string) => `${clue} è già stato detto.`,
    givesAway: "Così sveli la parola.",
    noGuess: "Scrivi la tua risposta.",
    pickSomeone: "Scegli qualcuno al tavolo.",
    gone: "Questa partita non esiste più. Iniziane una nuova.",
    lost: "Il tavolo ha perso la connessione. Riprova.",
    hourly: "Hai giocato molto in quest’ora. Riprova tra un po’.",
    daily: "Per oggi il tavolo è pieno. Torna domani.",
    bad: "Richiesta non valida.",
  },
} as const;

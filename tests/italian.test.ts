import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanClue, clueProblem, guessMatches, mentions, newGame, viewFor } from "../src/game/rules.ts";
import { WORDS } from "../src/game/words.ts";

test("Italian guesses accept articles, accents and plurals", () => {
  for (const [g, w] of [["il gatto", "Gatto"], ["gatti", "Gatto"], ["l'anello", "Anello"], ["un’ape", "Ape"], ["caffe", "Caffè"], ["padrino", "Il padrino"], ["i laghi", "Lago"], ["occhiale", "Occhiali"], ["cornetti", "Cornetto"]])
    assert.ok(guessMatches(g, w, "it"), `${g} = ${w}`);
  for (const [g, w] of [["porta", "Porto"], ["cane", "Gatto"], ["il", "Il padrino"], ["", "Oro"], ["mare", "Mora"]])
    assert.ok(!guessMatches(g, w, "it"), `${g} != ${w}`);
});

test("Italian clues can't be the word in another form", () => {
  for (const [c, w] of [["gatti", "Gatto"], ["chitarrista", "Chitarra"], ["l'anello", "Anello"], ["spade", "Il trono di spade"], ["Cola", "Coca-Cola"]])
    assert.equal(clueProblem(c, [], w, "it"), "Così sveli la parola.", `${c} ~ ${w}`);
  for (const [c, w] of [["parte", "Arte"], ["lavoro", "Oro"], ["della", "Festa della Repubblica"], ["fusa", "Gatto"], ["reale", "Il re leone"]])
    assert.equal(clueProblem(c, [], w, "it"), null, `${c} vs ${w}`);
  assert.equal(clueProblem("gatti", [], null, "it"), null, "never confirms the word to the impostor");
  assert.equal(cleanClue("Città."), "Città");
  assert.ok(mentions("Con l'oro non c'entra nulla", "Oro", "it"));
  assert.ok(!mentions("Il loro lavoro è vago", "Oro", "it"));
});

test("both decks are clean, and an old saved game is English", () => {
  for (const deck of Object.values(WORDS)) for (const [category, words] of Object.entries(deck)) {
    assert.ok(words.length >= 28, category);
    assert.equal(new Set(words).size, words.length, `duplicate in ${category}`);
  }
  const s = newGame(["claude", "gpt", "muse", "qwen", "glm"], "Gatto", "Animali", "it");
  assert.equal(viewFor("x", s).lang, "it");
  assert.equal(viewFor("x", { ...s, lang: undefined }).lang, "en");
});

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { seeded } from "./random";

const INK = "#14263b";

function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return [el, el.getContext("2d")!] as const;
}

function finish(el: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const bodyFont = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "sans-serif";

function paper(g: CanvasRenderingContext2D, w: number, h: number, colour: string, seed: string) {
  const rnd = seeded(seed);
  g.fillStyle = colour;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(60,50,30,${rnd() * 0.035})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 26, 1);
  }
}

const ITALIAN = { passed: "passa", Impostor: "Impostore" };
/** The only words the cards add on their own. The page's language can't change during a game. */
export const word = (en: keyof typeof ITALIAN) => (document.documentElement.lang === "it" ? ITALIAN[en] : en);

/** A clue card. `null` is a player who passed. */
export function clueTexture(clue: string | null, alarm = false): CanvasTexture {
  const [w, h] = [768, 256];
  const [el, g] = canvas(w, h);
  paper(g, w, h, alarm ? "#b3322b" : "#fbf8ef", clue ?? "pass");
  g.fillStyle = alarm ? "#ffffff" : clue ? INK : "#6b7683";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const text = clue ?? word("passed");
  let size = 150;
  do g.font = `${clue ? 800 : 500} ${size}px ${bodyFont()}`;
  while (g.measureText(text).width > w - 70 && (size -= 4) > 30);
  g.fillText(text, w / 2, h / 2 + size * 0.05);
  return finish(el);
}

/** Name plate with the maker's real logo. The logo is drawn when it has loaded. */
export function plateTexture(name: string, logo: string): CanvasTexture {
  const [w, h] = [768, 176];
  const [el, g] = canvas(w, h);
  const texture = finish(el);
  const draw = (img?: HTMLImageElement) => {
    paper(g, w, h, "#f4efe1", name);
    g.fillStyle = INK;
    g.textBaseline = "middle";
    g.font = `700 104px ${bodyFont()}`;
    const text = g.measureText(name).width;
    const left = (w - text - 128) / 2;
    g.fillText(name, left + 128, h / 2 + 6);
    if (img) g.drawImage(img, left, h / 2 - 50, 100, 100);
    texture.needsUpdate = true;
  };
  draw();
  const img = new Image();
  img.onload = () => draw(img);
  img.src = logo;
  return texture;
}

/** Wood grain: long wavering streaks, optionally cut into floorboards. */
export function woodTexture(base: string, dark: string, seed: string, boards = 0): Texture {
  const s = 1024;
  const [el, g] = canvas(s, s);
  const rnd = seeded(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);
  const rows = boards || 1;
  const rowH = s / rows;
  for (let r = 0; r < rows; r++) {
    g.save();
    g.beginPath();
    g.rect(0, r * rowH, s, rowH);
    g.clip();
    g.globalAlpha = boards ? rnd() * 0.22 : 0;
    g.fillStyle = dark;
    g.fillRect(0, r * rowH, s, rowH);
    const lines = Math.round(rowH / 3.2);
    for (let i = 0; i < lines; i++) {
      const y0 = r * rowH + rnd() * rowH;
      const [amp, phase] = [2 + rnd() * 5, rnd() * 9];
      g.globalAlpha = 0.05 + rnd() * 0.16;
      g.strokeStyle = dark;
      g.lineWidth = 0.6 + rnd() * 1.8;
      g.beginPath();
      // Whole periods across the width keep the texture tileable.
      for (let x = 0; x <= s; x += 16) {
        const t = (x / s) * Math.PI * 2;
        g.lineTo(x, y0 + Math.sin(t + phase) * amp + Math.sin(t * 2 + phase * 2) * amp * 0.4);
      }
      g.stroke();
    }
    if (boards) {
      g.globalAlpha = 0.55;
      g.fillStyle = "#4b321c";
      g.fillRect(0, r * rowH, s, 2);
      g.fillRect(Math.floor(rnd() * s), r * rowH, 2, rowH);
    }
    g.restore();
  }
  const t = finish(el);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

import type { ArtName } from "@/components/brand/art";
import credits from "@/data/photo-credits.generated.json";
import { photo } from "@/data/photos";
import { asset, SITE_URL } from "./site";

/** What a card is about. Never a home city, an exact date, a price or a note: people post these in public. */
export type Subject =
  | { kind: "trip"; title: string; facts: string; photo: string; place: string; stamp: string; caption: string }
  | { kind: "badge"; title: string; line: string; art: ArtName; colour: string }
  | { kind: "totals"; title: string; line: string; numbers: [number, string][]; art: ArtName };
export type Shape = "story" | "post";

export const SIZE: Record<Shape, [w: number, h: number]> = { story: [1080, 1920], post: [1080, 1350] };
/** Instagram covers the top and bottom of a story with its own buttons, so nothing important goes there. */
const SAFE: Record<Shape, [top: number, bottom: number]> = { story: [230, 1610], post: [64, 1290] };

const TEAL = "#014046",
  IVORY = "#fef5d3",
  LIME = "#ccfb48",
  INK = "#172b2a",
  PAPER = "#fffdf3";

const load = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => fail(new Error(`Couldn't load ${src}`));
    i.src = src;
  });

type Ctx = CanvasRenderingContext2D;
type Face = (px: number) => string;

/** The site's own fonts, by the names the build gave them. */
async function faces(words: string): Promise<{ big: Face; plain: Face; hand: Face }> {
  const css = getComputedStyle(document.documentElement),
    of = (v: string) => css.getPropertyValue(v).trim() || "sans-serif",
    [bagel, dm, kalam] = [of("--font-bagel"), of("--font-dm"), of("--font-kalam")];
  const f = {
    big: (px: number) => `400 ${px}px ${bagel}`,
    plain: (px: number) => `700 ${px}px ${dm}`,
    hand: (px: number) => `400 ${px}px ${kalam}`,
  };
  await Promise.all([f.big(80), f.plain(40), f.hand(40)].map((x) => document.fonts.load(x, words)));
  return f;
}

/** Breaks words over lines, and shrinks the type until they fit in as many lines as there is room for. */
function fit(c: Ctx, text: string, face: Face, from: number, width: number, lines: number): [string[], number] {
  for (let px = from; ; px -= 4) {
    c.font = face(px);
    const out: string[] = [];
    let line = "";
    for (const w of text.split(" ")) {
      const next = line ? `${line} ${w}` : w;
      if (line && c.measureText(next).width > width) {
        out.push(line);
        line = w;
      } else line = next;
    }
    out.push(line);
    if ((out.length <= lines && out.every((l) => c.measureText(l).width <= width)) || px <= 28) return [out, px];
  }
}
function write(c: Ctx, text: string, y: number, o: { face: Face; from: number; colour: string; lines: number }) {
  const [out, px] = fit(c, text, o.face, o.from, 920, o.lines);
  c.fillStyle = o.colour;
  c.textAlign = "center";
  c.textBaseline = "top";
  out.forEach((l, i) => c.fillText(l, 540, y + i * px * 1.08));
  return y + out.length * px * 1.08;
}

/** Fills a box with a picture, cropped around the middle. */
function cover(
  c: Ctx,
  i: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const k = Math.max(w / i.width, h / i.height),
    [sw, sh] = [w / k, h / k];
  c.drawImage(i, (i.width - sw) / 2, (i.height - sh) / 2, sw, sh, x, y, w, h);
}

/** Words set around a circle, for the rubber stamp. */
function around(c: Ctx, text: string, r: number, low: boolean) {
  const gap = 4,
    wide = [...text].map((ch) => c.measureText(ch).width + gap),
    all = wide.reduce((a, b) => a + b, 0);
  let turn = low ? all / 2 / r : -all / 2 / r;
  for (const [i, ch] of [...text].entries()) {
    const half = wide[i] / 2 / r;
    turn += low ? -half : half;
    c.save();
    c.rotate(turn);
    c.fillText(ch, 0, low ? r : -r);
    c.restore();
    turn += low ? -half : half;
  }
}
function stamp(c: Ctx, f: { plain: Face; hand: Face }, x: number, y: number, top: string, bottom: string) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.22);
  c.globalAlpha = 0.9;
  c.strokeStyle = c.fillStyle = "#b93a14";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 122, 0, 7);
  c.stroke();
  c.lineWidth = 3;
  c.setLineDash([8, 7]);
  c.beginPath();
  c.arc(0, 0, 76, 0, 7);
  c.stroke();
  c.setLineDash([]);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = f.plain(23);
  around(c, top, 99, false);
  around(c, bottom, 99, true);
  c.font = f.hand(44);
  c.fillText("आवारा", 0, 6);
  c.restore();
}

/** A rounded, slightly uneven patch, like one sewn on a bag. */
function patch(c: Ctx, x: number, y: number, r: number, colour: string) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.06);
  c.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2,
      d = r * (1 + 0.022 * Math.cos(a * 20));
    c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  c.closePath();
  c.shadowColor = "rgb(6 38 40 / .55)";
  c.shadowBlur = 40;
  c.shadowOffsetY = 18;
  c.fillStyle = colour;
  c.fill();
  c.shadowColor = "transparent";
  c.strokeStyle = PAPER;
  c.lineWidth = 7;
  c.setLineDash([22, 14]);
  c.beginPath();
  c.arc(0, 0, r * 0.89, 0, 7);
  c.stroke();
  c.restore();
}
function art(c: Ctx, i: HTMLImageElement, x: number, y: number, box: number) {
  const k = Math.min(box / i.width, box / i.height);
  c.drawImage(i, x - (i.width * k) / 2, y - (i.height * k) / 2, i.width * k, i.height * k);
}

/**
 * Draws a card as a PNG, in the browser. Nothing is uploaded: `own` is a picture from the person's phone, and it goes
 * straight onto the canvas.
 */
export async function drawCard(s: Subject, shape: Shape, own?: ImageBitmap): Promise<Blob> {
  const [w, h] = SIZE[shape],
    [top, bottom] = SAFE[shape],
    canvas = document.createElement("canvas"),
    c = canvas.getContext("2d")!;
  canvas.width = w;
  canvas.height = h;
  const [f, logo, grain] = await Promise.all([
    faces(Object.values(s).flat(2).join("")),
    load(asset("/brand/avara-logo-transparent.png")),
    load(asset("/textures/grain.webp")),
  ]);
  c.imageSmoothingQuality = "high";
  c.fillStyle = TEAL;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.05;
  c.fillStyle = c.createPattern(grain, "repeat")!;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;

  const lw = 250,
    lh = (lw * logo.height) / logo.width;
  c.drawImage(logo, 540 - lw / 2, top, lw, lh);
  const start = top + lh + (shape === "story" ? 56 : 30);

  if (s.kind === "trip") {
    const picture = own ?? (await load(asset(photo(s.photo).src))),
      tape = await load(asset("/illustrations/tape-lime.webp")),
      room = bottom - start - 372,
      ph = room - 132,
      pw = 820;
    c.save();
    c.translate(540, start + room / 2);
    c.rotate(-0.032);
    c.shadowColor = "rgb(6 20 22 / .6)";
    c.shadowBlur = 46;
    c.shadowOffsetY = 20;
    c.fillStyle = PAPER;
    c.fillRect(-pw / 2 - 28, -room / 2, pw + 56, room);
    c.shadowColor = "transparent";
    cover(c, picture, -pw / 2, -room / 2 + 28, pw, ph);
    c.fillStyle = INK;
    c.textAlign = "left";
    c.textBaseline = "middle";
    const [[line], px] = fit(c, s.caption, f.hand, 46, pw - 270, 1);
    c.font = f.hand(px);
    c.fillText(line, -pw / 2 + 8, room / 2 - 48);
    c.rotate(-0.05);
    c.drawImage(tape, -130, -room / 2 - 30, 260, (260 * tape.height) / tape.width);
    c.restore();
    stamp(c, f, 850, start + room - 158, s.place.toUpperCase().slice(0, 14), s.stamp);
    const under = write(c, s.title, start + room + 54, { face: f.big, from: 96, colour: LIME, lines: 2 });
    write(c, s.facts, under + 14, { face: f.plain, from: 42, colour: IVORY, lines: 1 });
    if (!own) {
      const by = (credits as Record<string, { author: string; licence: string }>)[photo(s.photo).id];
      c.font = f.plain(20);
      c.fillStyle = IVORY;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      if (by) c.fillText(`Photo: ${by.author}, ${by.licence}, cropped`, 540, bottom + 44);
    }
  } else if (s.kind === "badge") {
    const r = shape === "story" ? 370 : 318,
      y = start + r + (shape === "story" ? 40 : 10);
    patch(c, 540, y, r, s.colour);
    art(c, await load(asset(`/illustrations/${s.art}.webp`)), 540, y, r * 1.18);
    const under = write(c, s.title, y + r + 56, { face: f.big, from: 104, colour: LIME, lines: 2 });
    write(c, s.line, under + 16, { face: f.hand, from: 50, colour: IVORY, lines: 2 });
  } else {
    art(c, await load(asset(`/illustrations/${s.art}.webp`)), 540, start + 190, 380);
    let y = write(c, s.title, start + 410, { face: f.big, from: 112, colour: LIME, lines: 1 });
    y = write(c, s.line, y + 10, { face: f.hand, from: 46, colour: IVORY, lines: 2 }) + 40;
    const cell = Math.min(230, (bottom - 90 - y) / 2);
    s.numbers.forEach(([n, label], i) => {
      const x = i % 2 ? 760 : 320,
        at = y + Math.floor(i / 2) * cell;
      c.textAlign = "center";
      c.textBaseline = "top";
      c.fillStyle = PAPER;
      c.font = f.big(cell * 0.56);
      c.fillText(String(n), x, at);
      c.fillStyle = IVORY;
      c.font = f.plain(36);
      c.fillText(label, x, at + cell * 0.6);
    });
  }
  const host = new URL(SITE_URL).host;
  c.font = f.hand(40);
  c.fillStyle = IVORY;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText(host.startsWith("localhost") ? "Life happens outside." : `Life happens outside. ${host}`, 540, bottom);
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error("The card couldn't be saved"))), "image/png"),
  );
}

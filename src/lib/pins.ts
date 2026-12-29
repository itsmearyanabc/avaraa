/* Label and pin placement shared by the illustrated maps. */
export type Pt = readonly [x: number, y: number];
type Box = [x: number, y: number, w: number, h: number];
export interface LabelSpot {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
/** Rounded so the server and the browser print identical markup. */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Give each label the side of its pin that covers the least of other pins, other labels and the paper's edge. */
export function placeLabels(
  pts: Pt[],
  text: string[],
  area: { w: number; h: number; bottom?: number },
  font = 20,
): LabelSpot[] {
  const k = font / 20,
    taken: Box[] = pts.map(([x, y]) => [x - 19 * k, y - 34 * k, 38 * k, 52 * k]);
  return pts.map(([x, y], i) => {
    const w = (text[i].length * 9.6 + 6) * k;
    const sides: (LabelSpot & { left: number })[] = [
      { x: x + 24 * k, y: y - 4 * k, anchor: "start", left: x + 22 * k },
      { x: x - 24 * k, y: y - 4 * k, anchor: "end", left: x - 22 * k - w },
      { x, y: y - 42 * k, anchor: "middle", left: x - w / 2 },
      { x, y: y + 38 * k, anchor: "middle", left: x - w / 2 },
    ];
    const box = (s: (typeof sides)[number]): Box => [s.left, s.y - 17 * k, w, 23 * k];
    const cost = (s: (typeof sides)[number], order: number) => {
      const b = box(s),
        out =
          Math.max(0, 6 - b[0]) +
          Math.max(0, b[0] + b[2] - area.w + 6) +
          Math.max(0, 4 - b[1]) +
          Math.max(0, b[1] + b[3] - area.h + (area.bottom ?? 0));
      return taken.reduce((sum, t, j) => (j === i ? sum : sum + overlap(b, t)), 0) + out * 60 + order;
    };
    const free = sides.map((s, o) => ({ s, c: cost(s, o) })).sort((p, q) => p.c - q.c)[0].s;
    taken.push(box(free));
    return { x: r1(free.x), y: r1(free.y), anchor: free.anchor };
  });
}

/** Nudge crowded pins apart until their square tap areas stop overlapping. Fine for an illustrated map. */
export function spread(pts: Pt[], min: number): Pt[] {
  const p = pts.map(([x, y]) => [x, y]);
  for (let round = 0; round < 90; round++) {
    let moved = false;
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        const dx = p[j][0] - p[i][0],
          dy = p[j][1] - p[i][1],
          axis = Math.abs(dx) > Math.abs(dy) ? 0 : 1,
          gap = axis ? dy : dx;
        if (Math.abs(gap) >= min - 0.05) continue;
        const push = ((min - Math.abs(gap)) / 2) * (gap < 0 ? -1 : 1);
        p[i][axis] -= push;
        p[j][axis] += push;
        moved = true;
      }
    if (!moved) break;
  }
  return p.map(([x, y]) => [r1(x), r1(y)] as const);
}
export const curve = (pts: Pt[], bow = 0.2) =>
  pts
    .map(([x, y], i) => {
      if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const [px, py] = pts[i - 1],
        s = i % 2 ? bow : -bow;
      return `Q${((px + x) / 2 - (y - py) * s).toFixed(1)} ${((py + y) / 2 + (x - px) * s).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

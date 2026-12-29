import type { LatLng } from "@/types";
import { cx } from "@/lib/format";
import { curve, placeLabels, spread } from "@/lib/pins";

/* A hand-drawn map, not a navigational one. Pins keep their true positions relative to one another. */
const W = 640,
  H = 460;
export type Terrain = "coast-left" | "coast-right" | "lake" | "river" | "hills" | "island";
const PLACE: Record<string, Terrain> = {
  delhi: "coast-right",
  mumbai: "coast-left",
  chennai: "coast-right",
  kolkata: "coast-left",
  hyderabad: "lake",
  bengaluru: "lake",
  pune: "river",
  goa: "coast-left",
  gokarna: "coast-left",
  varkala: "coast-left",
  alibaug: "coast-left",
  pondicherry: "coast-right",
  andaman: "island",
  udaipur: "lake",
  hampi: "river",
  rishikesh: "river",
  manali: "hills",
  kasol: "hills",
  ladakh: "hills",
  coorg: "hills",
  darjeeling: "hills",
  meghalaya: "hills",
};
const CITIES = new Set(["delhi", "mumbai", "chennai", "kolkata", "hyderabad", "bengaluru", "pune"]);
const WATER: Partial<Record<Terrain, string>> = {
  "coast-right": "M548 -20 C520 60 590 120 560 200 C530 280 598 330 566 480 L700 480 L700 -20 Z",
  "coast-left": "M96 -20 C130 70 58 130 88 210 C120 290 40 340 78 480 L-60 480 L-60 -20 Z",
  lake: "M250 196 C292 168 380 180 392 224 C400 268 330 292 280 278 C228 266 214 220 250 196 Z",
  river:
    "M-20 252 C120 210 210 300 330 262 C460 220 520 300 680 250 L680 296 C520 344 460 268 330 308 C210 344 120 256 -20 298 Z",
  hills:
    "M-20 372 C90 330 150 410 260 366 C380 318 440 400 680 330 L680 352 C450 424 384 342 264 390 C150 434 90 354 -20 396 Z",
};
const ROADS = [
  "M-20 96 C140 120 260 60 420 104 S600 150 680 110",
  "M-20 344 C120 320 280 392 420 350 S620 330 680 372",
  "M176 -20 C150 120 214 220 180 330 S200 440 188 490",
  "M430 -20 C470 90 396 200 448 300 S420 420 446 490",
  "M-20 210 C100 180 240 236 330 190 S560 170 680 214",
];
const LANES = [
  "M80 -10 L120 120",
  "M260 80 L300 -10",
  "M310 100 L330 196",
  "M540 126 L520 220",
  "M250 340 L260 480",
  "M350 370 L360 480",
  "M60 330 L50 480",
  "M186 170 L60 200",
  "M440 250 L560 262",
  "M200 300 L320 300 L440 330",
];
const PARKS = [
  "M222 120 C260 104 300 118 298 148 C296 176 240 182 222 164 C210 152 208 128 222 120 Z",
  "M480 372 C520 356 566 380 556 412 C546 442 486 436 474 412 C466 396 468 378 480 372 Z",
  "M66 386 C100 370 142 388 138 416 C132 444 78 442 62 424 C54 412 54 392 66 386 Z",
];
const TRACKS = [
  "M-20 150 C120 90 200 210 330 150 S520 60 680 130",
  "M210 -20 C180 110 280 190 250 300 S330 420 300 490",
];
/* Nested contour rings around a few summits. */
const SUMMITS: [number, number, number][] = [
  [140, 90, 1],
  [470, 80, 1.25],
  [560, 260, 0.9],
  [330, 250, 0.8],
];

export interface Pin {
  id: string;
  label: string;
  coords: LatLng;
}
export function SketchMap({
  place,
  frame,
  pins,
  className,
  title,
  route = true,
  bottom = 76,
}: {
  place: string;
  frame: LatLng[];
  pins: Pin[];
  className?: string;
  title: string;
  route?: boolean;
  bottom?: number;
}) {
  const t = PLACE[place] ?? "lake",
    city = CITIES.has(place);
  const lat = frame.map((c) => c[0]),
    lng = frame.map((c) => c[1]),
    a = Math.min(...lat),
    b = Math.max(...lat),
    c = Math.min(...lng),
    d = Math.max(...lng);
  const x0 = t === "coast-left" ? 130 : 80,
    x1 = t === "coast-right" ? W - 120 : W - 80;
  const at = ([y, x]: LatLng) =>
    [
      Math.round(x0 + ((x - c) / (d - c || 1)) * (x1 - x0)),
      Math.round(H - bottom - ((y - a) / (b - a || 1)) * (H - bottom - 74)),
    ] as const;
  const pts = spread(
      pins.map((p) => at(p.coords)),
      52,
    ),
    labels = placeLabels(
      pts,
      pins.map((p) => p.label),
      { w: W, h: H, bottom: bottom - 20 },
    ),
    line = curve(pts);
  const land = t === "island" ? "#8fdfe0" : city ? "#fbf1d6" : t === "hills" ? "#e4ecc6" : "#f6ecc9";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className={cx("block h-auto w-full", className)}>
      <rect width={W} height={H} fill={land} />
      {t === "island" && (
        <>
          <path
            d="M150 40 C250 -10 330 60 420 40 C540 20 610 120 580 220 C556 300 600 380 500 420 C390 460 330 400 230 424 C110 440 50 350 80 250 C100 170 70 90 150 40 Z"
            fill="#f6ecc9"
            stroke="#fffdf3"
            strokeWidth="9"
          />
          <path
            d="M210 110 C300 70 380 120 440 110 C510 110 510 200 470 250 C430 320 340 300 260 330 C180 340 150 270 170 210 C176 160 170 130 210 110 Z"
            fill="#c9dc9b"
          />
        </>
      )}
      {WATER[t] && <path d={WATER[t]} fill="#8fdfe0" stroke="#fffdf3" strokeWidth="7" />}
      {t === "hills" &&
        SUMMITS.map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`} fill="none" stroke="#a9bd7c" strokeWidth="2.6">
            {[1, 0.72, 0.46, 0.22].map((s) => (
              <path
                key={s}
                transform={`scale(${s})`}
                vectorEffect="non-scaling-stroke"
                d="M-96 6 C-90 -44 -34 -62 12 -56 C66 -50 104 -26 98 14 C92 56 40 60 -4 56 C-56 52 -100 48 -96 6 Z"
                fill={s < 0.3 ? "#fffdf3" : "rgb(169 189 124 / .16)"}
              />
            ))}
          </g>
        ))}
      {(city || t === "coast-left" || t === "coast-right") &&
        PARKS.slice(0, city ? 3 : 2).map((p) => <path key={p} d={p} fill="#b9d98a" />)}
      <g fill="none" strokeLinecap="round">
        {city ? (
          <>
            <g stroke="#e3cf9f">
              <g strokeWidth="19">
                {ROADS.map((r) => (
                  <path key={r} d={r} />
                ))}
              </g>
              <g strokeWidth="9">
                {LANES.map((r) => (
                  <path key={r} d={r} />
                ))}
              </g>
            </g>
            <g stroke="#fffdf3">
              <g strokeWidth="14">
                {ROADS.map((r) => (
                  <path key={r} d={r} />
                ))}
              </g>
              <g strokeWidth="5.5">
                {LANES.map((r) => (
                  <path key={r} d={r} />
                ))}
              </g>
            </g>
          </>
        ) : (
          <>
            <g stroke="#d9c794" strokeWidth="11">
              {TRACKS.map((r) => (
                <path key={r} d={r} />
              ))}
            </g>
            <g stroke="#fffdf3" strokeWidth="7">
              {TRACKS.map((r) => (
                <path key={r} d={r} />
              ))}
            </g>
          </>
        )}
      </g>
      {route && pts.length > 1 && (
        <path
          key={line}
          d={line}
          fill="none"
          stroke="#b93a14"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="2 13"
          className="a-route"
        />
      )}
      {pins.map((p, i) => {
        const [x, y] = pts[i],
          l = labels[i];
        return (
          <g
            key={p.id}
            className="a-drop"
            style={
              {
                "--delay": `${0.1 + i * 0.1}s`,
                transformBox: "fill-box",
                transformOrigin: "50% 60%",
              } as React.CSSProperties
            }
          >
            <path
              d={`M${x} ${y + 17} C${x - 19} ${y - 3} ${x - 20} ${y - 30} ${x} ${y - 31} C${x + 20} ${y - 30} ${x + 19} ${y - 3} ${x} ${y + 17} Z`}
              fill="#ff7248"
              stroke="#fffdf3"
              strokeWidth="3.5"
            />
            {pins.length > 1 ? (
              <text
                x={x}
                y={y - 5}
                textAnchor="middle"
                fontSize="19"
                fontWeight="800"
                fill="#012e33"
                fontFamily="var(--font-dm)"
              >
                {i + 1}
              </text>
            ) : (
              <circle cx={x} cy={y - 12} r="6.5" fill="#fffdf3" />
            )}
            <text
              x={l.x}
              y={l.y}
              textAnchor={l.anchor}
              fontSize="20"
              fill="#014046"
              fontFamily="var(--font-kalam)"
              stroke={land}
              strokeWidth="5"
              paintOrder="stroke"
            >
              {p.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

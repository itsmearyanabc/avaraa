"use client";
import { INDIA_PATH, MAP_H, MAP_W, project } from "@/data/india-map";
import { cx } from "@/lib/format";
import { curve, placeLabels, spread } from "@/lib/pins";
import type { LatLng } from "@/types";

export interface MapPin {
  id: string;
  label: string;
  coords: LatLng;
}
/**
 * Paper cut-out of India with pins and an optional dotted route.
 * With onSelect, pins are real buttons laid over the drawing, so they work with a keyboard and on touch.
 */
export function IndiaMap({
  pins,
  active,
  onSelect,
  route,
  home,
  className,
  title,
  numbered,
  text = 19,
}: {
  pins: MapPin[];
  active?: string | null;
  onSelect?: (id: string) => void;
  route?: boolean;
  home?: MapPin;
  className?: string;
  title: string;
  numbered?: boolean;
  /** Label size in map units. Raise it when the map is drawn small. */ text?: number;
}) {
  const all = home ? [home, ...pins] : pins,
    xy = spread(
      all.map((p) => project(p.coords)),
      onSelect ? 50 : 22,
    ),
    labels = placeLabels(
      xy,
      all.map((p) => p.label),
      { w: MAP_W, h: MAP_H },
      text,
    ),
    off = home ? 1 : 0;
  const loop = home && route ? [...xy, xy[0]] : xy;
  return (
    <div className={cx("relative", className)}>
      <svg
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        role="img"
        aria-label={title}
        className="block h-auto w-full overflow-visible"
      >
        <g opacity="0.55" fill="none" stroke="#fffdf3" strokeWidth="3.5" strokeLinecap="round">
          {[
            [40, 430],
            [70, 520],
            [455, 470],
            [520, 400],
            [330, 625],
            [30, 560],
          ].map(([x, y]) => (
            <path key={x} d={`M${x} ${y} q8 -9 16 0 t16 0 t16 0`} />
          ))}
        </g>
        <path d={INDIA_PATH} fill="#0a6f6c" opacity="0.28" transform="translate(5 8)" />
        <path d={INDIA_PATH} fill="#fef5d3" stroke="#fffdf3" strokeWidth="5" strokeLinejoin="round" />
        <path d={INDIA_PATH} fill="none" stroke="#dcc98d" strokeWidth="1.4" />
        {route && loop.length > 1 && (
          <path
            key={curve(loop, 0.16)}
            d={curve(loop, 0.16)}
            fill="none"
            stroke="#b93a14"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="2 11"
            className="a-route"
          />
        )}
        {all.map((p, i) => {
          const [x, y] = xy[i],
            on = active === p.id,
            l = labels[i],
            isHome = i < off;
          return (
            <g key={p.id}>
              {isHome ? (
                <circle cx={x} cy={y} r="8" fill="#014046" stroke="#fffdf3" strokeWidth="3" />
              ) : (
                <g
                  transform={
                    on ? `translate(${(x * -0.35).toFixed(1)} ${((y + 14) * -0.35).toFixed(1)}) scale(1.35)` : undefined
                  }
                >
                  <path
                    d={`M${x} ${y + 14} C${x - 15} ${y - 3} ${x - 16} ${y - 24} ${x} ${y - 25} C${x + 16} ${y - 24} ${x + 15} ${y - 3} ${x} ${y + 14} Z`}
                    fill={on ? "#ccfb48" : "#ff7248"}
                    stroke={on ? "#014046" : "#fffdf3"}
                    strokeWidth="3"
                  />
                  {numbered ? (
                    <text
                      x={x}
                      y={y - 4}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="800"
                      fill="#012e33"
                      fontFamily="var(--font-dm)"
                    >
                      {i + 1 - off}
                    </text>
                  ) : (
                    <circle cx={x} cy={y - 10} r="4.5" fill={on ? "#014046" : "#fffdf3"} />
                  )}
                </g>
              )}
              <text
                x={l.x}
                y={l.y}
                textAnchor={l.anchor}
                style={{ "--fs": `${text}px` } as React.CSSProperties}
                fill="#014046"
                fontFamily="var(--font-kalam)"
                stroke="#fef5d3"
                strokeWidth={text * 0.27}
                paintOrder="stroke"
                className={cx(
                  "text-(length:--fs)",
                  onSelect && "max-sm:text-[27px]",
                  !on && !isHome && !route && "max-sm:hidden",
                )}
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
      {onSelect &&
        all.slice(off).map((p, i) => (
          <button
            key={p.id}
            type="button"
            aria-label={p.label}
            aria-pressed={active === p.id}
            onClick={() => onSelect(p.id)}
            className="absolute size-9 -translate-x-1/2 -translate-y-[62%] rounded-full max-sm:size-7"
            style={{
              left: `${((xy[i + off][0] / MAP_W) * 100).toFixed(2)}%`,
              top: `${((xy[i + off][1] / MAP_H) * 100).toFixed(2)}%`,
            }}
          />
        ))}
    </div>
  );
}

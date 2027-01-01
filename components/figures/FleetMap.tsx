"use client";

import { useCallback, useEffect, useRef } from "react";
import { useActive } from "./useActive";

// Moverr's nearby-driver search on a made-up city. The facts come from the
// service: one GEOSEARCH over `drivers:active`, and a driver that stops
// sending pings stays listed until its freshness key expires (30 s there,
// a few seconds here).

const W = 480;
const H = 320;
const RADIUS = 78;
const METRES = 1000 / RADIUS;
const FLEET = 38;
const QUIET_MS = 4200;

type Point = { x: number; y: number };
type Driver = { from: number; to: number; t: number; speed: number; quietFor: number | null };

// Small seeded generator, so the server and the browser draw the same city.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLS = [-14, 44, 98, 152, 206, 262, 314, 372, 430, 494];
const ROWS = [-14, 38, 88, 136, 188, 236, 284, 334];

const city = (() => {
  const rand = seeded(11);
  const nodes: Point[] = [];
  const next: number[][] = [];
  const streets: { a: number; b: number; main: boolean }[] = [];
  const at = (r: number, c: number) => r * COLS.length + c;
  ROWS.forEach((y, r) =>
    COLS.forEach((x, c) => {
      const border = r === 0 || c === 0 || r === ROWS.length - 1 || c === COLS.length - 1;
      nodes.push(border ? { x, y } : { x: x + (rand() - 0.5) * 18, y: y + (rand() - 0.5) * 16 });
      next.push([]);
    }),
  );
  const join = (a: number, b: number, main: boolean) => {
    streets.push({ a, b, main });
    next[a].push(b);
    next[b].push(a);
  };
  ROWS.forEach((_, r) =>
    COLS.forEach((__, c) => {
      const mainRow = r === 3;
      const mainCol = c === 5;
      const inRow = r > 0 && r < ROWS.length - 1 && c < COLS.length - 1;
      const inCol = c > 0 && c < COLS.length - 1 && r < ROWS.length - 1;
      if (inRow && (mainRow || rand() > 0.17)) join(at(r, c), at(r, c + 1), mainRow);
      if (inCol && (mainCol || rand() > 0.17)) join(at(r, c), at(r + 1, c), mainCol);
    }),
  );
  return { nodes, next, streets };
})();

const places = city.next.map((n, i) => (n.length > 1 ? i : -1)).filter((i) => i >= 0);

function spawn(rand: () => number): Driver {
  const from = places[Math.floor(rand() * places.length)];
  const options = city.next[from];
  return {
    from,
    to: options[Math.floor(rand() * options.length)],
    t: rand(),
    speed: 13 + rand() * 13,
    quietFor: null,
  };
}

function place(d: Driver): Point {
  const a = city.nodes[d.from];
  const b = city.nodes[d.to];
  return { x: a.x + (b.x - a.x) * d.t, y: a.y + (b.y - a.y) * d.t };
}

const distance = (a: Point, b: Point) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
const round = (n: number) => Math.round(n * 10) / 10;
const START: Point = { x: 232, y: 160 };

function search(fleet: Driver[], pin: Point) {
  const found = fleet
    .map((d, i) => ({ i, at: place(d), m: distance(place(d), pin) }))
    .filter((d) => d.m <= RADIUS)
    .sort((a, b) => a.m - b.m);
  return found;
}

function answer(found: { m: number }[]) {
  if (found.length === 0) return "no drivers in range";
  const count = `${found.length} ${found.length === 1 ? "driver" : "drivers"}`;
  return `${count}, closest ${Math.round(found[0].m * METRES)} m`;
}

const firstFleet = (() => {
  const rand = seeded(23);
  return Array.from({ length: FLEET }, () => spawn(rand));
})();
const firstFound = search(firstFleet, START);

export default function FleetMap() {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const range = useRef<SVGGElement>(null);
  const pinMark = useRef<SVGGElement>(null);
  const match = useRef<SVGLineElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const active = useActive(box);

  const sim = useRef({
    fleet: firstFleet.map((d) => ({ ...d })),
    pin: { ...START },
    target: { ...START },
    clock: 0,
    nextQuiet: 1500,
    heldUntil: 0,
  });

  const draw = useCallback(() => {
    const { fleet, pin } = sim.current;
    const found = search(fleet, pin);
    const near = new Set(found.map((d) => d.i));
    fleet.forEach((d, i) => {
      const el = dots.current[i];
      if (!el) return;
      const p = place(d);
      el.setAttribute("cx", p.x.toFixed(1));
      el.setAttribute("cy", p.y.toFixed(1));
      el.setAttribute("data-near", String(near.has(i)));
      el.setAttribute("data-quiet", String(d.quietFor !== null));
    });
    const moved = `translate(${pin.x.toFixed(1)} ${pin.y.toFixed(1)})`;
    range.current?.setAttribute("transform", moved);
    pinMark.current?.setAttribute("transform", moved);
    const line = match.current;
    if (line) {
      const to = found[0]?.at ?? pin;
      line.setAttribute("x1", pin.x.toFixed(1));
      line.setAttribute("y1", pin.y.toFixed(1));
      line.setAttribute("x2", to.x.toFixed(1));
      line.setAttribute("y2", to.y.toFixed(1));
    }
    if (readout.current) readout.current.textContent = answer(found);
  }, []);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const ms = Math.min(now - last, 50);
      last = now;
      const s = sim.current;
      s.clock += ms;

      s.fleet.forEach((d, i) => {
        if (d.quietFor !== null) {
          d.quietFor += ms;
          if (d.quietFor > QUIET_MS) s.fleet[i] = spawn(Math.random);
          return;
        }
        const a = city.nodes[d.from];
        const b = city.nodes[d.to];
        d.t += (d.speed * ms) / 1000 / Math.max(distance(a, b), 1);
        if (d.t >= 1) {
          const onward = city.next[d.to].filter((n) => n !== d.from);
          const options = onward.length ? onward : city.next[d.to];
          d.from = d.to;
          d.to = options[Math.floor(Math.random() * options.length)];
          d.t = 0;
        }
      });

      if (s.clock > s.nextQuiet) {
        s.nextQuiet = s.clock + 1700 + Math.random() * 1500;
        const talking = s.fleet.filter((d) => d.quietFor === null);
        if (talking.length) talking[Math.floor(Math.random() * talking.length)].quietFor = 0;
      }

      // The pin wanders on its own until someone moves it.
      if (s.clock > s.heldUntil) {
        const t = s.clock / 1000;
        s.target = { x: 240 + 128 * Math.sin(t * 0.21), y: 160 + 70 * Math.sin(t * 0.29) };
      }
      const pull = 1 - Math.exp(-ms / (s.clock > s.heldUntil ? 900 : 70));
      s.pin.x += (s.target.x - s.pin.x) * pull;
      s.pin.y += (s.target.y - s.pin.y) * pull;
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [active, draw]);

  const hold = (p: Point) => {
    const s = sim.current;
    s.target = { x: Math.min(W, Math.max(0, p.x)), y: Math.min(H, Math.max(0, p.y)) };
    s.heldUntil = s.clock + 4000;
    if (!active) {
      s.pin = { ...s.target };
      draw();
    }
  };

  const onPointer = (e: React.PointerEvent) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    hold({ x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H });
  };

  const onKey = (e: React.KeyboardEvent) => {
    const step: Record<string, Point> = {
      ArrowLeft: { x: -16, y: 0 },
      ArrowRight: { x: 16, y: 0 },
      ArrowUp: { x: 0, y: -16 },
      ArrowDown: { x: 0, y: 16 },
    };
    const by = step[e.key];
    if (!by) return;
    e.preventDefault();
    const { target } = sim.current;
    hold({ x: target.x + by.x, y: target.y + by.y });
  };

  const near = new Set(firstFound.map((d) => d.i));

  return (
    <div className="fig-panel" ref={box}>
      <svg
        ref={svg}
        className="fig-svg fleet"
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        tabIndex={0}
        aria-label="A city map with simulated drivers. The drivers inside the circle are the ones a nearby search returns. Use the arrow keys to move the pin."
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onKeyDown={onKey}
      >
        {city.streets.map(({ a, b, main }) => (
          <line
            key={`${a}-${b}`}
            className={main ? "street street-main" : "street"}
            x1={round(city.nodes[a].x)}
            y1={round(city.nodes[a].y)}
            x2={round(city.nodes[b].x)}
            y2={round(city.nodes[b].y)}
          />
        ))}
        <g ref={range} transform={`translate(${START.x} ${START.y})`}>
          <circle className="range" r={RADIUS} />
        </g>
        <line
          ref={match}
          className="match"
          x1={START.x}
          y1={START.y}
          x2={round(firstFound[0]?.at.x ?? START.x)}
          y2={round(firstFound[0]?.at.y ?? START.y)}
        />
        {firstFleet.map((d, i) => {
          const p = place(d);
          return (
            <circle
              key={i}
              ref={(el) => {
                dots.current[i] = el;
              }}
              className="driver"
              r={3.4}
              cx={round(p.x)}
              cy={round(p.y)}
              data-near={near.has(i)}
              data-quiet={false}
            />
          );
        })}
        <g ref={pinMark} transform={`translate(${START.x} ${START.y})`}>
          <circle className="pin-halo" r={7} />
          <circle className="pin" r={4} />
        </g>
      </svg>
      <p className="fig-readout">
        <span>GEOSEARCH drivers:active, 1000 m</span>
        <span className="fig-result" ref={readout}>
          {answer(firstFound)}
        </span>
      </p>
    </div>
  );
}

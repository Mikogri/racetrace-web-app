import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { rowDate, type BoardModel, type BoardRow } from "./transfer-board";
import {
  arrivalCurve,
  eraColor,
  eraColors,
  linkCurve,
  placeTeams,
  project,
  segmentDistance,
  type Camera,
  type Projected,
  type Vec3,
} from "./transfer-map-geometry";
import styles from "./transfers.module.css";

type Hover = { kind: "rider" | "team"; id: string } | null;

type Rgb = readonly [number, number, number];

type Curve = {
  riderId: string;
  arrival: boolean;
  points: Vec3[];
  from: Rgb;
  to: Rgb;
};

const initialCamera: Camera = { yaw: -0.6, pitch: 0.62, zoom: 1 };
const minimumZoom = 0.45;
const maximumZoom = 3.2;
const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));
const degrees = (radians: number) => (radians * 180) / Math.PI;
const rgba = ([r, g, b]: Rgb, alpha: number) =>
  `rgb(${r} ${g} ${b} / ${Math.round(alpha * 1000) / 10}%)`;
const ringSegments = 96;

const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const month = (date: string) =>
  monthYear.format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`));

const kindLabel: Record<BoardRow["kind"], string> = {
  new: "New",
  in: "Joined",
  out: "Left",
  stay: "In team",
};

function cssValue(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

/**
 * The transfer map in 3D, drawn on a canvas: teams form a spiral galaxy, the first team on the map
 * at the core and the latest at the rim, coloured by time from cyan to amber, with faint time
 * rings in the disc. Every move is a curve whose shape comes from its own id (arc, S-bend, spiral
 * or wandering line) and whose colour runs from the team left to the team joined; a new rider is
 * a short line fading in from empty space. Nothing can be moved: drag to turn the map, scroll or
 * use the buttons to zoom. Hovering a line lights up that rider's whole path; hovering a team
 * lights up every path through it. The camera turns slowly (autopilot) until the user drags.
 */
export function TransferMap3D({ model }: { model: BoardModel }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<Camera>({ ...initialCamera });
  const hoverRef = useRef<Hover>(null);
  const dirtyRef = useRef(true);
  const draggingRef = useRef(false);
  const projectedRef = useRef<{
    curves: Projected[][];
    teams: Array<{ id: string; point: Projected; radius: number }>;
  }>({ curves: [], teams: [] });
  const [readout, setReadout] = useState<Camera>(initialCamera);
  const [hover, setHoverState] = useState<Hover>(null);
  const [autopilot, setAutopilot] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const autopilotRef = useRef(autopilot);
  useEffect(() => {
    autopilotRef.current = autopilot;
  }, [autopilot]);

  const scene = useMemo(() => {
    const { positions, time, radius, ringRadius, order } = placeTeams(
      model.teams,
    );
    const colorOf = new Map<string, Rgb>();
    for (const [id, t] of time) colorOf.set(id, eraColor(t));
    const teamOfStint = new Map<string, string>();
    for (const team of model.teams) {
      for (const row of team.rows) teamOfStint.set(row.stintId, team.id);
    }
    const curves: Curve[] = [];
    for (const link of model.links) {
      const toTeam = teamOfStint.get(link.toStintId) ?? "";
      const to = positions.get(toTeam);
      if (!to) continue;
      const toColor = colorOf.get(toTeam)!;
      if (!link.fromStintId) {
        curves.push({
          riderId: link.riderId,
          arrival: true,
          points: arrivalCurve(to, link.id),
          from: toColor,
          to: toColor,
        });
        continue;
      }
      const fromTeam = teamOfStint.get(link.fromStintId) ?? "";
      const from = positions.get(fromTeam);
      if (!from) continue;
      curves.push({
        riderId: link.riderId,
        arrival: false,
        points: linkCurve(from, to, link.id),
        from: colorOf.get(fromTeam)!,
        to: toColor,
      });
    }
    const riders = new Map<
      string,
      {
        name: string;
        steps: Array<{ team: string; date: string; kind: BoardRow["kind"] }>;
      }
    >();
    for (const team of model.teams) {
      for (const row of team.rows) {
        const rider = riders.get(row.riderId) ?? { name: row.name, steps: [] };
        rider.steps.push({
          team: team.name,
          date: rowDate(row),
          kind: row.kind,
        });
        riders.set(row.riderId, rider);
      }
    }
    for (const rider of riders.values()) {
      rider.steps.sort((a, b) => a.date.localeCompare(b.date));
    }
    // Time rings: by month within a season, by year across several, at most six.
    const dated = order.filter((team) => team.date);
    const years = new Set(dated.map((team) => team.date.slice(0, 4)));
    const rings: Array<{ radius: number; label: string; color: Rgb }> = [];
    for (const team of dated) {
      const label = years.size > 1 ? team.date.slice(0, 4) : month(team.date);
      if (rings.at(-1)?.label === label) continue;
      const t = time.get(team.id)!;
      rings.push({ radius: ringRadius(t), label, color: eraColor(t) });
    }
    const step = Math.ceil(rings.length / 6);
    const shownRings = rings.filter((_, index) => index % step === 0);
    // Names stay on for the biggest teams only; the rest show on hover or when zoomed in.
    const named = new Set(
      [...model.teams]
        .sort((a, b) => b.rows.length - a.rows.length)
        .slice(0, 8)
        .map((team) => team.id),
    );
    const first = dated[0]?.date;
    const last = dated.at(-1)?.date;
    return {
      positions,
      colorOf,
      curves,
      riders,
      radius,
      rings: shownRings,
      named,
      range: first && last ? [month(first), month(last)] : null,
    };
  }, [model]);

  const setHover = useCallback((next: Hover) => {
    const current = hoverRef.current;
    if (current?.kind === next?.kind && current?.id === next?.id) return;
    hoverRef.current = next;
    dirtyRef.current = true;
    setHoverState(next);
  }, []);

  const updateCamera = useCallback((change: Partial<Camera>) => {
    const camera = cameraRef.current;
    Object.assign(camera, change);
    camera.pitch = clamp(camera.pitch, -1.35, 1.35);
    camera.zoom = clamp(camera.zoom, minimumZoom, maximumZoom);
    dirtyRef.current = true;
    setReadout({ ...camera });
  }, []);

  // Draw loop: redraws only when something changed, or every frame while the autopilot turns.
  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const textColor = cssValue("--color-text-secondary", "#9a9a9a");
    const font = cssValue("--font-family-data", "monospace");

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(frame.clientWidth * ratio);
      canvas.height = Math.round(frame.clientHeight * ratio);
      dirtyRef.current = true;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame);

    const strokeCurve = (points: Projected[]) => {
      context.beginPath();
      points.forEach((point, step) =>
        step === 0
          ? context.moveTo(point.x, point.y)
          : context.lineTo(point.x, point.y),
      );
      context.stroke();
    };
    const gradient = (
      points: Projected[],
      from: Rgb,
      to: Rgb,
      alpha: number,
    ) => {
      const start = points[0]!;
      const end = points[points.length - 1]!;
      if (Math.hypot(end.x - start.x, end.y - start.y) < 1) {
        return rgba(to, alpha);
      }
      const fill = context.createLinearGradient(start.x, start.y, end.x, end.y);
      fill.addColorStop(0, rgba(from, alpha));
      fill.addColorStop(1, rgba(to, alpha));
      return fill;
    };

    let animation = 0;
    let lastReadout = 0;
    const draw = (time: number) => {
      animation = requestAnimationFrame(draw);
      const camera = cameraRef.current;
      if (autopilotRef.current && !draggingRef.current && !hoverRef.current) {
        camera.yaw += 0.0016;
        dirtyRef.current = true;
        if (time - lastReadout > 120) {
          lastReadout = time;
          setReadout({ ...camera });
        }
      }
      if (!dirtyRef.current) return;
      dirtyRef.current = false;

      const ratio = window.devicePixelRatio || 1;
      const width = canvas.width / ratio;
      const height = canvas.height / ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const distance = scene.radius * 3.2;
      const toScreen = (point: Vec3) =>
        project(point, camera, width, height, distance, scene.radius);

      const hovered = hoverRef.current;
      const active =
        hovered?.kind === "rider"
          ? new Set([hovered.id])
          : hovered
            ? (model.ridersByTeam.get(hovered.id) ?? new Set<string>())
            : null;

      // Time rings in the disc, each with its date where it is nearest the viewer.
      context.globalCompositeOperation = "source-over";
      context.lineWidth = 1;
      context.font = `10px ${font}`;
      context.textAlign = "left";
      for (const ring of scene.rings) {
        const points: Projected[] = [];
        for (let step = 0; step <= ringSegments; step += 1) {
          const angle = (step / ringSegments) * Math.PI * 2;
          points.push(
            toScreen([
              Math.cos(angle) * ring.radius,
              0,
              Math.sin(angle) * ring.radius,
            ]),
          );
        }
        context.setLineDash([2, 5]);
        context.strokeStyle = rgba(ring.color, active ? 0.08 : 0.16);
        strokeCurve(points);
        context.setLineDash([]);
        const nearest = points.reduce((best, point) =>
          point.depth > best.depth ? point : best,
        );
        context.fillStyle = rgba(ring.color, active ? 0.35 : 0.7);
        context.fillText(ring.label, nearest.x + 6, nearest.y + 12);
      }

      // Curves: additive blending makes crossings glow.
      context.globalCompositeOperation = "lighter";
      context.lineCap = "round";
      const projectedCurves = scene.curves.map((curve) =>
        curve.points.map(toScreen),
      );
      const highlighted: number[] = [];
      projectedCurves.forEach((points, index) => {
        const curve = scene.curves[index]!;
        if (active?.has(curve.riderId)) {
          highlighted.push(index);
          return;
        }
        const depth = (points[0]!.depth + points[points.length - 1]!.depth) / 2;
        const alpha = (0.1 + depth * 0.32) * (active ? 0.25 : 1);
        context.lineWidth = 0.6 + depth * 0.8;
        if (curve.arrival) {
          // Fades in from nothing towards the team.
          for (let step = 1; step < points.length; step += 1) {
            context.strokeStyle = rgba(
              curve.to,
              (alpha * step) / points.length,
            );
            context.beginPath();
            context.moveTo(points[step - 1]!.x, points[step - 1]!.y);
            context.lineTo(points[step]!.x, points[step]!.y);
            context.stroke();
          }
          return;
        }
        context.strokeStyle = gradient(points, curve.from, curve.to, alpha);
        strokeCurve(points);
      });
      context.lineWidth = 2;
      context.shadowBlur = 10;
      for (const index of highlighted) {
        const curve = scene.curves[index]!;
        const points = projectedCurves[index]!;
        context.shadowColor = rgba(curve.to, 0.9);
        context.strokeStyle = gradient(points, curve.from, curve.to, 1);
        strokeCurve(points);
      }
      context.shadowBlur = 0;

      // Teams: glowing points in their era's colour, sized by riders.
      context.globalCompositeOperation = "source-over";
      const teams = model.teams.map((team) => {
        const point = toScreen(scene.positions.get(team.id)!);
        const radius = Math.max(
          1.4,
          (1.4 + Math.sqrt(team.rows.length)) * point.scale * 1.1,
        );
        return { team, point, radius };
      });
      teams.sort((a, b) => a.point.depth - b.point.depth);
      for (const { team, point, radius } of teams) {
        const color = scene.colorOf.get(team.id)!;
        const lit =
          (hovered?.kind === "team" && hovered.id === team.id) ||
          team.rows.some((row) => active?.has(row.riderId));
        const alpha = active && !lit ? 0.3 : 0.5 + point.depth * 0.5;
        const halo = context.createRadialGradient(
          point.x,
          point.y,
          0,
          point.x,
          point.y,
          radius * (lit ? 5 : 3.2),
        );
        halo.addColorStop(0, rgba(color, alpha * (lit ? 0.55 : 0.3)));
        halo.addColorStop(1, rgba(color, 0));
        context.fillStyle = halo;
        context.beginPath();
        context.arc(point.x, point.y, radius * (lit ? 5 : 3.2), 0, Math.PI * 2);
        context.fill();
        context.fillStyle = lit
          ? "#ffffff"
          : rgba(
              [
                Math.round(color[0] * 0.45 + 140),
                Math.round(color[1] * 0.45 + 140),
                Math.round(color[2] * 0.45 + 140),
              ],
              alpha,
            );
        context.beginPath();
        context.arc(point.x, point.y, radius, 0, Math.PI * 2);
        context.fill();
        if (lit || scene.named.has(team.id) || camera.zoom > 1.8) {
          context.globalAlpha = active && !lit ? 0.4 : 1;
          context.fillStyle = lit ? "#ffffff" : textColor;
          context.font = `${lit ? 11 : 10}px ${font}`;
          context.fillText(team.name, point.x + radius + 6, point.y + 3);
          context.globalAlpha = 1;
        }
      }
      projectedRef.current = {
        curves: projectedCurves,
        teams: teams.map(({ team, point, radius }) => ({
          id: team.id,
          point,
          radius,
        })),
      };
    };
    animation = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
    };
  }, [model, scene]);

  // Wheel zoom; a native listener so the page does not scroll.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      updateCamera({
        zoom: cameraRef.current.zoom * Math.exp(-event.deltaY * 0.0012),
      });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [updateCamera]);

  const pick = (clientX: number, clientY: number): Hover => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { curves, teams } = projectedRef.current;
    let best: Hover = null;
    let bestDistance = Infinity;
    for (const team of teams) {
      const distance =
        Math.hypot(team.point.x - x, team.point.y - y) - team.radius;
      if (distance < 6 && distance < bestDistance) {
        best = { kind: "team", id: team.id };
        bestDistance = distance;
      }
    }
    if (best) return best;
    curves.forEach((points, index) => {
      for (let step = 1; step < points.length; step += 1) {
        const a = points[step - 1]!;
        const b = points[step]!;
        const distance = segmentDistance(x, y, a.x, a.y, b.x, b.y);
        if (distance < 5 && distance < bestDistance) {
          bestDistance = distance;
          best = { kind: "rider", id: scene.curves[index]!.riderId };
        }
      }
    });
    return best;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    const canvas = event.currentTarget;
    canvas.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setAutopilot(false);
    setHover(null);
    let last = { x: event.clientX, y: event.clientY };
    const move = (moveEvent: PointerEvent) => {
      const camera = cameraRef.current;
      updateCamera({
        yaw: camera.yaw + (moveEvent.clientX - last.x) * 0.006,
        pitch: camera.pitch + (moveEvent.clientY - last.y) * 0.006,
      });
      last = { x: moveEvent.clientX, y: moveEvent.clientY };
    };
    const end = () => {
      draggingRef.current = false;
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  };

  const hoveredRider =
    hover?.kind === "rider" ? scene.riders.get(hover.id) : undefined;
  const hoveredTeam =
    hover?.kind === "team"
      ? model.teams.find((team) => team.id === hover.id)
      : undefined;
  const turn = ((readout.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const meters: Array<[string, string, number]> = [
    ["Turn", `${degrees(turn).toFixed(1)}°`, turn / (Math.PI * 2)],
    [
      "Tilt",
      `${degrees(readout.pitch).toFixed(1)}°`,
      (readout.pitch + 1.35) / 2.7,
    ],
    [
      "Zoom",
      `${readout.zoom.toFixed(2)}×`,
      (readout.zoom - minimumZoom) / (maximumZoom - minimumZoom),
    ],
  ];
  const eraGradient = `linear-gradient(90deg, ${eraColors
    .map((color) => rgba(color, 1))
    .join(", ")})`;

  return (
    <div ref={frameRef} className={styles.map}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label={`Transfer map in 3D: ${model.teams.length} teams, ${model.moves} moves and ${model.newRiders} new riders. Drag to turn it, scroll to zoom.`}
        onPointerDown={onPointerDown}
        onPointerMove={(event) => {
          if (!draggingRef.current)
            setHover(pick(event.clientX, event.clientY));
        }}
        onPointerLeave={() => {
          if (!draggingRef.current) setHover(null);
        }}
      />

      <section className={styles.hud} data-place="signal" aria-live="polite">
        <header className={styles.hudHeader}>
          <span
            className={styles.hudDot}
            data-live={hover ? "" : undefined}
            aria-hidden="true"
          />
          Signal
          <span className={styles.hudState}>
            {hoveredRider ? "Rider" : hoveredTeam ? "Team" : "Idle"}
          </span>
        </header>
        {hoveredRider ? (
          <div className={styles.hudBody}>
            <p className={styles.hudTitle}>{hoveredRider.name}</p>
            <ol className={styles.path}>
              {hoveredRider.steps.map((step, index) => (
                <li key={`${step.team}-${index}`}>
                  <span>{step.team}</span>
                  <span className={styles.hudMuted}>
                    {kindLabel[step.kind]} · {month(step.date)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : hoveredTeam ? (
          <div className={styles.hudBody}>
            <p className={styles.hudTitle}>
              <span
                className={styles.swatch}
                style={{
                  background: rgba(scene.colorOf.get(hoveredTeam.id)!, 1),
                }}
                aria-hidden="true"
              />
              {hoveredTeam.name}
            </p>
            <p className={styles.hudMuted}>
              +{hoveredTeam.incoming} in · −{hoveredTeam.outgoing} out ·{" "}
              {hoveredTeam.rows.length} on the map
            </p>
            <ol className={styles.path}>
              {hoveredTeam.rows.slice(0, 8).map((row) => (
                <li key={row.stintId}>
                  <span>{row.name}</span>
                  <span className={styles.hudMuted}>
                    {kindLabel[row.kind]} · {month(rowDate(row))}
                  </span>
                </li>
              ))}
              {hoveredTeam.rows.length > 8 ? (
                <li className={styles.hudMuted}>
                  +{hoveredTeam.rows.length - 8} more
                </li>
              ) : null}
            </ol>
          </div>
        ) : (
          <p className={`${styles.hudBody} ${styles.hudMuted}`}>
            Hover a line to follow a rider, or a point to light up a team.
          </p>
        )}
      </section>

      {scene.range ? (
        <section className={styles.hud} data-place="legend" aria-label="Legend">
          <header className={styles.hudHeader}>Time</header>
          <div className={styles.hudBody}>
            <span
              className={styles.eraBar}
              style={{ background: eraGradient }}
              aria-hidden="true"
            />
            <span className={styles.eraRange}>
              <span>{scene.range[0]} · core</span>
              <span>rim · {scene.range[1]}</span>
            </span>
          </div>
        </section>
      ) : null}

      <section className={styles.hud} data-place="readout" aria-label="View">
        <header className={styles.hudHeader}>Readout</header>
        <div className={styles.hudBody}>
          {meters.map(([label, value, fill]) => (
            <div key={label} className={styles.meter}>
              <span>{label}</span>
              <span className={styles.bar}>
                <span style={{ width: `${Math.round(fill * 100)}%` }} />
              </span>
              <span>{value}</span>
            </div>
          ))}
          <dl className={styles.counts}>
            <div>
              <dt>Moves</dt>
              <dd>{model.moves}</dd>
            </div>
            <div>
              <dt>New</dt>
              <dd>{model.newRiders}</dd>
            </div>
            <div>
              <dt>Teams</dt>
              <dd>{model.teams.length}</dd>
            </div>
          </dl>
          <div className={styles.controls}>
            <button
              type="button"
              aria-pressed={autopilot}
              onClick={() => setAutopilot((value) => !value)}
            >
              Autopilot
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() =>
                updateCamera({ zoom: cameraRef.current.zoom / 1.25 })
              }
            >
              −
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() =>
                updateCamera({ zoom: cameraRef.current.zoom * 1.25 })
              }
            >
              +
            </button>
            <button
              type="button"
              onClick={() => updateCamera({ ...initialCamera })}
            >
              Reset
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

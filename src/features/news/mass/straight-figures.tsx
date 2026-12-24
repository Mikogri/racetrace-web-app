import { useMemo, useState } from "react";
import { SegmentedControl } from "../../../components/navigation/segmented-control";
import { Figure, Key, Readouts, Setting, Settings } from "../figure/figure";
import { usePlayback } from "../figure/use-playback";
import { examples, whole } from "./examples";
import {
  Arrow,
  Bar,
  Lanes,
  Panel,
  Panels,
  SideRider,
  SpeedChart,
} from "./parts";
import {
  brake,
  DRAG_AREA,
  forces,
  HEAVIER,
  kineticEnergy,
  kmh,
  LIGHTER,
  LOSSES,
  metresPerSecond,
  momentum,
  roll,
  sampleAt,
  speedAfter,
  terminalSpeed,
  type Brakes,
  type Ground,
  type Roll,
  type System,
} from "./physics";
import styles from "./mass.module.css";

const speedText = (speed: number) => `${Math.round(kmh(speed))} km/h`;
const percent = (share: number) => `${Math.round(share * 100)}%`;
const newtons = (force: number) => `${whole(force)} N`;
const perSecond = (value: number) =>
  `${value.toFixed(2).replace("-", "−")} m/s²`;

/** The lighter system never gets heavier than the heavier one. */
const changeMass = (
  [lighter, heavier]: readonly [number, number],
  index: number,
  value: number,
): [number, number] =>
  index === 0
    ? [Math.min(value, heavier), heavier]
    : [lighter, Math.max(value, lighter)];

const DESCENT_SECONDS = 20;
/** Length of the longest force arrow in the drawing, in millimetres. */
const LONGEST_ARROW = 640;

/** Every fifth sample, enough for a smooth line. */
const thin = <T,>(values: readonly T[]) =>
  values.filter((_, index) => index % 5 === 0 || index === values.length - 1);

export function DescentMass() {
  const [masses, setMasses] = useState<[number, number]>([LIGHTER, HEAVIER]);
  const [areas, setAreas] = useState<[number, number]>([DRAG_AREA, DRAG_AREA]);
  const [grade, setGrade] = useState(20);
  const playback = usePlayback({ seconds: DESCENT_SECONDS, initial: 0.6 });
  const time = playback.value * DESCENT_SECONDS;
  const ground = useMemo<Ground>(
    () => ({ grade: grade / 100, losses: LOSSES }),
    [grade],
  );
  const runs = useMemo(
    () =>
      examples.map(({ tone, name }, index) => {
        const system: System = {
          mass: masses[index]!,
          dragArea: areas[index]!,
        };
        const run = roll(system, ground, 0, DESCENT_SECONDS);
        return {
          tone,
          name,
          system,
          run,
          top: terminalSpeed(system, ground),
          points: thin(
            run.speed.map(
              (speed, step) =>
                [
                  (step / (run.speed.length - 1)) * DESCENT_SECONDS,
                  kmh(speed),
                ] as const,
            ),
          ),
        };
      }),
    [masses, areas, ground],
  );
  const now = runs.map(({ system, run }) => {
    const speed = sampleAt(run.speed, time);
    return {
      speed,
      distance: sampleAt(run.distance, time),
      ...forces(system, ground, speed),
    };
  });
  const lead = now[1]!.distance - now[0]!.distance;
  const fastest = Math.max(...runs.map(({ run }) => kmh(run.speed.at(-1)!)));
  // Both panels share a scale, so the arrows can be compared.
  const arrow = LONGEST_ARROW / Math.max(...now.map(({ gravity }) => gravity));
  const tilt = (Math.atan(ground.grade) * 180) / Math.PI;
  return (
    <Figure
      title="Two systems, one slope"
      badge="SIMULATED"
      slider="Time"
      playback={playback}
      valueText={`${time.toFixed(1)} s`}
      legend={
        <>
          <Key mark="pull">Gravity along the slope</Key>
          <Key mark="push">Air drag</Key>
        </>
      }
      caption="Calculated, not measured. Both roll from a standstill on an even slope without pedalling, braking, corners or bumps. Air density is 1.2 kg/m³ and rolling losses are 3% of the load on the ground. The spin of the wheels is left out. Give the heavier rider a drag area of 0.69 m² and the lead all but disappears."
    >
      <Panels>
        {runs.map(({ tone, name, system, top }, index) => {
          const state = now[index]!;
          return (
            <Panel key={tone} tone={tone} name={name} mass={system.mass}>
              <svg
                viewBox="-1250 -1800 2810 2330"
                role="img"
                aria-label={`${name} rider on the slope: gravity ${newtons(state.gravity)}, air drag ${newtons(state.drag)}.`}
                className={styles.scene}
              >
                <g transform={`rotate(${tilt.toFixed(2)})`}>
                  <path d="M-2200 0H2200" className={styles.groundLine} />
                  {[-2, -1, 0, 1, 2, 3].map((tick) => {
                    const x = tick * 1000 - ((state.distance * 1000) % 1000);
                    return (
                      <path
                        key={tick}
                        d={`M${x.toFixed(0)} 40l-90 130`}
                        className={styles.groundTick}
                      />
                    );
                  })}
                  <SideRider
                    tone={tone}
                    mass={system.mass}
                    rolled={state.distance}
                  />
                  <Arrow
                    x={620}
                    y={-900}
                    length={state.gravity * arrow}
                    tone="drive"
                  />
                  <Arrow
                    x={-640}
                    y={-1220}
                    length={-state.drag * arrow}
                    tone="resist"
                  />
                </g>
              </svg>
              <Readouts
                items={[
                  { label: "Speed", value: speedText(state.speed) },
                  { label: "Gravity", value: newtons(state.gravity) },
                  { label: "Air drag", value: newtons(state.drag) },
                  {
                    label: "Acceleration",
                    value: perSecond(state.acceleration),
                  },
                  { label: "Levels off at", value: speedText(top) },
                ]}
              />
            </Panel>
          );
        })}
      </Panels>
      <SpeedChart
        label={`Speed against time. After ${DESCENT_SECONDS} seconds the lighter system does ${speedText(runs[0]!.run.speed.at(-1)!)} and the heavier ${speedText(runs[1]!.run.speed.at(-1)!)}.`}
        lines={runs.map(({ tone, points }, index) => ({
          tone,
          points,
          now: [time, kmh(now[index]!.speed)],
        }))}
        maxX={DESCENT_SECONDS}
        unit="s"
        maxY={Math.max(Math.ceil((fastest + 4) / 20) * 20, 20)}
      />
      <p className={styles.result}>
        {Math.abs(lead) < 0.05
          ? "Side by side."
          : `The ${lead > 0 ? "heavier" : "lighter"} system is ${Math.abs(lead).toFixed(1)} m ahead.`}
      </p>
      <Settings>
        {runs.map(({ tone, name, system }, index) => (
          <Setting
            key={`${tone}-mass`}
            label={`${name} mass`}
            min={60}
            max={130}
            value={system.mass}
            valueText={`${system.mass} kg`}
            onChange={(value) => setMasses(changeMass(masses, index, value))}
          />
        ))}
        {runs.map(({ tone, name, system }, index) => (
          <Setting
            key={`${tone}-area`}
            label={`${name} CdA`}
            min={0.3}
            max={0.8}
            step={0.01}
            value={system.dragArea}
            valueText={`${system.dragArea.toFixed(2)} m²`}
            onChange={(value) =>
              setAreas(index === 0 ? [value, areas[1]] : [areas[0], value])
            }
          />
        ))}
        <Setting
          label="Slope"
          min={5}
          max={40}
          value={grade}
          valueText={`${grade}%`}
          onChange={setGrade}
        />
      </Settings>
    </Figure>
  );
}

export function MomentumBars() {
  const [speed, setSpeed] = useState(60);
  const [masses, setMasses] = useState<[number, number]>([LIGHTER, HEAVIER]);
  const values = masses.map((mass) => momentum(mass, metresPerSecond(speed)));
  // The scale is fixed, so the bars grow with speed as well as with mass.
  const largest = momentum(130, metresPerSecond(80));
  const more = values[1]! / values[0]! - 1;
  return (
    <Figure
      title="Momentum, p = mv"
      badge="CALCULATED"
      caption="Mass times speed, nothing else. Momentum says how much there is to change. How fast it changes depends on the forces."
    >
      <div className={styles.bars}>
        {examples.map(({ tone, name }, index) => (
          <Bar
            key={tone}
            label={`${name}, ${masses[index]} kg`}
            value={`${whole(values[index]!)} kg·m/s`}
            share={values[index]! / largest}
            tone={tone}
          />
        ))}
      </div>
      <p className={styles.result}>
        {`The heavier system carries ${percent(more)} more momentum, at any shared speed.`}
      </p>
      <Settings>
        <Setting
          label="Speed"
          min={10}
          max={80}
          value={speed}
          valueText={`${speed} km/h`}
          onChange={setSpeed}
        />
        {examples.map(({ tone, name }, index) => (
          <Setting
            key={tone}
            label={`${name} mass`}
            min={60}
            max={130}
            value={masses[index]!}
            valueText={`${masses[index]} kg`}
            onChange={(value) => setMasses(changeMass(masses, index, value))}
          />
        ))}
      </Settings>
    </Figure>
  );
}

const FLAT_LENGTH = 100;

/** When a run passes the end of the flat, or when it stops before it. */
function secondsTo(run: Roll, distance: number, seconds: number) {
  const index = run.distance.findIndex((value) => value >= distance);
  const stop = run.speed.findIndex((value) => value === 0);
  const last = index >= 0 ? index : stop >= 0 ? stop : run.speed.length - 1;
  return (last / (run.speed.length - 1)) * seconds;
}

export function Coasting() {
  const [entry, setEntry] = useState(60);
  const [losses, setLosses] = useState(3);
  const runs = useMemo(() => {
    const seconds = 60;
    const flat: Ground = { grade: 0, losses: losses / 100 };
    return examples.map(({ tone, name, mass }) => {
      const system: System = { mass, dragArea: DRAG_AREA };
      const run = roll(system, flat, metresPerSecond(entry), seconds);
      return {
        tone,
        name,
        system,
        flat,
        run,
        seconds: secondsTo(run, FLAT_LENGTH, seconds),
        after: speedAfter(run, FLAT_LENGTH),
        points: thin(
          run.distance.map(
            (distance, step) => [distance, kmh(run.speed[step]!)] as const,
          ),
        ).filter(([distance]) => distance <= FLAT_LENGTH + 3),
      };
    });
  }, [entry, losses]);
  const span = Math.max(...runs.map((run) => run.seconds)) + 0.4;
  const playback = usePlayback({ seconds: span, initial: 0.45 });
  const time = playback.value * span;
  const now = runs.map(({ system, flat, run }) => {
    const speed = sampleAt(run.speed, time);
    const state = forces(system, flat, speed);
    return {
      speed,
      distance: Math.min(sampleAt(run.distance, time), FLAT_LENGTH + 6),
      drag: state.drag / system.mass,
      rolling: state.rolling / system.mass,
    };
  });
  return (
    <Figure
      title="Coasting onto the flat"
      badge="SIMULATED"
      slider="Time"
      playback={playback}
      valueText={`${time.toFixed(1)} s`}
      caption="Calculated, not measured. Both enter level ground at the same speed with the same drag area, 0.51 m², and do not pedal or brake. Rolling and terrain losses are a share of the load on the wheels, so they slow both alike. On real, rough ground they change with tyres, suspension and riding. Bikes are drawn larger than life."
    >
      <Lanes
        label="Both bikes on the flat, the heavier one slightly ahead."
        length={FLAT_LENGTH}
        bikes={runs.map(({ tone, system }, index) => ({
          tone,
          mass: system.mass,
          at: now[index]!.distance,
        }))}
      />
      <SpeedChart
        label={`Speed against distance. After ${FLAT_LENGTH} metres the lighter system does ${speedText(runs[0]!.after)} and the heavier ${speedText(runs[1]!.after)}.`}
        lines={runs.map(({ tone, points }, index) => ({
          tone,
          points,
          now: [now[index]!.distance, kmh(now[index]!.speed)],
        }))}
        maxX={FLAT_LENGTH}
        unit="m"
        maxY={Math.ceil(entry / 20) * 20}
      />
      <Panels>
        {runs.map(({ tone, name, system, after }, index) => (
          <Panel key={tone} tone={tone} name={name} mass={system.mass}>
            <Readouts
              items={[
                { label: "Slowed by air", value: perSecond(now[index]!.drag) },
                {
                  label: "Slowed by the ground",
                  value: perSecond(now[index]!.rolling),
                },
                {
                  label: `After ${FLAT_LENGTH} m`,
                  value: after > 0 ? speedText(after) : "Stopped",
                },
              ]}
            />
          </Panel>
        ))}
      </Panels>
      <Settings>
        <Setting
          label="Entry speed"
          min={20}
          max={80}
          value={entry}
          valueText={`${entry} km/h`}
          onChange={setEntry}
        />
        <Setting
          label="Ground losses"
          min={1}
          max={10}
          step={0.5}
          value={losses}
          valueText={`${losses}%`}
          onChange={setLosses}
        />
      </Settings>
    </Figure>
  );
}

const FROM = metresPerSecond(60);
const TO = metresPerSecond(20);
const ENERGY_SCALE = kineticEnergy(HEAVIER, FROM) - kineticEnergy(HEAVIER, TO);
/** Time shown after the slower stop, at the speed reached. */
const AFTER_BRAKING = 0.7;

export function Braking() {
  const [limit, setLimit] = useState<Brakes["limit"]>("force");
  const [force, setForce] = useState(500);
  const [grip, setGrip] = useState(0.6);
  const brakes: Brakes = limit === "force" ? { limit, force } : { limit, grip };
  const stops = examples.map((example) => ({
    ...example,
    ...brake(example.mass, FROM, TO, brakes),
  }));
  const span = Math.max(...stops.map((stop) => stop.seconds)) + AFTER_BRAKING;
  const playback = usePlayback({ seconds: span * 1.6, initial: 0.6 });
  const time = playback.value * span;
  const length =
    Math.max(
      ...stops.map((stop) => stop.distance + TO * (span - stop.seconds)),
    ) + 1;
  const now = stops.map((stop) => {
    const braking = Math.min(time, stop.seconds);
    const speed = FROM - stop.deceleration * braking;
    const distance =
      ((FROM + speed) / 2) * braking + TO * Math.max(time - stop.seconds, 0);
    return {
      speed,
      distance,
      shed: kineticEnergy(stop.mass, FROM) - kineticEnergy(stop.mass, speed),
    };
  });
  return (
    <Figure
      title="From 60 to 20 km/h"
      badge="SIMULATED"
      slider="Time"
      playback={playback}
      valueText={`${time.toFixed(1)} s`}
      action={
        <SegmentedControl<Brakes["limit"]>
          label="What limits braking"
          options={[
            { value: "force", label: "Same braking force" },
            { value: "grip", label: "Limited by ideal grip" },
          ]}
          value={limit}
          onChange={setLimit}
        />
      }
      caption="Calculated, not measured, and shown slower than life. Level ground, steady braking, no air drag. Ideal grip lets each tyre pass on a force in proportion to its load. Real braking is also limited by the brakes, heat, the surface, the bike pitching forward and the rider. The line on each lane marks where 20 km/h is reached."
    >
      <Lanes
        label={`Both bikes braking. The lighter needs ${stops[0]!.distance.toFixed(1)} metres, the heavier ${stops[1]!.distance.toFixed(1)}.`}
        length={length}
        bikes={stops.map(({ tone, mass, distance }, index) => ({
          tone,
          mass,
          at: now[index]!.distance,
          trail: Math.min(now[index]!.distance, distance),
        }))}
        markers={stops.map(({ tone, distance }) => ({ tone, at: distance }))}
      />
      <Panels>
        {stops.map(
          ({ tone, name, mass, distance, energy, force: used }, index) => (
            <Panel key={tone} tone={tone} name={name} mass={mass}>
              <Bar
                label="Energy shed"
                value={`${(now[index]!.shed / 1000).toFixed(1)} kJ`}
                share={now[index]!.shed / ENERGY_SCALE}
                tone={tone}
              />
              <Readouts
                items={[
                  { label: "Speed", value: speedText(now[index]!.speed) },
                  {
                    label: "Braking distance",
                    value: `${distance.toFixed(1)} m`,
                  },
                  {
                    label: "Energy to shed",
                    value: `${(energy / 1000).toFixed(2)} kJ`,
                  },
                  { label: "Braking force", value: newtons(used) },
                ]}
              />
            </Panel>
          ),
        )}
      </Panels>
      <Settings>
        {limit === "force" ? (
          <Setting
            label="Braking force"
            min={250}
            max={700}
            step={10}
            value={force}
            valueText={`${force} N`}
            onChange={setForce}
          />
        ) : (
          <Setting
            label="Grip (μ)"
            min={0.3}
            max={0.8}
            step={0.05}
            value={grip}
            valueText={grip.toFixed(2)}
            onChange={setGrip}
          />
        )}
      </Settings>
    </Figure>
  );
}

import { useEffect, useState } from "react";
import type { FeatureCollection, Geometry } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlasUrl from "world-atlas/countries-110m.json?url";

type Shape = { id: string; name: string; d: string };
export type Atlas = {
  width: number;
  height: number;
  shapes: Shape[];
  /** All land merged into one outline, without country borders. */
  land: string;
};

const width = 960;
/** Antarctica (ISO 010) holds no riders and would take a fifth of the height. */
const hidden = new Set(["010"]);

let atlasPromise: Promise<Atlas> | null = null;

/**
 * The country shapes (Natural Earth 1:110m from `world-atlas`) projected once on Equal Earth: the
 * geometry and the projection code load only when the map is first shown.
 */
export function loadAtlas(): Promise<Atlas> {
  atlasPromise ??= Promise.all([
    fetch(atlasUrl).then((response) => {
      if (!response.ok) throw new Error(`World map: ${response.status}`);
      return response.json() as Promise<
        Topology<{ countries: GeometryCollection<{ name: string }> }>
      >;
    }),
    import("topojson-client"),
    import("d3-geo"),
  ])
    .then(([topology, { feature, merge }, { geoEqualEarth, geoPath }]) => {
      const all = feature(
        topology,
        topology.objects.countries,
      ) as FeatureCollection<Geometry, { name: string }>;
      const collection: FeatureCollection<Geometry, { name: string }> = {
        type: "FeatureCollection",
        features: all.features.filter(
          (item) => !hidden.has(String(item.id ?? "")),
        ),
      };
      const projection = geoEqualEarth().fitWidth(width, collection);
      const path = geoPath(projection);
      const [, [, bottom]] = path.bounds(collection);
      const merged = merge(
        topology,
        topology.objects.countries.geometries.filter(
          (item) => !hidden.has(String(item.id ?? "")),
        ) as Parameters<typeof merge>[1],
      );
      return {
        width,
        height: Math.ceil(bottom),
        land: path(merged) ?? "",
        shapes: collection.features.map((item, index) => ({
          id: String(item.id ?? `shape-${index}`),
          name: item.properties.name,
          d: path(item) ?? "",
        })),
      };
    })
    .catch((error: unknown) => {
      atlasPromise = null;
      throw error;
    });
  return atlasPromise;
}

/** The projected world shapes, loaded once and shared by every map on the page. */
export function useWorldAtlas(): { atlas: Atlas | null; failed: boolean } {
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadAtlas().then(
      (value) => {
        if (active) setAtlas(value);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  return { atlas, failed };
}

/**
 * The real places in the world. Positions are from OpenStreetMap, in game metres (east, south).
 * The game never announces them: a place gets its name, and its mark on the map, when someone flies up to it.
 */

export interface Place {
  name: string;
  /** One line shown under the name. */
  note: string;
  x: number;
  z: number;
  /** Compass direction to arrive from, in degrees, so the start is over open water or low ground. */
  from: number;
  /** How close to fly to find it, in metres. Without this it is on the map from the start. */
  reach?: number;
}

export const AIRPORT: Place = { name: "Ratnagiri Airport", note: "Coast Guard air station. Take off and land here.", x: 417, z: 2332, from: 223 };

export const PLACES: Place[] = [
  AIRPORT,
  { name: "Ratnadurg Fort", note: "Sea on three sides, and the Bhagwati temple inside", x: -5894, z: 4231, from: 300, reach: 900 },
  { name: "Thibaw Palace", note: "Where the last king of Burma lived in exile until 1916", x: -1489, z: 5690, from: 200, reach: 750 },
  { name: "Ratnagiri Lighthouse", note: "On the southern tip of the fort headland", x: -5648, z: 5182, from: 215, reach: 600 },
  { name: "Bhatye Beach", note: "The long straight beach south of the creek", x: -3317, z: 6667, from: 235, reach: 900 },
  { name: "Mandavi Beach", note: "The town beach, with its dark sand and jetty", x: -4408, z: 4950, from: 200, reach: 600 },
  { name: "Aare Ware Beach", note: "Twin beaches below the coast road", x: -4280, z: -2528, from: 250, reach: 900 },
  { name: "Ganpatipule", note: "The seaside Ganpati temple and its beach", x: -6137, z: -12166, from: 250, reach: 900 },
];

/** Once shown, a place's name comes up again only after the jet has been this many times its reach away. */
const AGAIN = 6;
/** Too high up, there is nothing to recognise. */
const CEILING = 900;

/** Watches for the moment a place comes into view close by. */
export function createFinder() {
  const shown = new Set<Place>();
  return {
    /** The place just found, if any. `heading` is in degrees, `height` in metres above the ground. */
    look(x: number, z: number, heading: number, height: number): Place | null {
      const turn = (heading * Math.PI) / 180;
      let best: Place | null = null;
      let nearest = Infinity;
      for (const place of PLACES) {
        if (!place.reach) continue;
        const dx = place.x - x;
        const dz = place.z - z;
        const gap = Math.hypot(dx, dz);
        if (gap > place.reach * AGAIN) shown.delete(place);
        // Ahead, within about 50 degrees, so the name comes up while the place is on the screen.
        const ahead = (dx * Math.sin(turn) - dz * Math.cos(turn)) / (gap || 1) > 0.64;
        if (gap < place.reach && gap < nearest && ahead && height < CEILING && !shown.has(place)) [best, nearest] = [place, gap];
      }
      if (best) shown.add(best);
      return best;
    },
  };
}

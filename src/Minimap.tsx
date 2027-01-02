import { useEffect, useState } from "react";
import { player } from "./atmosphere";
import type { Place } from "./world";

const edge = 70;

/** Top-down view: houses, which ones are left to visit, and where you are. North is up. */
export function Minimap({ places, visited }: { places: Place[]; visited: string[] }) {
  const [at, setAt] = useState({ x: 0, z: 0 });

  useEffect(() => {
    const id = setInterval(() => setAt((old) => (old.x === player.x && old.z === player.z ? old : { ...player })), 100);
    return () => clearInterval(id);
  }, []);

  return (
    <svg className="map" viewBox={`${-edge} ${-edge} ${edge * 2} ${edge * 2}`} role="img" aria-label={`Map of the island. ${places.length - visited.length} places left to visit.`}>
      <circle r="66" fill="#d8c28f" />
      <circle r="60" fill="#2f5d34" />
      {places.map((p) => (
        <g key={p.name}>
          <line x2={p.x} y2={p.z} stroke="#b8996a" strokeWidth="2" />
          <rect x={p.x - 3.5} y={p.z - 3.5} width="7" height="7" rx="1.5" fill={visited.includes(p.name) ? "#8a96a0" : `#${p.color.toString(16).padStart(6, "0")}`} />
        </g>
      ))}
      <circle cx={at.x} cy={at.z} r="4.5" fill="#ff4d4d" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

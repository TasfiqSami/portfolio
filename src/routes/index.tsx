import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { mood, setSound } from "../atmosphere";
import { seo, site } from "../data/site";
import type { Place, createWorld } from "../world";

export const Route = createFileRoute("/")({
  head: () =>
    seo("/", `${site.name}, software engineer and Minecraft network developer`,
      "Explore the open world portfolio of Tasfiq Ahmed, a software engineer and Minecraft network developer in Dhaka."),
  component: Game,
});

function Game() {
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<ReturnType<typeof createWorld> | null>(null);
  const [all, setAll] = useState<Place[]>([]);
  const [near, setNear] = useState<Place | null>(null);
  const [egg, setEgg] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sound, setOn] = useState(false);

  useEffect(() => {
    let gone = false;
    import("../world")
      .then((w) => {
        if (gone) return;
        world.current = w.createWorld(box.current!, setNear, () => setEgg(true));
        setAll(w.places);
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      world.current?.dispose();
      setSound(false);
    };
  }, []);

  return (
    <div className="game">
      <div ref={box} className="screen" />
      <div className="hud top">
        <h1>{site.name}</h1>
        <p>{egg ? "You have the Dragon Egg. You’re the EggHolder." : "Walk with WASD or arrows, or tap the ground. An egg is hidden out there."}</p>
        <p className="toggles">
          <button onClick={() => (mood.night = !mood.night)}>Day / night</button>
          <button aria-pressed={sound} onClick={() => { setSound(!sound); setOn(!sound); }}>{sound ? "Sound on" : "Sound off"}</button>
        </p>
        <nav aria-label="Skip the game">
          <Link to="/projects">Projects</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </div>
      {failed && <p className="hud info">The 3D world couldn’t load on this device. Use the links at the top.</p>}
      {near && (
        <div className="hud info" role="status">
          <h2>{near.name}</h2>
          <p>{near.text}</p>
          {near.link && <a className="button" href={near.link}>{near.link.startsWith("http") ? "View code" : "Open"}</a>}
        </div>
      )}
      <div className="hud travel" aria-label="Fast travel">
        {all.map((p) => (
          <button key={p.name} onClick={(e) => { world.current?.travel(p); e.currentTarget.blur(); }}>{p.name}</button>
        ))}
      </div>
    </div>
  );
}

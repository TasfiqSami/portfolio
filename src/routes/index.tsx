import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { mood, setSound } from "../atmosphere";
import { seo, site } from "../data/site";
import { Minimap } from "../Minimap";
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
  const [lite, setLite] = useState(false);
  const [loaded, setLoaded] = useState(0);
  const [visited, setVisited] = useState<string[]>([]);
  const done = all.length > 0 && visited.length === all.length;

  useEffect(() => {
    if (near) setVisited((v) => (v.includes(near.name) ? v : [...v, near.name]));
  }, [near]);

  useEffect(() => {
    let gone = false;
    setLite(mood.lite);
    Promise.all([import("../world"), import("three")])
      .then(([w, three]) => {
        if (gone) return;
        three.DefaultLoadingManager.onProgress = (_, done, total) => setLoaded((p) => Math.max(p, Math.round((done / total) * 100)));
        three.DefaultLoadingManager.onLoad = () => setLoaded(100);
        // never trap the visitor behind the loader if one file hangs
        setTimeout(() => setLoaded(100), 20000);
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
      <div ref={box} className="screen" role="img" aria-label="3D island. Each house is one of Tasfiq’s projects; the buttons below take you there." />
      {loaded < 100 && !failed && (
        <div className="loading">
          <p>Loading the island… {loaded}%</p>
          <progress value={loaded} max={100} aria-label="Loading" />
        </div>
      )}
      <div className="hud top">
        <h1>{site.name}</h1>
        <p>{egg ? "You have the Dragon Egg. You’re the EggHolder." : "Walk with WASD or arrows, or tap the ground. An egg is hidden out there."}</p>
        {all.length > 0 && (
          <p role="status">
            {done ? <>Quest complete: you’ve seen everything. <a href={`mailto:${site.email}`}>Now say hi</a></> : `Quest: visit every house (${visited.length}/${all.length})`}
          </p>
        )}
        <p className="toggles">
          <button onClick={() => (mood.night = !mood.night)}>Day / night</button>
          <button aria-pressed={sound} onClick={() => { setSound(!sound); setOn(!sound); }}>{sound ? "Sound on" : "Sound off"}</button>
          <button aria-pressed={lite} onClick={() => { mood.lite = !lite; setLite(!lite); }}>{lite ? "Light graphics" : "Full graphics"}</button>
        </p>
        <nav aria-label="Skip the game">
          <Link to="/projects">Projects</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </div>
      {all.length > 0 && <Minimap places={all} visited={visited} />}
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
          <button key={p.name} onClick={(e) => { world.current?.travel(p); e.currentTarget.blur(); }}>{visited.includes(p.name) ? "✓ " : ""}{p.name}</button>
        ))}
      </div>
    </div>
  );
}

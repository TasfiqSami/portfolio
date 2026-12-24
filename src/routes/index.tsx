import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { groups, projects, seo, site } from "../data/site";
import css from "../status.css?url";

export const Route = createFileRoute("/")({
  head: () => {
    const h = seo("/", `${site.name}, software engineer and Minecraft network developer`,
      "Tasfiq Ahmed is a software engineer in Dhaka who builds web platforms, Minecraft networks and the SYXLOR projects.");
    return { ...h, links: [...h.links, { rel: "stylesheet", href: css }] };
  },
  component: Status,
});

const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
const uptime = [
  ["Minecraft development", 2020],
  ["Software development", 2021],
  ["System administration", 2021],
] as const;

const secrets = [
  "EggHolder turns a normal End fight into a server-wide hunt for whoever holds the egg.",
  "FriendShield runs on the client, so your friends are safe from you on any server.",
  "Hotbar Heads puts your own face above the XP bar. No server install needed.",
  "Syxlor MD Viewer keeps its notes in a local SQLite database.",
];
const spots = [[86, 24], [6, 62], [90, 74], [12, 30]];

type Repo = { full_name: string; html_url: string; pushed_at: string };
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Status() {
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [found, setFound] = useState(0);

  useEffect(() => {
    fetch("https://api.github.com/users/TasfiqSami/repos?sort=pushed&per_page=100")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRepos)
      .catch(() => setRepos([]));
  }, []);

  const pushed = (link: string) => repos?.find((r) => r.html_url.toLowerCase() === link.toLowerCase())?.pushed_at;

  return (
    <div className="status">
      <p className="who">{site.name}, software engineer in Dhaka</p>
      <h1>All systems building.</h1>
      <div className="banner card">
        <i className="dot" />
        <div>
          <strong>Open to work</strong>
          <p>Web platforms, backends, Minecraft networks and the servers under them.</p>
        </div>
        <a className="button magnet" href={`mailto:${site.email}`}>Open a ticket</a>
      </div>

      <h2>Uptime</h2>
      {uptime.map(([name, since]) => (
        <div className="uptime" key={name}>
          <p><b>{name}</b><span>since {since}</span></p>
          <div>{years.map((y) => <i key={y} className={y >= since ? "up" : ""} title={String(y)} />)}</div>
        </div>
      ))}
      <p className="axis"><span>{years[0]}</span><span>{years[years.length - 1]}</span></p>

      <h2>Services</h2>
      {groups.map((g) => (
        <section className="panel" key={g}>
          <h3>{g}</h3>
          {projects.filter((p) => p.group === g).map((p) => {
            const at = pushed(p.link);
            return (
              <details key={p.title}>
                <summary>
                  <i className={p.link ? "dot" : "dot off"} />
                  <b>{p.title}</b>
                  <span>{at ? `updated ${day(at)}` : p.link ? "public code" : "private code"}</span>
                </summary>
                <p>{p.description}</p>
                <p><small>{p.stack}</small> {p.link && <a href={p.link}>View code ↗</a>}</p>
              </details>
            );
          })}
        </section>
      ))}

      {repos && repos.length > 0 && (
        <>
          <h2>Latest pushes</h2>
          <ul className="log">
            {repos.slice(0, 5).map((r) => (
              <li key={r.full_name}><time>{day(r.pushed_at)}</time><a href={r.html_url}>{r.full_name}</a></li>
            ))}
          </ul>
        </>
      )}
      <p><Link to="/about">Full experience and skills</Link></p>

      {found < secrets.length && (
        <button
          className="egg"
          style={{ left: `${spots[found][0]}%`, top: `${spots[found][1]}%` }}
          aria-label="Dragon egg"
          onClick={() => setFound(found + 1)}
        />
      )}
      <p className={`toast glass${found ? " show" : ""}`} role="status">
        {found > 0 && <><b>Egg {found}/{secrets.length}</b> {secrets[found - 1]}{found === secrets.length && " You’re the EggHolder now."}</>}
      </p>
    </div>
  );
}

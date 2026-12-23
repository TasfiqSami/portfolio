import { Link, createFileRoute } from "@tanstack/react-router";
import { projects, resume, seo, site } from "../data/site";

export const Route = createFileRoute("/")({
  head: () =>
    seo("/", `${site.name}, software engineer and Minecraft network developer`,
      "Tasfiq Ahmed is a software engineer in Dhaka who builds web apps, backend systems and Minecraft networks."),
  component: Home,
});

function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <h1>I build web backends and Minecraft networks.</h1>
          <p className="lead">
            I’m {site.name}, a software engineer in Dhaka. I write the code and run the Linux servers it lives on.
          </p>
          <p className="actions">
            <a className="button" href={`mailto:${site.email}`}>Email me</a>
            <Link to="/projects">See my work</Link>
            {resume && <a href={resume} download>Download CV</a>}
          </p>
        </div>
        <figure className="card">
          <ol className="net">
            <li>Players</li>
            <li>Velocity proxy</li>
            <li>
              <ul>
                <li>Lobby</li>
                <li>PvP</li>
                <li>Survival</li>
              </ul>
            </li>
            <li>Database</li>
          </ol>
          <figcaption>A typical network layout: one proxy in front of several Paper servers.</figcaption>
        </figure>
      </section>
      <div className="ticker" aria-hidden="true">
        <div>{[0, 1].map((n) => <span key={n}>Java · Paper · Velocity · TypeScript · Next.js · PostgreSQL · Linux · </span>)}</div>
      </div>
      <section>
        <h2>Recent work</h2>
        <ul className="rows bento">
          {projects.slice(0, 3).map((p) => (
            <li className="card" key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
              <small>{p.stack.join(", ")}</small>
            </li>
          ))}
        </ul>
        <p><Link to="/projects">All projects</Link></p>
      </section>
    </>
  );
}

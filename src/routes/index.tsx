import { Link, createFileRoute } from "@tanstack/react-router";
import { resume, seo, site } from "../data/site";
import { Work } from "../Work";

export const Route = createFileRoute("/")({
  head: () =>
    seo("/", `${site.name}, software engineer and Minecraft network developer`,
      "Tasfiq Ahmed is a software engineer in Dhaka who builds web platforms, Minecraft networks and the SYXLOR projects."),
  component: Home,
});

function Home() {
  return (
    <>
      <section className="hero me">
        <p className="tag">Dhaka, Bangladesh</p>
        <h1>Tasfiq Ahmed</h1>
        <p className="roles">
          <span>Software engineer</span>
          <span>Minecraft network developer</span>
          <span>System administrator</span>
        </p>
        <p className="lead">
          I take a product from the first idea to a running server: the interface, the backend, the plugins and the Linux box underneath. My own projects ship under SYXLOR.
        </p>
        <p className="actions">
          <a className="button magnet" href={`mailto:${site.email}`}>Work with me</a>
          <Link to="/projects">See what I’ve built</Link>
          <a href="https://syxlor.xyz">syxlor.xyz ↗</a>
          {resume && <a href={resume} download>Download CV</a>}
        </p>
      </section>
      <div className="ticker" aria-hidden="true">
        <div>{[0, 1].map((n) => <span key={n}>Java · Paper · Velocity · TypeScript · React · Node.js · PostgreSQL · Linux · </span>)}</div>
      </div>
      <Work />
    </>
  );
}

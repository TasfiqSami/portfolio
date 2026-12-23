import { createFileRoute } from "@tanstack/react-router";
import { projects, seo } from "../data/site";

export const Route = createFileRoute("/projects")({
  head: () =>
    seo("/projects", "Projects by Tasfiq Ahmed",
      "Minecraft networks, web platforms, backend APIs and server tooling built by Tasfiq Ahmed."),
  component: () => (
    <>
      <h1>Work</h1>
      <ul className="rows bento">
        {projects.map((p) => (
          <li className="card" key={p.title}>
            <h2>{p.title}</h2>
            <p>{p.description}</p>
            <small>{p.category}: {p.stack.join(", ")}</small>
          </li>
        ))}
      </ul>
    </>
  ),
});

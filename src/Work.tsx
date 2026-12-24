import { groups, projects } from "./data/site";

export function Work() {
  return groups.map((g) => (
    <section key={g}>
      <h2>{g}</h2>
      <ul className="rows bento">
        {projects.filter((p) => p.group === g).map((p) => (
          <li className="card" key={p.title}>
            <h3>{p.title}</h3>
            <p>{p.description}</p>
            <small>{p.stack}</small>
            {p.link && <a className="go" href={p.link} aria-label={`${p.title} on GitHub`}>Code ↗</a>}
          </li>
        ))}
      </ul>
    </section>
  ));
}

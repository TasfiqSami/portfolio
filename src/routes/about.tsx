import { createFileRoute } from "@tanstack/react-router";
import { experience, seo, site, skillCategories } from "../data/site";

const faq = [
  ["Who is Tasfiq Ahmed?", "A software engineer and Minecraft network developer based in Dhaka, Bangladesh."],
  ["What does he build?", "Web applications, REST APIs, backend systems, and Java plugins for Paper and Velocity."],
  ["How can I hire him?", `Email ${site.email}.`],
];

export const Route = createFileRoute("/about")({
  head: () =>
    seo("/about", "About Tasfiq Ahmed: experience and skills",
      "Experience and skills of Tasfiq Ahmed: Java, TypeScript, Node.js, PostgreSQL, Linux, Paper and Velocity."),
  component: () => (
    <>
      <h1>About</h1>
      <p className="lead">
        I started with Minecraft plugins in 2020. Since then I’ve also built web apps and looked after production servers.
      </p>
      <h2>Experience</h2>
      <ul className="rows">
        {experience.map((e) => (
          <li className="card" key={e.role}>
            <h3>{e.role}</h3>
            <small>{e.company}, {e.period.replace("—", "to").toLowerCase()}</small>
            <ul>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </li>
        ))}
      </ul>
      <h2>Skills</h2>
      <dl>
        {skillCategories.map((c) => (
          <div key={c.id}>
            <dt>{c.label}</dt>
            <dd>{c.skills.map((s) => s.name).join(", ")}</dd>
          </div>
        ))}
      </dl>
      <h2>Common questions</h2>
      {faq.map(([q, a]) => (
        <div key={q}>
          <h3>{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </>
  ),
});

import { createFileRoute } from "@tanstack/react-router";
import { seo } from "../data/site";
import { Work } from "../Work";

export const Route = createFileRoute("/projects")({
  head: () =>
    seo("/projects", "Projects by Tasfiq Ahmed",
      "SYXLOR apps, Minecraft plugins and mods, and community networks built by Tasfiq Ahmed."),
  component: () => (
    <>
      <h1>Things I’ve built</h1>
      <Work />
    </>
  ),
});

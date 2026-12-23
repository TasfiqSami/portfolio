import { createFileRoute } from "@tanstack/react-router";
import { seo, site } from "../data/site";

export const Route = createFileRoute("/contact")({
  head: () => seo("/contact", "Contact Tasfiq Ahmed", "Email or call Tasfiq Ahmed about freelance or full-time work."),
  component: () => (
    <>
      <h1>Contact</h1>
      <p className="lead">I’m open to freelance and full-time work. Tell me what you’re building.</p>
      <p className="big"><a href={`mailto:${site.email}`}>{site.email}</a></p>
      <p className="big"><a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`}>{site.phone}</a></p>
    </>
  ),
});

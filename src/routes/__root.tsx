import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { nav, site, skillCategories, url } from "../data/site";
import css from "../styles.css?url";

const ld = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${url}/#person`,
      name: site.name,
      url,
      jobTitle: site.title,
      email: site.email,
      sameAs: [site.github, site.linkedin, "https://syxlor.xyz"],
      address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
      knowsAbout: skillCategories.flatMap((c) => c.skills.map((s) => s.name)),
    },
    { "@type": "WebSite", url, name: site.name, about: { "@id": `${url}/#person` } },
  ],
};

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: site.name },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: css },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }],
  }),
  shellComponent: ({ children }) => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  ),
  component: () => (
    <div className="wrap">
      <header>
        <Link to="/">← Back to the world</Link>
        <nav aria-label="Main">
          {nav.map((n) => (
            <Link key={n.to} to={n.to}>{n.label}</Link>
          ))}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  ),
  notFoundComponent: () => (
    <>
      <h1>Page not found</h1>
      <p><Link to="/">Go to the home page</Link></p>
    </>
  ),
});

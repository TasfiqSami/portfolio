import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { Effects, Footer, Nav, fxHref } from "../Chrome";
import { site, skillCategories, url } from "../data/site";
import { Motion } from "../Motion";
import theme from "../theme.css?url";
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
      { rel: "stylesheet", href: fxHref },
      { rel: "stylesheet", href: theme },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=Sora:wght@600;800&family=JetBrains+Mono:wght@400;600&family=Instrument+Sans:wght@400;600&display=swap",
      },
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
      <Motion />
      <a className="skip" href="#main">Skip to content</a>
      <Effects />
      <Nav />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </div>
  ),
  notFoundComponent: () => (
    <>
      <h1>Page not found</h1>
      <p><Link to="/">Go to the home page</Link></p>
    </>
  ),
});

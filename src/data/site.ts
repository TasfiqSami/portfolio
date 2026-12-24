export const site = {
  name: "Tasfiq Ahmed",
  initials: "TA",
  title: "Software Engineer & Minecraft Network Developer",
  tagline:
    "I build scalable web applications, powerful backend systems, and high-performance Minecraft networks with modern technologies.",
  email: "contact@tasfiqahmed.com",
  phone: "+880 1632-566353",
  location: "Dhaka, Bangladesh",
  website: "tasfiqahmed.com",
  github: "https://github.com/TasfiqSami",
  linkedin: "https://linkedin.com/in/tasfiqahmed",
};

export type SkillLevel = "Intermediate" | "Advanced" | "Expert";

export const skillCategories: {
  id: string;
  label: string;
  skills: { name: string; level: SkillLevel }[];
}[] = [
  {
    id: "languages",
    label: "Languages",
    skills: [
      { name: "Java", level: "Advanced" },
      { name: "TypeScript", level: "Advanced" },
      { name: "JavaScript", level: "Advanced" },
      { name: "Python", level: "Intermediate" },
      { name: "PHP", level: "Intermediate" },
      { name: "SQL", level: "Advanced" },
    ],
  },
  {
    id: "frontend",
    label: "Frontend",
    skills: [
      { name: "Next.js", level: "Advanced" },
      { name: "React", level: "Advanced" },
      { name: "Tailwind CSS", level: "Advanced" },
      { name: "HTML5 / CSS3", level: "Expert" },
    ],
  },
  {
    id: "backend",
    label: "Backend",
    skills: [
      { name: "Node.js", level: "Advanced" },
      { name: "REST APIs", level: "Advanced" },
      { name: "Prisma ORM", level: "Advanced" },
      { name: "Authentication", level: "Advanced" },
    ],
  },
  {
    id: "database",
    label: "Database",
    skills: [
      { name: "PostgreSQL", level: "Advanced" },
      { name: "MySQL", level: "Advanced" },
      { name: "Database Design", level: "Advanced" },
    ],
  },
  {
    id: "devops",
    label: "Cloud & DevOps",
    skills: [
      { name: "Linux", level: "Advanced" },
      { name: "VPS / CloudPanel", level: "Advanced" },
      { name: "Vercel", level: "Advanced" },
      { name: "Nginx", level: "Advanced" },
      { name: "Docker", level: "Intermediate" },
      { name: "CI/CD", level: "Intermediate" },
    ],
  },
  {
    id: "minecraft",
    label: "Minecraft",
    skills: [
      { name: "PaperMC", level: "Advanced" },
      { name: "Velocity", level: "Advanced" },
      { name: "PacketEvents", level: "Advanced" },
      { name: "LuckPerms", level: "Expert" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    skills: [
      { name: "Git & GitHub", level: "Expert" },
      { name: "Maven", level: "Advanced" },
      { name: "IntelliJ IDEA", level: "Advanced" },
      { name: "VS Code", level: "Advanced" },
    ],
  },
];

export const experience = [
  {
    role: "Software Developer & System Administrator",
    company: "Freelance / Self-Employed",
    period: "2021 — Present",
    points: [
      "Design and ship custom web apps, backend systems, and REST APIs across a range of client and personal projects.",
      "Operate Linux VPS fleets: domains, SSL, deployment pipelines, monitoring, and hardening.",
      "Integrate payment gateways, authentication, and automated workflows for production platforms.",
    ],
  },
  {
    role: "Minecraft Network Developer",
    company: "Independent Networks",
    period: "2020 — Present",
    points: [
      "Build advanced Java plugins on Paper and Velocity for large-scale multiplayer networks.",
      "Ship ranks, PvP, anti-cheat and economy systems on top of PacketEvents and LuckPerms.",
      "Engineer proxy topology, database schemas, and performance tuning for busy servers.",
    ],
  },
  {
    role: "Web Developer",
    company: "Freelance",
    period: "2021 — Present",
    points: [
      "Craft modern responsive interfaces with Next.js, React, and Tailwind CSS.",
      "Design REST APIs, model relational data, and deploy on cloud infrastructure.",
      "Implement authentication, role-based access, and secure user flows end to end.",
    ],
  },
  {
    role: "System Administrator",
    company: "Independent",
    period: "2020 — Present",
    points: [
      "Provision and maintain Linux and Windows servers — configuration, monitoring, security.",
      "Configure Nginx, Apache, DNS, firewalls, and backup + recovery strategies.",
      "Automate deployments, scheduled tasks, and observability across environments.",
    ],
  },
];

export const groups = ["SYXLOR", "Plugins and mods", "Communities"] as const;

export const projects: { group: (typeof groups)[number]; title: string; description: string; stack: string; link: string }[] = [
  { group: "SYXLOR", title: "Syxlor Deen", description: "A Quran and Islamic learning app with reading, audio, study tools and prayer times.", stack: "React, Vite, Express", link: "https://github.com/TasfiqSami/syxlor-deen" },
  { group: "SYXLOR", title: "Syxlor MD Viewer", description: "A private Markdown workspace with autosave, folders, revision history and exports.", stack: "TypeScript, Node.js, SQLite", link: "https://github.com/TasfiqSami/advanced-mdviewer" },
  { group: "SYXLOR", title: "FriendShield", description: "A client-side Fabric mod that stops you hitting your friends by accident.", stack: "Java, Fabric", link: "https://github.com/Syxlor/FriendShield" },
  { group: "Plugins and mods", title: "EggHolder", description: "A Paper event where one player carries the Dragon Egg and everyone else hunts them.", stack: "Java, Paper", link: "https://github.com/TasfiqSami/EggHolder" },
  { group: "Plugins and mods", title: "RenderfrostCore", description: "Permissions, punishments, chat filtering and a Discord bot in one SMP plugin.", stack: "Java, Paper", link: "https://github.com/TasfiqSami/RenderfrostCore" },
  { group: "Plugins and mods", title: "Hotbar Heads", description: "A HUD mod that shows your skin head and name above the XP level.", stack: "Java, Fabric", link: "https://github.com/TasfiqSami/Hotbar-Heads" },
  { group: "Communities", title: "TimeCatchers Network", description: "Custom plugins, economies, PvP and event systems for a Minecraft network.", stack: "Paper, Velocity, LuckPerms", link: "https://github.com/TasfiqSami/timecatchers" },
  { group: "Communities", title: "DreamPlayz", description: "Website and server systems for the DreamPlayz community.", stack: "PHP, Java", link: "" },
];

export const nav = [
  { to: "/projects", label: "Work" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export const url = "https://tasfiqahmed.com";

/** Put resume.pdf in /public and set this to "/resume.pdf" to show the CV link. */
export const resume = "";

export const seo = (path: string, title: string, description: string) => ({
  meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url + path },
  ],
  links: [{ rel: "canonical", href: url + path }],
});

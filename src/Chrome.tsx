import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { nav, site } from "./data/site";
import fx from "./fx.css?url";

export const fxHref = fx;
const links = [{ to: "/", label: "Home" }, ...nav] as const;

export function Nav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const list = useRef<HTMLElement>(null);
  const [pill, setPill] = useState({ x: 0, w: 0 });
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const place = () => {
      const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : { x: 0, w: 0 });
    };
    place();
    document.fonts.ready.then(place);
    window.addEventListener("resize", place);
    setOpen(false);
    return () => window.removeEventListener("resize", place);
  }, [path, small]);

  useEffect(() => {
    const onScroll = () => {
      setSmall(window.scrollY > 60);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty("--p", String(max ? window.scrollY / max : 0));
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [path]);

  return (
    <header className={`bar${small ? " small" : ""}${open ? " open" : ""}`}>
      <div className="pill glass">
        <Link to="/" className="logo" aria-label={`${site.name}, home`}>
          <b>{site.initials}</b>
          <span>{site.name}</span>
        </Link>
        <nav aria-label="Main" ref={list}>
          <i style={{ translate: `${pill.x}px`, width: pill.w }} />
          {links.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: true }}>{n.label}</Link>
          ))}
        </nav>
        <a className="hi magnet" href={`mailto:${site.email}`}>Say hi ↗</a>
        <button className="burger" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><s /><s /></button>
        <em />
      </div>
    </header>
  );
}

export function Footer() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <footer>
      <div className="cta glass card">
        <h2>Have something to build?</h2>
        <p>Tell me about your web app, backend or Minecraft network.</p>
        <a className="button magnet" href={`mailto:${site.email}`}>{site.email}</a>
      </div>
      <div className="foot">
        <span>{site.location}{time && `, ${time}`}</span>
        <nav aria-label="Footer">
          <a href={site.github}>GitHub</a>
          <a href={site.linkedin}>LinkedIn</a>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top ↑</button>
        </nav>
      </div>
      <p className="giant" aria-hidden="true">{site.name}</p>
    </footer>
  );
}

/** Intro screen, drifting network backdrop, magnetic buttons and card tilt. */
export function Effects() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const mouse = { x: -999, y: -999 };
    let dots: number[][] = [];
    let frame = 0;
    const size = () => {
      c.width = innerWidth;
      c.height = innerHeight;
      dots = Array.from({ length: Math.min(80, innerWidth / 16) }, () => [
        Math.random() * c.width, Math.random() * c.height, Math.random() * 0.4 - 0.2, Math.random() * 0.4 - 0.2,
      ]);
    };
    const line = (x1: number, y1: number, x2: number, y2: number, reach: number) => {
      const d = Math.hypot(x1 - x2, y1 - y2);
      if (d > reach) return;
      g.strokeStyle = `rgba(77,255,166,${0.28 * (1 - d / reach)})`;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    };
    const draw = () => {
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = "rgba(77,255,166,.5)";
      dots.forEach((a, i) => {
        a[0] = (a[0] + a[2] + c.width) % c.width;
        a[1] = (a[1] + a[3] + c.height) % c.height;
        g.fillRect(a[0] - 1.5, a[1] - 1.5, 3, 3);
        for (const b of dots.slice(i + 1)) line(a[0], a[1], b[0], b[1], 120);
        line(a[0], a[1], mouse.x, mouse.y, 200);
      });
      frame = requestAnimationFrame(draw);
    };
    let held: HTMLElement | null = null;
    let tilted: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (e.pointerType !== "mouse") return;
      const t = e.target as Element;
      const m = t.closest<HTMLElement>(".magnet");
      if (held && held !== m) held.style.translate = "";
      held = m;
      if (m) {
        const r = m.getBoundingClientRect();
        m.style.translate = `${(e.clientX - r.x - r.width / 2) * 0.2}px ${(e.clientY - r.y - r.height / 2) * 0.3}px`;
      }
      const card = t.closest<HTMLElement>(".card");
      if (tilted && tilted !== card) tilted.style.rotate = "";
      tilted = card;
      if (card) {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.x) / r.width - 0.5;
        const y = (e.clientY - r.y) / r.height - 0.5;
        card.style.rotate = `${-y} ${x} 0 ${Math.hypot(x, y) * 5}deg`;
      }
    };
    size();
    draw();
    addEventListener("resize", size);
    addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", size);
      removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <>
      <div className="intro" aria-hidden="true"><span>{site.name}</span><i /></div>
      <canvas ref={canvas} className="net-bg" aria-hidden="true" />
    </>
  );
}

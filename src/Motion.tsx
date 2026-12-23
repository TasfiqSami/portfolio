import { useGSAP } from "@gsap/react";
import { useRouterState } from "@tanstack/react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { useEffect, useRef } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
let intro = 1.3;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Motion() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (calm()) return;
    const lenis = new Lenis();
    const tick = (t: number) => lenis.raf(t * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const x = gsap.quickTo(dot.current, "x", { duration: 0.35 });
    const y = gsap.quickTo(dot.current, "y", { duration: 0.35 });
    const move = (e: PointerEvent) => {
      dot.current!.style.opacity = "1";
      x(e.clientX);
      y(e.clientY);
      const t = e.target as Element;
      dot.current?.classList.toggle("on", !!t.closest("a"));
      const card = t.closest<HTMLElement>(".card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useGSAP(
    () => {
      if (calm()) return;
      const h1 = document.querySelector("main h1");
      if (h1) {
        const split = SplitText.create(h1, { type: "words", mask: "words" });
        gsap.from(split.words, { yPercent: 110, duration: 1, delay: intro, stagger: 0.07, ease: "power4.out" });
      }
      gsap.utils.toArray<HTMLElement>(".card, main h2").forEach((el) =>
        gsap.from(el, { y: 48, autoAlpha: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }),
      );
      gsap.from(".net li", { scale: 0.6, autoAlpha: 0, stagger: 0.1, delay: intro + 0.3, ease: "back.out(2)" });
      intro = 0;
    },
    { dependencies: [path], revertOnUpdate: true },
  );

  return <div ref={dot} className="cursor" aria-hidden="true" />;
}

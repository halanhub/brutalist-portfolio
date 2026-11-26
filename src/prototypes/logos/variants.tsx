import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP, ease, mq } from "@/lib/gsap";
import { logos, type Logo } from "./logos";

const LogoSvg = ({ logo, className = "" }: { logo: Logo; className?: string }) => (
  <span className={`proto-logo ${className}`} role="img" aria-label={logo.name} dangerouslySetInnerHTML={{ __html: logo.svg }} />
);

/* ------------------------------------------------------------------
   1. Trace — motion story: every glyph is drawn as an outline in its
   own brand colour, then the fill lands. One logo after another.
------------------------------------------------------------------- */
export const Trace = () => {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    root.current?.querySelectorAll<HTMLElement>(".proto-logo").forEach((logoEl, li) => {
      logoEl.querySelectorAll("path").forEach((p, pi) => {
        p.setAttribute("pathLength", "1");
        p.setAttribute("vector-effect", "non-scaling-stroke");
        p.style.setProperty("--stroke", p.getAttribute("fill") ?? "currentColor");
        p.style.setProperty("--delay", `${li * 140 + pi * 18}ms`);
      });
    });
  }, []);
  return (
    <div ref={root} className="v-trace grid grid-cols-2 border-t hairline sm:grid-cols-3 lg:grid-cols-5">
      {logos.map((l) => (
        <div key={l.slug} className="flex h-36 items-center justify-center border-b border-r hairline px-6 lg:h-44">
          <LogoSvg logo={l} className="h-9 lg:h-11" />
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------
   2. Ticker — two full-colour bands drifting in opposite directions.
   Scroll velocity speeds and skews them (same feel as the Toolkit band);
   hovering eases them down to a crawl instead of stopping dead.
------------------------------------------------------------------- */
const TickerRow = ({ items, hidden }: { items: Logo[]; hidden?: boolean }) => (
  <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
    {items.map((l) => (
      <li key={l.slug} className="flex items-center">
        <LogoSvg logo={l} className="v-ticker-logo mx-8 h-9 lg:mx-14 lg:h-14" />
        <span aria-hidden="true" className="label text-arc">/</span>
      </li>
    ))}
  </ul>
);

const reversed = [...logos].reverse();

export const Ticker = () => {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(mq.motion, () => {
        const a = gsap.to("[data-band='a']", { xPercent: -50, ease: "none", duration: 34, repeat: -1 });
        const b = gsap.fromTo("[data-band='b']", { xPercent: -50 }, { xPercent: 0, ease: "none", duration: 40, repeat: -1 });
        const loops = [a, b];
        const skew = gsap.quickTo("[data-band]", "skewX", { duration: 0.5, ease: ease.soft });
        let hovering = false;
        const setSpeed = (s: number, d = 0.6) => loops.forEach((l) => gsap.to(l, { timeScale: s, duration: d, ease: ease.soft, overwrite: true }));

        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const v = self.getVelocity();
            if (!hovering) setSpeed(gsap.utils.clamp(1, 5, Math.abs(v) / 300), 0.3);
            skew(gsap.utils.clamp(-6, 6, v / -250));
          },
          onToggle: (self) => loops.forEach((l) => (self.isActive ? l.play() : l.pause())),
        });
        const settle = () => {
          skew(0);
          if (!hovering) setSpeed(1, 1.2);
        };
        ScrollTrigger.addEventListener("scrollEnd", settle);

        const el = root.current!;
        const fine = window.matchMedia(mq.finePointer).matches;
        const enter = () => ((hovering = true), setSpeed(0.15));
        const leave = () => ((hovering = false), setSpeed(1));
        if (fine) {
          el.addEventListener("pointerenter", enter);
          el.addEventListener("pointerleave", leave);
        }
        return () => {
          st.kill();
          ScrollTrigger.removeEventListener("scrollEnd", settle);
          el.removeEventListener("pointerenter", enter);
          el.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );
  return (
    <div ref={root} className="v-ticker">
      <div className="overflow-hidden border-y hairline py-8 lg:py-10">
        <div data-band="a" className="flex w-max">
          <TickerRow items={logos} />
          <TickerRow items={logos} hidden />
        </div>
      </div>
      <div className="overflow-hidden border-b hairline py-8 lg:py-10">
        <div data-band="b" className="flex w-max">
          <TickerRow items={reversed} hidden />
          <TickerRow items={reversed} hidden />
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------
   3. Index — a short list beside one big stage. The stage cycles on
   its own (arc progress bar on the active row); hover, focus or tap a
   row to take over. Glyphs rise out of the mask on every change.
------------------------------------------------------------------- */
const CYCLE_MS = 2800;

const StageLogo = ({ logo }: { logo: Logo }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    [...svg.querySelectorAll("path")]
      .map((p) => ({ p, x: p.getBBox().x }))
      .sort((a, b) => a.x - b.x)
      .forEach(({ p }, i) => p.style.setProperty("--delay", `${i * 22}ms`));
  }, []);
  return (
    <span ref={ref} className="contents">
      <LogoSvg logo={logo} className="v-stage-logo h-16 sm:h-24 lg:h-32" />
    </span>
  );
};

export const Index = () => {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const reduce = typeof window !== "undefined" && window.matchMedia(mq.reduce).matches;
  const cycling = !held && !reduce;

  useEffect(() => {
    if (!cycling) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % logos.length), CYCLE_MS);
    return () => window.clearTimeout(t);
  }, [active, cycling]);

  const l = logos[active];
  return (
    <div
      className="v-index grid border-t hairline lg:grid-cols-12"
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHeld(false)}
    >
      <div className="relative order-first flex min-h-[15rem] items-center justify-center border-b hairline px-6 sm:min-h-[20rem] lg:order-last lg:col-span-7 lg:min-h-[26rem] lg:border-b-0 lg:border-l">
        <StageLogo key={active} logo={l} />
        <span className="label absolute bottom-5 left-5 text-mute tabular-nums">
          {String(active + 1).padStart(2, "0")} / {String(logos.length).padStart(2, "0")}
        </span>
        <span key={`k${active}`} className="v-stage-kicker label absolute bottom-5 right-5 text-mute">{l.kicker}</span>
      </div>

      <ol className="lg:col-span-5">
        {logos.map((item, i) => {
          const on = i === active;
          return (
            <li key={item.slug} className="border-b hairline">
              <button
                type="button"
                aria-pressed={on}
                onPointerEnter={(e) => e.pointerType === "mouse" && (setHeld(true), setActive(i))}
                onFocus={() => (setHeld(true), setActive(i))}
                onClick={() => (setHeld(true), setActive(i))}
                className={`v-index-row relative flex w-full items-center gap-6 overflow-hidden px-4 py-5 text-left sm:px-6 lg:px-0 lg:py-6 ${on ? "text-paper" : "text-mute"}`}
              >
                <span className="label w-6 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="display text-2xl [--wdth:85] lg:text-3xl">{item.name}</span>
                <span aria-hidden="true" className={`v-index-arrow ml-auto pr-1 text-arc ${on ? "is-on" : ""}`}>→</span>
                {on && cycling && <span key={`p${active}`} className="v-index-progress absolute bottom-0 left-0 h-[2px] w-full bg-arc" style={{ animationDuration: `${CYCLE_MS}ms` }} />}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

/* ------------------------------------------------------------------
   4. Ignite — personality: the site's "live wire". Each logo strikes
   on like a tube catching, its cell's arc-orange rail charges below.
   Hover re-strikes.
------------------------------------------------------------------- */
const igniteOrder = [2, 0, 4, 1, 3];

export const Ignite = () => {
  const restrike = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget.querySelector<HTMLElement>(".proto-logo");
    if (!el || el.getAnimations().some((a) => a.playState === "running")) return;
    el.classList.remove("v-ignite-restrike");
    void el.offsetWidth;
    el.classList.add("v-ignite-restrike");
  };
  return (
    <div className="v-ignite grid grid-cols-1 gap-px bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-6">
      {logos.map((l, i) => (
        <div
          key={l.slug}
          onPointerEnter={restrike}
          className={`relative flex h-40 items-center justify-center bg-ink px-8 lg:h-56 ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}
          style={{ ["--delay" as string]: `${igniteOrder[i] * 180}ms` }}
        >
          <span className="label absolute left-4 top-4 text-mute">{String(i + 1).padStart(2, "0")}</span>
          <span className="v-ignite-dot absolute right-4 top-4 h-1.5 w-1.5 rounded-full bg-arc" aria-hidden="true" />
          <LogoSvg logo={l} className="h-10 lg:h-12" />
          <span className="v-ignite-rail absolute inset-x-0 bottom-0 h-px bg-arc" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
};

export const variants = [
  { name: "Trace", Component: Trace },
  { name: "Ticker", Component: Ticker },
  { name: "Index", Component: Index },
  { name: "Ignite", Component: Ignite },
];

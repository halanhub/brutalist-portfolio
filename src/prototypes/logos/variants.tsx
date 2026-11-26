import { useLayoutEffect, useRef } from "react";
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
   2. Ticker — layout: one endless band. Muted greyscale at rest,
   brand colour on hover; the band pauses while you look.
------------------------------------------------------------------- */
const TickerRow = ({ hidden }: { hidden?: boolean }) => (
  <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
    {logos.map((l) => (
      <li key={l.slug} className="flex items-center">
        <LogoSvg logo={l} className="v-ticker-logo mx-10 h-10 lg:mx-16 lg:h-12" />
        <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-arc" />
      </li>
    ))}
  </ul>
);

export const Ticker = () => (
  <div className="v-ticker border-y hairline py-10 lg:py-14">
    <div className="v-ticker-track flex w-max">
      <TickerRow />
      <TickerRow hidden />
    </div>
  </div>
);

/* ------------------------------------------------------------------
   3. Index — layout + choreography: an editorial numbered list.
   Glyphs rise out of a mask left to right; rows nudge on hover.
------------------------------------------------------------------- */
export const Index = () => {
  const root = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    root.current?.querySelectorAll<SVGSVGElement>(".proto-logo svg").forEach((svg, li) => {
      const paths = [...svg.querySelectorAll("path")];
      const order = paths.map((p) => ({ p, x: p.getBBox().x })).sort((a, b) => a.x - b.x);
      order.forEach(({ p }, i) => p.style.setProperty("--delay", `${li * 90 + i * 28}ms`));
    });
  }, []);
  return (
    <ol ref={root} className="v-index border-t hairline">
      {logos.map((l, i) => (
        <li key={l.slug} className="v-index-row group grid grid-cols-12 items-center gap-4 border-b hairline py-7 lg:py-9" style={{ ["--row" as string]: `${i * 90}ms` }}>
          <span className="label col-span-2 text-mute lg:col-span-1">{String(i + 1).padStart(2, "0")}</span>
          <div className="col-span-10 lg:col-span-7">
            <LogoSvg logo={l} className="v-index-logo h-10 lg:h-14" />
          </div>
          <span className="v-index-meta label col-span-12 text-mute lg:col-span-3 lg:text-right">{l.kicker}</span>
          <span aria-hidden="true" className="v-index-arrow hidden text-right text-arc lg:col-span-1 lg:block">→</span>
        </li>
      ))}
    </ol>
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

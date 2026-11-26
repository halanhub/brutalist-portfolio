import { useEffect, useLayoutEffect, useRef } from "react";
import { logos, type Logo } from "./logos";

/**
 * Each variant is the same offer-card list; what changes is how the logo
 * tile behaves. Sample offers only — placeholder copy for the prototype.
 */
type Kind = "sheen" | "tilt" | "trace" | "spotlight";

const offers: Record<string, { bonus: string; spins: string; terms: string }> = {
  betbay: { bonus: "€1,500", spins: "250 Free Spins", terms: "New accounts only. 100% up to €500 on first deposit, 35x wagering. T&C apply." },
  go4casino: { bonus: "€1,000", spins: "300 Free Spins", terms: "New accounts only. Min. deposit €20. Up to 10% weekly cashback. T&C apply." },
  spinstag: { bonus: "€800", spins: "200 Free Spins", terms: "New accounts only. Spins credited 20 per day over 10 days. T&C apply." },
  royalrook: { bonus: "€2,000", spins: "150 Free Spins", terms: "New accounts only. Welcome package over first 3 deposits. Excludes Finland. T&C apply." },
  kudosbet: { bonus: "€750", spins: "100 Free Spins", terms: "New accounts only. Casino or sports welcome offer, one per household. T&C apply." },
};

const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Card = ({ logo, index, kind }: { logo: Logo; index: number; kind: Kind }) => {
  const card = useRef<HTMLElement>(null);
  const tile = useRef<HTMLDivElement>(null);
  const offer = offers[logo.slug];

  // Per-path setup for the variants that animate individual glyphs.
  useLayoutEffect(() => {
    const svg = tile.current?.querySelector("svg");
    if (!svg) return;
    const paths = [...svg.querySelectorAll("path")];
    if (kind === "trace") {
      paths.forEach((p, i) => {
        p.setAttribute("pathLength", "1");
        p.setAttribute("vector-effect", "non-scaling-stroke");
        p.style.setProperty("--stroke", p.getAttribute("fill") ?? "#fff");
        p.style.setProperty("--pd", `${i * 22}ms`);
      });
    }
    if (kind === "tilt") {
      paths
        .map((p) => ({ p, x: p.getBBox().x }))
        .sort((a, b) => a.x - b.x)
        .forEach(({ p }, i) => p.style.setProperty("--pd", `${i * 26}ms`));
    }
  }, [kind]);

  const onEnter = () => {
    if (kind !== "sheen" || !fine() || reduced()) return;
    // Restart the sweep: remove, force reflow, re-add.
    const t = tile.current!;
    t.classList.remove("is-sweeping");
    void t.offsetWidth;
    t.classList.add("is-sweeping");
  };

  const onMove = (e: React.PointerEvent) => {
    if (kind !== "tilt" || e.pointerType !== "mouse" || reduced()) return;
    const r = tile.current!.getBoundingClientRect();
    const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v));
    const px = clamp((e.clientX - r.left) / r.width - 0.5);
    const py = clamp((e.clientY - r.top) / r.height - 0.5);
    const s = tile.current!.style;
    s.setProperty("--rx", `${(-py * 18).toFixed(2)}deg`);
    s.setProperty("--ry", `${(px * 18).toFixed(2)}deg`);
    s.setProperty("--gx", `${((px + 0.5) * 100).toFixed(1)}%`);
    s.setProperty("--gy", `${((py + 0.5) * 100).toFixed(1)}%`);
    s.setProperty("--lx", `${(px * 6).toFixed(2)}px`);
    s.setProperty("--ly", `${(py * 6).toFixed(2)}px`);
    card.current!.classList.add("is-tracking");
  };

  const onLeave = () => {
    if (kind !== "tilt") return;
    const s = tile.current!.style;
    ["--rx", "--ry", "--lx", "--ly"].forEach((v) => s.removeProperty(v));
    card.current!.classList.remove("is-tracking");
  };

  return (
    <article
      ref={card}
      className={`card k-${kind}`}
      data-top={index === 0 ? "" : undefined}
      style={{ ["--brand" as string]: logo.brand }}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {kind === "spotlight" && index === 0 && <span className="card-badge">Top pick</span>}
      <div className="card-main">
        <div ref={tile} className="tile">
          <span className="tile-ring" aria-hidden="true" />
          <span className="tile-face" aria-hidden="true" />
          <span className="tile-logo" role="img" aria-label={logo.name} dangerouslySetInnerHTML={{ __html: logo.svg }} />
        </div>
        <div className="card-info">
          <p className="card-name">{logo.name}</p>
          <span className="card-stars" aria-label="Rated 5 out of 5">★★★★★</span>
          <p className="card-offer">
            <strong>{offer.bonus}</strong>
            <span className="card-plus" aria-hidden="true">+</span>
            <strong>{offer.spins}</strong>
          </p>
        </div>
        <a className="cta" href="#" onClick={(e) => e.preventDefault()}>
          Go to Casino <span className="cta-dot" aria-hidden="true">›</span>
        </a>
      </div>
      <div className="card-foot">
        <span>{offer.terms}</span>
        <span>Affiliate link | 18+ | Gamble responsibly</span>
      </div>
    </article>
  );
};

const List = ({ kind }: { kind: Kind }) => {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cards = [...root.current!.querySelectorAll<HTMLElement>(".card")];
    // Entrance: cards entering together stagger top to bottom, then stop being observed.
    const enter = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            el.style.setProperty("--stagger", `${i * 110}ms`);
            el.setAttribute("data-inview", "");
            enter.unobserve(el);
          });
      },
      { threshold: 0.35 },
    );
    // Looping motion only runs while its card is on screen.
    const visible = new IntersectionObserver((entries) =>
      entries.forEach((e) => e.target.toggleAttribute("data-visible", e.isIntersecting)),
    );
    cards.forEach((c) => {
      enter.observe(c);
      visible.observe(c);
    });
    return () => {
      enter.disconnect();
      visible.disconnect();
    };
  }, []);

  return (
    <div ref={root} className="card-list">
      {logos.map((l, i) => (
        <Card key={l.slug} logo={l} index={i} kind={kind} />
      ))}
    </div>
  );
};

const Sheen = () => <List kind="sheen" />;
const Tilt = () => <List kind="tilt" />;
const Trace = () => <List kind="trace" />;
const Spotlight = () => <List kind="spotlight" />;

export const variants = [
  { name: "Sheen", Component: Sheen },
  { name: "Tilt", Component: Tilt },
  { name: "Trace", Component: Trace },
  { name: "Spotlight", Component: Spotlight },
];

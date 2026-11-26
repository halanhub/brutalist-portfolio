import { createRoot } from "react-dom/client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "@/index.css";
import "./proto.css";
import { variants } from "./variants";

const initial = () => {
  const v = parseInt(new URLSearchParams(location.search).get("v") ?? "", 10);
  return v >= 1 && v <= variants.length ? v - 1 : 0;
};

const Picker = ({ current, onPick, onReplay }: { current: number; onPick: (i: number) => void; onReplay: () => void }) => {
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  const move = useCallback(() => {
    const el = items.current[current];
    if (!el || !highlight.current) return;
    highlight.current.style.width = `${el.offsetWidth}px`;
    highlight.current.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [current]);

  useLayoutEffect(move, [move]);
  useEffect(() => {
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [move]);
  useEffect(() => {
    // Enable the slide only after first paint, so load doesn't animate.
    requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute("data-ready", "")));
  }, []);

  return (
    <nav ref={nav} className="proto-picker" aria-label="Prototype variants">
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {variants.map((v, i) => (
        <button
          key={v.name}
          ref={(el) => (items.current[i] = el)}
          className="proto-picker-item"
          data-active={i === current ? "" : undefined}
          aria-current={i === current ? "true" : undefined}
          onClick={() => onPick(i)}
        >
          {v.name}
        </button>
      ))}
      <span className="proto-picker-divider" aria-hidden="true" />
      <button className="proto-picker-item proto-picker-replay" aria-label="Replay animation (R)" onClick={onReplay}>
        ↻
      </button>
    </nav>
  );
};

const Harness = () => {
  const [current, setCurrent] = useState(initial);
  const [mountKey, setMountKey] = useState(0);

  const pick = useCallback((i: number) => {
    if (i < 0 || i >= variants.length) return;
    setCurrent(i);
    setMountKey((k) => k + 1);
    const url = new URL(location.href);
    url.searchParams.set("v", String(i + 1));
    history.replaceState(null, "", url);
  }, []);
  const replay = useCallback(() => setMountKey((k) => k + 1), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= variants.length) pick(num - 1);
      else if (e.key === "ArrowRight") pick((current + 1) % variants.length);
      else if (e.key === "ArrowLeft") pick((current - 1 + variants.length) % variants.length);
      else if (e.key === "r" || e.key === "R") replay();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [current, pick, replay]);

  const { Component } = variants[current];

  return (
    <>
      {/* Surrounding context: the tail of a section above, the section itself, the start of the next. */}
      <main className="min-h-screen">
        <div className="gutter border-b hairline py-16">
          <p className="label text-mute">↑ Selected work</p>
        </div>

        <section aria-labelledby="brands-title" className="py-24 lg:py-36">
          <div className="gutter mb-14 grid gap-8 lg:mb-20 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="mb-8 flex items-center gap-4">
                <span className="h-px w-10 bg-arc" />
                <p className="label text-mute">Brands</p>
              </div>
            </div>
            <div className="lg:col-span-8">
              <h2 id="brands-title" className="display text-[12vw] [--wdth:80] lg:text-[6.5vw]">
                Built for <span className="serif-i text-arc">operators</span>
              </h2>
              <p className="mt-6 max-w-xl text-mute">
                Landing pages, comparison tables and affiliate funnels for casino and sportsbook brands across Europe.
              </p>
            </div>
          </div>
          <div className="lg:gutter">
            <Component key={mountKey} />
          </div>
        </section>

        <div className="gutter border-t hairline py-16 pb-40">
          <p className="label text-mute">↓ Toolkit</p>
        </div>
      </main>
      <Picker current={current} onPick={pick} onReplay={replay} />
    </>
  );
};

createRoot(document.getElementById("root")!).render(<Harness />);

import { createRoot } from "react-dom/client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./picker.css";
import "./cards.css";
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
    try {
      const url = new URL(location.href);
      url.searchParams.set("v", String(i + 1));
      history.replaceState(null, "", url);
    } catch {
      /* sandboxed frames may refuse history writes */
    }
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
      <main className="page">
        <p className="page-eyebrow">Updated November 2026 · sample offers</p>
        <h1>Best new online casinos</h1>
        <p className="page-lede">
          Every casino below is licensed and tested by our team. Ranked by bonus value, payout speed and game selection.
        </p>
        <Component key={mountKey} />
      </main>
      <Picker current={current} onPick={pick} onReplay={replay} />
    </>
  );
};

createRoot(document.getElementById("root")!).render(<Harness />);

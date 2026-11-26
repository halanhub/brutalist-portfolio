"""
Generate self-contained animated SVG logos.

Each output file is a plain SVG with its animation in an embedded <style>,
so it works anywhere an image does: <img src>, a CMS media upload, a CSS
background. No JavaScript. Respects prefers-reduced-motion.

Usage:  python3 prototypes/animated-logos/build.py
Input:  src/prototypes/logos/svg/*.svg
Output: prototypes/animated-logos/svg/<logo>-<style>.svg
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src/prototypes/logos/svg"
OUT = Path(__file__).resolve().parent / "svg"

BRAND = {
    "betbay": "#FF3B3B",
    "go4casino": "#00FF0A",
    "spinstag": "#FFD900",
    "royalrook": "#FF0000",
    "kudosbet": "#FF0028",
}

EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)"
EASE_EXPO = "cubic-bezier(0.19, 1, 0.22, 1)"
EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)"

REDUCED = """
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; }
  .p { stroke: none !important; fill-opacity: 1 !important; transform: none !important; opacity: 1 !important; }
  .fx { display: none; }
}"""


def parse(svg: str):
    w = float(re.search(r'width="([\d.]+)"', svg).group(1))
    h = float(re.search(r'height="([\d.]+)"', svg).group(1))
    vb = re.search(r'viewBox="([^"]+)"', svg).group(1)
    paths = re.findall(r"<path\b[^>]*?/>", svg)
    return w, h, vb, paths


def first_x(path: str) -> float:
    """Approximate a path's left edge from its first moveto (good enough for ordering)."""
    m = re.search(r'd="M\s*([-\d.]+)', path)
    return float(m.group(1)) if m else 0.0


def fill_of(path: str) -> str:
    m = re.search(r'fill="([^"]+)"', path)
    return m.group(1) if m else "#fff"


def with_attrs(path: str, extra: str) -> str:
    return path.replace("<path ", f"<path {extra} ", 1)


def wrap(w, h, vb, style, body, title):
    return (
        f'<svg width="{w:g}" height="{h:g}" viewBox="{vb}" fill="none" '
        f'xmlns="http://www.w3.org/2000/svg" role="img">\n'
        f"<title>{title}</title>\n<style>{style}{REDUCED}\n</style>\n{body}\n</svg>\n"
    )


# ---------------------------------------------------------------- styles
# Each returns (style, body). "Once" styles play on load and hold the final
# frame; "loop" styles keep a quiet idle animation going.


def trace(w, h, paths, brand):
    """Once. Each shape is outlined in its own colour, then filled."""
    body = "\n".join(
        with_attrs(p, f'class="p" pathLength="1" style="--d:{i * 45}ms;stroke:{fill_of(p)}"')
        for i, p in enumerate(paths)
    )
    style = f"""
.p {{ stroke-width: 0.8; stroke-dasharray: 1; stroke-dashoffset: 1; fill-opacity: 0;
  animation: draw 1.1s {EASE_IN_OUT} var(--d) forwards, fill 0.4s {EASE_OUT} calc(var(--d) + 0.8s) forwards; }}
@keyframes draw {{ to {{ stroke-dashoffset: 0; }} }}
@keyframes fill {{ to {{ fill-opacity: 1; stroke-opacity: 0; }} }}"""
    return style, body


def rise(w, h, paths, brand):
    """Once. Shapes rise into place left to right from below the frame."""
    order = sorted(range(len(paths)), key=lambda i: first_x(paths[i]))
    rank = {i: r for r, i in enumerate(order)}
    body = "\n".join(with_attrs(p, f'class="p" style="--d:{rank[i] * 40}ms"') for i, p in enumerate(paths))
    style = f"""
.p {{ transform: translateY({h + 4:g}px); animation: rise 0.8s {EASE_EXPO} var(--d) forwards; }}
@keyframes rise {{ to {{ transform: none; }} }}"""
    return style, body


def pop(w, h, paths, brand):
    """Once. The whole mark pops in with a small overshoot, shapes staggered."""
    body = "\n".join(with_attrs(p, f'class="p" style="--d:{i * 35}ms"') for i, p in enumerate(paths))
    style = f"""
.p {{ transform-box: fill-box; transform-origin: center; opacity: 0; transform: scale(0.6);
  animation: pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) var(--d) forwards; }}
@keyframes pop {{ 0% {{ opacity: 0; transform: scale(0.6); }} 40% {{ opacity: 1; }} 100% {{ opacity: 1; transform: none; }} }}"""
    return style, body


def flicker(w, h, paths, brand):
    """Once. Strikes on like a neon tube catching, with a brand glow that settles."""
    blur = max(w, h) * 0.02
    group = "\n".join(paths)
    body = f"""<defs><filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="{blur:.2f}"/></filter></defs>
<g class="fx" filter="url(#glow)" opacity="0">{group}</g>
<g class="p">{group}</g>"""
    style = """
.p { opacity: 0; animation: strike 1s linear 0.15s forwards; }
.fx { animation: halo 1.6s ease-out 0.15s forwards; }
@keyframes strike {
  0% { opacity: 0; } 8% { opacity: 0.9; } 12% { opacity: 0.1; } 22% { opacity: 0.1; }
  26% { opacity: 1; } 30% { opacity: 0.3; } 38% { opacity: 0.3; } 42% { opacity: 1; }
  48% { opacity: 0.6; } 56%, 100% { opacity: 1; } }
@keyframes halo { 0%, 40% { opacity: 0; } 55% { opacity: 0.9; } 100% { opacity: 0; } }"""
    return style, body


def shine(w, h, paths, brand):
    """Loop. A light sweep crosses the logo every 4 s, clipped to the logo's shapes."""
    mask_paths = "\n".join(re.sub(r'fill="[^"]+"', 'fill="#fff"', p) for p in paths)
    band = h * 1.4
    body = f"""<defs>
<linearGradient id="sheen" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
</linearGradient>
<mask id="logo" maskUnits="userSpaceOnUse" x="0" y="0" width="{w:g}" height="{h:g}">{mask_paths}</mask>
</defs>
{chr(10).join(paths)}
<g class="fx" mask="url(#logo)"><g class="band"><rect x="{-band:g}" y="{-h:g}" width="{band:g}" height="{h * 3:g}" fill="url(#sheen)" transform="skewX(-20)"/></g></g>"""
    travel = w + band * 2
    style = f"""
.band {{ animation: sweep 4s infinite; }}
@keyframes sweep {{
  0% {{ transform: translateX(0); animation-timing-function: {EASE_IN_OUT}; }}
  28%, 100% {{ transform: translateX({travel:g}px); }} }}"""
    return style, body


def glow(w, h, paths, brand):
    """Loop. A soft brand-coloured glow breathes behind the logo."""
    blur = max(w, h) * 0.035
    tinted = "\n".join(re.sub(r'fill="[^"]+"', f'fill="{brand}"', p) for p in paths)
    body = f"""<defs><filter id="glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="{blur:.2f}"/></filter></defs>
<g class="fx" filter="url(#glow)">{tinted}</g>
{chr(10).join(paths)}"""
    style = """
.fx { opacity: 0.15; animation: breathe 2.6s ease-in-out infinite alternate; }
@keyframes breathe { to { opacity: 0.75; } }"""
    return style, body


STYLES = {"trace": trace, "rise": rise, "pop": pop, "flicker": flicker, "shine": shine, "glow": glow}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    count = 0
    for src in sorted(SRC.glob("*.svg")):
        slug = src.stem
        w, h, vb, paths = parse(src.read_text())
        # The flicker/glow/shine filters need room; keep the original box so the file is a drop-in swap.
        for name, fn in STYLES.items():
            style, body = fn(w, h, paths, BRAND[slug])
            (OUT / f"{slug}-{name}.svg").write_text(wrap(w, h, vb, style, body, slug))
            count += 1
    print(f"wrote {count} files to {OUT}")


if __name__ == "__main__":
    main()

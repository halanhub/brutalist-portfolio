import betbay from "./svg/betbay.svg?raw";
import go4casino from "./svg/go4casino.svg?raw";
import spinstag from "./svg/spinstag.svg?raw";
import royalrook from "./svg/royalrook.svg?raw";
import kudosbet from "./svg/kudosbet.svg?raw";

export type Logo = { slug: string; name: string; kicker: string; svg: string };

/**
 * Inline-able markup: strips the export's clip-path wrappers (two files share
 * the id "clip0_66_505", which would collide once inlined) and the fixed
 * width/height so CSS can size the logo. The viewBox still clips.
 */
const clean = (raw: string) =>
  raw
    .replace(/<defs>[\s\S]*?<\/defs>/g, "")
    .replace(/\sclip-path="url\([^)]*\)"/g, "")
    .replace(/\swidth="[\d.]+"\sheight="[\d.]+"/, ' aria-hidden="true" focusable="false"')
    .trim();

export const logos: Logo[] = [
  { slug: "betbay", name: "BetBay", kicker: "Sportsbook", svg: clean(betbay) },
  { slug: "go4casino", name: "Go4Casino", kicker: "Online casino", svg: clean(go4casino) },
  { slug: "spinstag", name: "SpinStag", kicker: "Slots & live casino", svg: clean(spinstag) },
  { slug: "royalrook", name: "Royal Rook", kicker: "Casino", svg: clean(royalrook) },
  { slug: "kudosbet", name: "KudosBet", kicker: "Casino & sportsbook", svg: clean(kudosbet) },
];

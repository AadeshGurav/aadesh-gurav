/**
 * Who comes when nobody is looking. Each has its own look, walk, habits, taste and trail.
 * Drawings are in a 40 by 58 box: the head is a circle of 13 around 20,17.5 and the feet stand at 55.
 */

export interface Character {
  name: string;
  /** Colours. `aura` is the glow around them and the colour of their glitter. */
  skin: string;
  shirt: string;
  trim: string;
  legs?: string;
  aura: string;
  /** Eyes in a bandit's mask, big dark ones, or ones that shine. */
  eyes: "mask" | "dark" | "glow";
  mask?: string;
  /** Drawn behind the body, on the head, over the face, and in the hand. */
  back?: string;
  hat?: string;
  front?: string;
  tool?: string;
  mouth?: string;
  /** Extra classes for a body that isn't the usual one. */
  shape?: "sheet" | "robe" | "tall";
  gait: "tiptoe" | "waddle" | "float" | "bound" | "scurry" | "twirl" | "stroll" | "slink" | "sway";
  /** Most come in over an edge. These don't. */
  enters?: "falls" | "fades" | "poof";
  /** 1 is an ordinary thief's speed. */
  pace: number;
  /** What it does when it stops to check on the visitor. */
  habits: string[];
  /** Which loot it goes for. */
  likes?: "big" | "small" | "bright";
  /** Loot floats this far above its hands. */
  magic?: number;
  trail: "dust" | "spark" | "star" | "leaf" | "bubble" | "smoke";
}

const star = (x: number, y: number, r: number, fill: string) =>
  `<path fill="${fill}" d="M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28}-${r * 0.72} ${r * 0.28}-${r * 0.28} ${r * 0.72}-${r * 0.28}-${r * 0.72}-${r * 0.72}-${r * 0.28} ${r * 0.72}-${r * 0.28}Z"/>`;
const gold = "oklch(0.84 0.15 88)";
const night = "oklch(0.36 0.11 280)";

export const CREW: Character[] = [
  {
    // Drawn to anything that shines. Never quite lands.
    name: "moth", skin: "oklch(0.88 0.04 310)", shirt: "oklch(0.93 0.03 80)", trim: "oklch(0.72 0.07 60)", legs: "oklch(0.5 0.05 50)", aura: "oklch(0.85 0.08 85)",
    eyes: "dark", gait: "float", pace: 0.95, habits: ["look", "flutter", "spin"], likes: "bright", trail: "dust",
    back: `<g class="t-wings" fill="oklch(0.88 0.06 75)" stroke="oklch(0.66 0.08 55)" stroke-width="1"><path d="M15 33Q-3 14-9 25T14 41Q-4 40-2 48T15 43Z"/><path d="M25 33Q43 14 49 25T26 41Q44 40 42 48T25 43Z"/><g stroke="none" fill="oklch(0.6 0.12 35)"><circle cx="-1" cy="28" r="2.6"/><circle cx="41" cy="28" r="2.6"/></g></g>`,
    hat: `<path fill="oklch(0.93 0.03 80)" d="M7 15Q5 3 20 3T33 15Q29 9 26 11 23 7 20 10 17 7 14 11 11 9 7 15Z"/><path class="t-line" stroke="oklch(0.6 0.07 55)" stroke-width="1.6" d="M15 5Q12-4 4-5M25 5Q28-4 36-5M11-1 9-5M8-3 6-7M29-1l2-4M32-3l2-4"/>`,
    front: `<g fill="oklch(0.95 0.025 80)"><circle cx="12" cy="31" r="3.4"/><circle cx="17" cy="32.5" r="3.6"/><circle cx="23" cy="32.5" r="3.6"/><circle cx="28" cy="31" r="3.4"/></g>`,
  },
  {
    // Painfully shy. Pulls its cap down over its eyes whenever it feels watched.
    name: "toadstool", skin: "oklch(0.94 0.03 85)", shirt: "oklch(0.92 0.03 85)", trim: "oklch(0.8 0.05 75)", legs: "oklch(0.86 0.04 80)", aura: "oklch(0.74 0.14 25)",
    eyes: "dark", gait: "waddle", pace: 0.8, habits: ["hide", "hide", "look"], likes: "small", trail: "dust",
    hat: `<path fill="oklch(0.6 0.19 27)" d="M1 14Q1-9 20-9T39 14Q20 21 1 14Z"/><g fill="oklch(0.97 0.02 85)"><circle cx="11" cy="2" r="3"/><circle cx="24" cy="-3" r="3.4"/><circle cx="32" cy="7" r="2.6"/><circle cx="19" cy="8" r="2.4"/><circle cx="6" cy="11" r="1.9"/></g>`,
  },
  {
    // A nerve on legs. Runs everywhere, afraid of draughts.
    name: "candle", skin: "oklch(0.93 0.05 85)", shirt: "oklch(0.95 0.03 88)", trim: "oklch(0.86 0.07 80)", legs: "oklch(0.55 0.08 60)", aura: "oklch(0.8 0.16 65)",
    eyes: "mask", gait: "scurry", pace: 1.5, habits: ["shiver", "look", "shiver"], likes: "small", trail: "spark",
    mouth: `<ellipse cx="20" cy="26.5" rx="1.7" ry="2" fill="oklch(0.35 0.06 40)"/>`,
    hat: `<g class="t-flame"><path fill="oklch(0.72 0.19 48)" d="M20-15Q31-3 26 4 20 9 14 4 9-2 17-6 19-9 20-15Z"/><path fill="oklch(0.92 0.15 95)" d="M20-6Q25 0 23 4 20 7 17 4 15 0 20-6Z"/></g><path fill="oklch(0.98 0.02 88)" d="M7 16Q6 4 20 4T33 16Q31 20 29 14 26 21 23 13 20 17 17 12 14 21 11 14 9 19 7 16Z"/>`,
  },
  {
    // Sleepwalking. Has no idea any of this is happening.
    name: "moon", skin: "oklch(0.93 0.06 98)", shirt: "oklch(0.9 0.04 270)", trim: "oklch(0.6 0.11 270)", legs: "oklch(0.72 0.08 270)", aura: "oklch(0.88 0.09 98)",
    eyes: "mask", mask: "transparent", gait: "sway", pace: 0.62, habits: ["yawn", "yawn", "sit"], trail: "star", magic: 5,
    hat: `<g fill="oklch(0.86 0.08 95)"><circle cx="12" cy="24" r="1.6"/><circle cx="29" cy="13" r="1.3"/></g><path fill="${night}" d="M6 14Q8-3 23 0 40 4 41 22 33 11 27 11 15 8 6 14Z"/><path class="t-line" stroke="oklch(0.9 0.04 270)" stroke-width="3.4" d="M7 13.5Q16 8 28 11"/>${star(41, 25, 5, gold)}${star(20, 4, 2, gold)}`,
    front: `<path fill="oklch(0.86 0.07 95)" d="M11.5 18.5a3.7 4 0 0 1 7.4 0ZM21.5 18.5a3.7 4 0 0 1 7.4 0Z"/>`,
    mouth: `<ellipse class="t-gape" cx="20" cy="26" rx="1.6" ry="1.4" fill="oklch(0.35 0.06 40)"/>`,
  },
  {
    // Half child, half hedge. Bounds about and is delighted by everything.
    name: "sprite", skin: "oklch(0.86 0.08 130)", shirt: "oklch(0.7 0.14 140)", trim: "oklch(0.48 0.11 145)", legs: "oklch(0.45 0.06 60)", aura: "oklch(0.8 0.16 135)",
    eyes: "mask", mask: "oklch(0.4 0.09 150)", gait: "bound", pace: 1.15, habits: ["hop", "wave", "giggle"], trail: "leaf",
    hat: `<path class="t-line" stroke="oklch(0.48 0.07 55)" stroke-width="2.2" d="M12 6Q9-4 3-7M8-2 9-9M28 6Q31-4 37-7M32-2l-1-7"/><path fill="oklch(0.62 0.16 142)" d="M5 18Q1 9 9 7 9 0 16 2 20-5 24 2 31 0 31 7 39 9 35 18 31 11 27 12 24 7 20 11 16 7 13 12 9 11 5 18Z"/><circle cx="29" cy="5" r="2.2" fill="oklch(0.62 0.2 20)"/>`,
  },
  {
    // Nine hundred years old and above lifting things. Raises a finger and they follow.
    name: "wizard", enters: "poof", skin: "oklch(0.82 0.06 60)", shirt: night, trim: "oklch(0.55 0.13 285)", aura: "oklch(0.72 0.15 290)",
    eyes: "mask", shape: "robe", gait: "stroll", pace: 0.75, habits: ["peer", "bow", "look"], likes: "big", trail: "star", magic: 20,
    hat: `<path fill="${night}" d="M7 12Q12-4 13-13 14-22 25-20 19-17 22-10 28 2 33 12 20 17 7 12Z"/><path fill="oklch(0.44 0.13 285)" d="M0 14Q20 4 40 14 20 21 0 14Z"/>${star(19, 1, 3, gold)}${star(24, 8, 1.8, gold)}${star(16, -9, 1.7, gold)}`,
    front: `<path fill="oklch(0.96 0.01 270)" d="M8 21Q14 25 20 23 26 25 32 21 34 38 20 47 6 38 8 21Z"/><path class="t-line" stroke="oklch(0.84 0.02 270)" stroke-width="1.2" d="M15 30q1 7 4 11M25 30q-1 7-4 11"/>`,
    mouth: " ",
    tool: `<path class="t-line" stroke="oklch(0.45 0.07 55)" stroke-width="2.6" d="M38 55V26"/><circle class="t-orb" cx="38" cy="23" r="4.5" fill="oklch(0.86 0.13 200)"/>`,
  },
  {
    // The professional. Low, quick, silent, and enjoying it.
    name: "shadow", skin: "oklch(0.3 0.05 290)", shirt: "oklch(0.34 0.06 290)", trim: "oklch(0.44 0.09 290)", legs: "oklch(0.3 0.05 290)", aura: "oklch(0.55 0.17 300)",
    eyes: "glow", gait: "slink", pace: 1.35, habits: ["look", "crouch", "crouch"], trail: "smoke",
    back: `<path class="t-tail t-line" stroke="oklch(0.34 0.06 290)" stroke-width="4" d="M27 45Q44 47 40 31"/>`,
    hat: `<path fill="oklch(0.3 0.05 290)" d="M8 12 6-3 17 5ZM32 12 34-3 23 5Z"/><path fill="oklch(0.6 0.15 350)" d="M10 8 9 1l5 4ZM30 8l1-7-5 4Z"/>`,
    mouth: `<path fill="oklch(0.96 0.01 270)" d="M13.5 24.5Q20 27 26.5 24.5 24 29 20 29T13.5 24.5Z"/><path class="t-line" stroke="oklch(0.3 0.05 290)" stroke-width="0.8" d="M17 25.5v3M20 26v3M23 25.5v3"/>`,
  },
  {
    // Fell from a tap and never stopped bouncing.
    name: "drop", enters: "falls", skin: "oklch(0.82 0.1 225)", shirt: "oklch(0.74 0.12 230)", trim: "oklch(0.9 0.06 215)", legs: "oklch(0.6 0.13 240)", aura: "oklch(0.82 0.11 220)",
    eyes: "dark", gait: "bound", pace: 1.05, habits: ["hop", "giggle", "wave"], trail: "bubble",
    hat: `<path fill="oklch(0.82 0.1 225)" d="M8.5 11.5Q18 3 20-13 22 3 31.5 11.5Z"/><path class="t-line" stroke="oklch(0.97 0.02 215)" stroke-width="2.4" d="M11 13Q14 8 16.5 6M10 18v.1"/>`,
  },
  {
    // Has a plan, a hammer and one very big idea. Only takes large items.
    name: "tinker", skin: "oklch(0.78 0.1 125)", shirt: "oklch(0.55 0.09 55)", trim: "oklch(0.75 0.12 80)", legs: "oklch(0.4 0.05 250)", aura: "oklch(0.8 0.14 75)",
    eyes: "mask", mask: "transparent", gait: "tiptoe", pace: 1.1, habits: ["whack", "peer", "wave"], likes: "big", trail: "spark",
    back: `<path fill="oklch(0.78 0.1 125)" d="M8 15-5 9 7 23ZM32 15 45 9 33 23Z"/>`,
    hat: `<path fill="oklch(0.66 0.19 45)" d="M7 14 2 7l7 1-2-9 7 6 2-11 5 10 6-9 1 10 8-4-3 8 6 0-6 7Q20 3 7 14Z"/>`,
    front: `<g fill="none" stroke="oklch(0.62 0.12 75)" stroke-width="2.2"><path d="M7 17h2M31 17h2"/><circle cx="14.7" cy="18.5" r="5.3"/><circle cx="25.7" cy="18.5" r="5.3"/></g>`,
    tool: `<path class="t-line" stroke="oklch(0.5 0.07 55)" stroke-width="2.8" d="M32.5 45V25"/><rect x="25.5" y="19" width="14" height="8" rx="2" fill="oklch(0.62 0.03 250)"/>`,
  },
  {
    // Would love to scare somebody. Says sorry when it does.
    name: "ghost", enters: "fades", skin: "oklch(0.98 0.008 250)", shirt: "oklch(0.98 0.008 250)", trim: "oklch(0.8 0.04 250)", aura: "oklch(0.85 0.07 250)",
    eyes: "dark", shape: "sheet", gait: "float", pace: 0.9, habits: ["boo", "hide", "wave"], trail: "smoke", magic: 6,
    back: `<path class="t-sheet" fill="oklch(0.98 0.008 250)" stroke="oklch(0.74 0.05 255)" stroke-width="1.2" d="M5 51V18a15 15 0 0 1 30 0v33q-3.5-5-7.5 0-3.7-5-7.5 0-3.7-5-7.5 0-3.7-5-7.5 0Z"/>`,
    mouth: `<ellipse class="t-gape" cx="20" cy="26" rx="1.9" ry="2.2" fill="oklch(0.3 0.03 260)"/>`,
  },
  {
    // Every theft is a performance. Spins on the way in, bows on the way out.
    name: "dancer", skin: "oklch(0.66 0.09 50)", shirt: "oklch(0.72 0.17 355)", trim: "oklch(0.85 0.1 350)", legs: "oklch(0.66 0.09 50)", aura: "oklch(0.8 0.13 350)",
    eyes: "mask", mask: "oklch(0.5 0.19 350)", gait: "twirl", pace: 1, habits: ["spin", "bow", "spin"], likes: "bright", trail: "leaf",
    back: `<path fill="oklch(0.27 0.05 30)" d="M7 15Q1 34 9 40H31Q39 34 33 15Z"/>`,
    hat: `<path fill="oklch(0.27 0.05 30)" d="M6 18Q5 3 20 3T34 18Q30 9 20 9T6 18Z"/><g fill="oklch(0.78 0.16 355)"><circle cx="9" cy="8" r="2.8"/><circle cx="20" cy="3" r="3.2"/><circle cx="31" cy="8" r="2.8"/></g><g fill="oklch(0.88 0.14 92)"><circle cx="14" cy="4.5" r="2.2"/><circle cx="26" cy="4.5" r="2.2"/><circle cx="20" cy="3" r="1.2"/></g>`,
    front: `<path fill="oklch(0.72 0.17 355)" d="M12 38Q20 35 28 38L38 49Q34 53 30 49 25 54 20 50 15 54 10 49 6 53 2 49Z"/>`,
  },
  {
    // Tall, unhurried, a little vain. Looks over things that are not in its way.
    name: "heron", skin: "oklch(0.95 0.01 230)", shirt: "oklch(0.93 0.015 230)", trim: "oklch(0.6 0.06 240)", legs: "oklch(0.7 0.13 60)", aura: "oklch(0.82 0.08 215)",
    eyes: "mask", shape: "tall", gait: "stroll", pace: 1.2, habits: ["peer", "peer", "bow"], trail: "dust",
    back: `<path class="t-line" stroke="oklch(0.88 0.02 230)" stroke-width="9" d="M20 40V14"/><path fill="oklch(0.62 0.06 240)" d="M11 33Q-3 40-5 50 6 48 12 45Z"/>`,
    hat: `<path fill="oklch(0.58 0.2 27)" d="M11 8Q20 1 29 8 20 11 11 8Z"/><path class="t-line" stroke="oklch(0.3 0.03 250)" stroke-width="2.2" d="M10 9Q0 5-6 9M10 11Q3 10-2 15"/>`,
    front: `<path fill="oklch(0.78 0.15 75)" d="M17 23Q26 21 43 27 27 30 17 27Z"/><path class="t-line" stroke="oklch(0.6 0.14 60)" stroke-width="0.9" d="M18 25.2Q30 25 42 27"/>`,
    mouth: " ",
  },
];

/** Stands by the cursor and keeps watch. Three eyes, all of them on you. */
export const LOOKOUT: Character = {
  name: "owl", skin: "oklch(0.88 0.05 75)", shirt: "oklch(0.42 0.06 55)", trim: "oklch(0.62 0.08 65)", legs: "oklch(0.72 0.14 70)", aura: "oklch(0.8 0.14 180)",
  eyes: "glow", gait: "waddle", pace: 1, habits: ["look", "peer", "wave", "hop", "sit"], trail: "star",
  back: `<path fill="oklch(0.36 0.06 55)" d="M9 31Q1 46 5 53L12 50 20 54 28 50 35 53Q39 46 31 31Z"/>`,
  hat: `<path fill="oklch(0.42 0.06 55)" d="M4 22Q1 4 3-6L13 1Q20-1 27 1L37-6Q39 4 36 22 35 6 20 9 5 6 4 22Z"/><g class="t-third"><ellipse cx="20" cy="4.5" rx="4.2" ry="3" fill="oklch(0.95 0.05 180)"/><circle cx="20" cy="4.5" r="1.8" fill="oklch(0.4 0.12 190)"/></g>`,
  mouth: `<path fill="oklch(0.76 0.15 70)" d="M17.5 22.5h5L20 27Z"/>`,
};

/** The smallest one. Wants the red dot, and only the red dot. */
export const KID: Character = {
  name: "kid", skin: "oklch(0.8 0.07 60)", shirt: "oklch(0.87 0.13 90)", trim: "oklch(0.55 0.13 250)", legs: "oklch(0.36 0.05 255)", aura: "oklch(0.84 0.15 88)",
  eyes: "mask", mask: "transparent", gait: "tiptoe", pace: 1, habits: ["look", "hop", "wave"], trail: "star",
  back: `<path fill="oklch(0.6 0.18 25)" d="M12 31Q3 44 4 52 12 48 20 51 28 48 36 52 37 44 28 31Z"/>`,
  hat: `<path fill="oklch(0.6 0.17 25)" d="M7 14.5a13 12.5 0 0 1 26 0Z"/><path class="t-line" stroke="oklch(0.72 0.12 25)" stroke-width="3.6" d="M20 14.5h16"/><path class="t-line" stroke="oklch(0.4 0.03 250)" stroke-width="1.6" d="M20 1v2"/><path class="t-line t-prop" stroke="${gold}" stroke-width="3" d="M13 0.5h14"/>`,
};

const hammer = `<path class="t-line" stroke="oklch(0.5 0.07 55)" stroke-width="2.8" d="M32.5 43V28"/><path class="t-line" stroke="oklch(0.55 0.03 250)" stroke-width="5" d="M28 26h9"/>`;

/** The drawing of one character. Everything in it is written above, so nothing here needs escaping. */
export function draw(who: Character): string {
  const lift = who.shape === "tall" ? 15 : 0;
  const leg = (x: number) => `<path class="t-line" d="M${x} ${42 - lift}V52"/><path class="t-line t-shoe" d="M${x - 0.5} 53.5h4"/>`;
  return `<svg viewBox="0 0 40 58"><g class="t-all">
    <g class="t-leg t-leg--a">${leg(16)}</g><g class="t-leg t-leg--b">${leg(24)}</g>
    <g transform="translate(0 ${-lift})"><g class="t-top">
      ${who.back ?? ""}
      <path class="t-shirt" d="${who.shape === "robe" ? "M7 53Q9 44 10 35a10 9 0 0 1 20 0Q31 44 33 53 20 57 7 53Z" : "M10 45V35a10 9 0 0 1 20 0v10q-10 3-20 0Z"}"/>
      <path class="t-line t-stripe" d="M10.5 36.5q9.5 2.5 19 0M10 41.5q10 2.7 20 0"/>
      <g class="t-arm t-arm--a"><path class="t-line" d="M12 33 8 41"/><circle cx="7.5" cy="42" r="2.6"/></g>
      <g class="t-arm t-arm--b"><g class="${who.tool ? "" : "t-hammer"}">${who.tool ?? hammer}</g><path class="t-line" d="m28 33 4 8"/><circle cx="32.5" cy="42" r="2.6"/></g>
      <g class="t-head"><circle class="t-face" cx="20" cy="17.5" r="13"/>
        <rect class="t-mask" x="7" y="14.5" width="26" height="8" rx="4"/>
        <g class="t-eyes"><ellipse cx="15.2" cy="18.5" rx="3.3" ry="3.7"/><ellipse cx="25.2" cy="18.5" rx="3.3" ry="3.7"/>
          <g class="t-pupils"><circle cx="15.7" cy="18.7" r="1.8"/><circle cx="25.7" cy="18.7" r="1.8"/></g></g>
        <circle class="t-cheek" cx="11.5" cy="24.3" r="1.9"/><circle class="t-cheek" cx="28.8" cy="24.3" r="1.9"/>
        ${who.mouth ?? '<path class="t-line t-smile" d="M17.5 25q2.7 2.6 5.4 0"/>'}
        ${who.front ?? ""}<g class="t-hat">${who.hat ?? ""}</g>
      </g>
      <g class="t-up"><path class="t-line" d="M11.5 33Q2 23 5.5 6M28.5 33Q38 23 34.5 6"/><circle cx="6" cy="4" r="2.8"/><circle cx="34" cy="4" r="2.8"/></g>
    </g></g></g></svg>`;
}

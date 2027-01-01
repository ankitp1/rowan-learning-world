/**
 * Sling Birds — 72 "Pro" missions across 8 gravity worlds (9 per world).
 *
 * Levels are built from small structural pieces (huts, towers, walls, ramps, pendulums…)
 * so geometry always lines up. Every level is checked by `scripts/sling-solver.ts`,
 * which plays it with the real physics engine to prove it can be beaten with the birds
 * provided. The solver also writes the X-Ray hint ranges into `slingBirdsHints.ts`.
 */
import type {
  BirdType,
  BlockSpec,
  BoulderSpec,
  BouncePadSpec,
  GravityWorldId,
  MaterialType,
  PigSpec,
  SlingLevel,
  WindZoneSpec,
} from './slingBirdsLogic';
import { SLING_LEVEL_HINTS } from './slingBirdsHints';

const G = 472; // GROUND_Y

type PigKind = 'n' | 'h' | 'k' | '';

interface Part {
  blocks?: BlockSpec[];
  pigs?: PigSpec[];
  boulders?: BoulderSpec[];
  bouncePads?: BouncePadSpec[];
  windZones?: WindZoneSpec[];
  goldenEgg?: { x: number; y: number };
}

function pigR(kind: PigKind) {
  return kind === 'k' ? 24 : kind === 'h' ? 19 : 16;
}

/** A pig resting on a surface whose top is at `surfaceY`. */
function pig(x: number, surfaceY: number, kind: PigKind = 'n'): Part {
  if (!kind) return {};
  return {
    pigs: [{ x, y: surfaceY - pigR(kind), helmet: kind === 'h' || undefined, king: kind === 'k' || undefined }],
  };
}

interface HutOpts {
  base?: number;
  span?: number;
  h?: number;
  post?: MaterialType;
  roof?: MaterialType;
  pig?: PigKind;
  top?: PigKind;
  key?: boolean;
}

function postW(m: MaterialType) {
  return m === 'stone' ? 24 : 18;
}

/** Two posts and a roof plank. Optional pig inside and pig on the roof. */
function hut(cx: number, o: HutOpts = {}): Part & { topY: number } {
  const base = o.base ?? G;
  const span = o.span ?? 90;
  const h = o.h ?? 80;
  const post = o.post ?? 'wood';
  const roof = o.roof ?? post;
  const pw = postW(post);
  const topY = base - h - 18;
  const blocks: BlockSpec[] = [
    { x: cx - span / 2, y: base - h / 2, w: pw, h, material: post, isKeystone: o.key || undefined },
    { x: cx + span / 2, y: base - h / 2, w: pw, h, material: post },
    { x: cx, y: base - h - 9, w: span + pw + 14, h: 18, material: roof },
  ];
  return { ...merge({ blocks }, pig(cx, base, o.pig ?? ''), pig(cx, topY, o.top ?? '')), topY };
}

/** Stack of huts. Each floor can set its own materials and pig. */
function tower(cx: number, floors: HutOpts[], base = G): Part & { topY: number } {
  const parts: Part[] = [];
  let b = base;
  for (const f of floors) {
    const hp = hut(cx, { ...f, base: b });
    parts.push(hp);
    b = hp.topY;
  }
  return { ...merge(...parts), topY: b };
}

/** A single upright block (wall / shield). Steel walls are fixed in place. */
function wall(cx: number, h: number, material: MaterialType, base = G, w = 24): Part {
  return {
    blocks: [{ x: cx, y: base - h / 2, w, h, material, isStatic: material === 'steel' || undefined }],
  };
}

/** Fixed steel ledge; returns its top surface as `topY`. */
function ledge(cx: number, y: number, w: number): Part & { topY: number } {
  return { blocks: [{ x: cx, y, w, h: 18, material: 'steel', isStatic: true }], topY: y - 9 };
}

/** Steel ledge on a steel pillar (a fixed mesa). */
function mesa(cx: number, height: number, w: number): Part & { topY: number } {
  const top = G - height;
  return {
    blocks: [
      { x: cx, y: top + 9, w, h: 18, material: 'steel', isStatic: true },
      { x: cx, y: (top + 18 + G) / 2, w: 26, h: G - top - 18, material: 'steel', isStatic: true },
    ],
    topY: top,
  };
}

function tnt(cx: number, base = G, s = 36): Part {
  return { blocks: [{ x: cx, y: base - s / 2, w: s, h: s, material: 'tnt', isKeystone: true }] };
}

function block(x: number, y: number, w: number, h: number, material: MaterialType, extra: Partial<BlockSpec> = {}): Part {
  return { blocks: [{ x, y, w, h, material, ...extra }] };
}

/** Tilted steel ramp with a heavy boulder held above it on a breakable wooden plank. */
function rampBoulder(cx: number, cy: number, w: number, angle: number, r = 22): Part {
  const bx = Math.round(cx - w * 0.28);
  const rampTopY = cy + (bx - cx) * Math.tan(angle) - 8 / Math.cos(angle);
  const shelfY = Math.round(rampTopY - 60);
  return {
    blocks: [
      { x: cx, y: cy, w, h: 16, material: 'steel', angle, isStatic: true },
      { x: bx - 36, y: shelfY, w: 12, h: 14, material: 'steel', isStatic: true },
      { x: bx + 36, y: shelfY, w: 12, h: 14, material: 'steel', isStatic: true },
      { x: bx, y: shelfY - 14, w: 84, h: 14, material: 'wood', isKeystone: true },
    ],
    boulders: [{ x: bx, y: shelfY - 21 - r, radius: r }],
  };
}

function pendulum(x: number, y: number, r: number, ax: number, ay: number): Part {
  return { boulders: [{ x, y, radius: r, ropeAnchor: { x: ax, y: ay } }] };
}

/** Seesaw lever (pivot at ground) with a boulder resting on its right arm. */
function seesaw(cx: number, r = 21): Part {
  return {
    blocks: [{ x: cx, y: 440, w: 190, h: 16, material: 'steel', pivot: true, isKeystone: true }],
    boulders: [{ x: cx + 65, y: 431 - r, radius: r }],
  };
}

function pad(x: number, w: number, angle = -0.12, restitution = 1.25): Part {
  return { bouncePads: [{ x, y: 462, w, angle, restitution }] };
}

function wind(x: number, y: number, w: number, h: number, upwardAccel: number): Part {
  return { windZones: [{ x, y, w, h, upwardAccel }] };
}

function egg(x: number, y: number): Part {
  return { goldenEgg: { x, y } };
}

function merge(...parts: Part[]): Part {
  const out: Part = {};
  for (const p of parts) {
    if (p.blocks) (out.blocks ??= []).push(...p.blocks);
    if (p.pigs) (out.pigs ??= []).push(...p.pigs);
    if (p.boulders) (out.boulders ??= []).push(...p.boulders);
    if (p.bouncePads) (out.bouncePads ??= []).push(...p.bouncePads);
    if (p.windZones) (out.windZones ??= []).push(...p.windZones);
    if (p.goldenEgg) out.goldenEgg = p.goldenEgg;
  }
  return out;
}

const WORLD_DEFAULT_HINT: Record<GravityWorldId, { angle: [number, number]; power: [number, number] }> = {
  meadow: { angle: [30, 48], power: [80, 100] },
  machines: { angle: [30, 50], power: [70, 95] },
  moon: { angle: [22, 38], power: [60, 85] },
  volcano: { angle: [46, 60], power: [88, 100] },
  mars: { angle: [20, 36], power: [55, 80] },
  reef: { angle: [30, 46], power: [88, 100] },
  jupiter: { angle: [45, 62], power: [90, 100] },
  comet: { angle: [15, 35], power: [25, 50] },
};

function lvl(
  id: number,
  world: GravityWorldId,
  title: string,
  birds: BirdType[],
  parts: Part[],
  tip: string,
  xrayWhy: string
): SlingLevel {
  const m = merge(...parts);
  const hint = SLING_LEVEL_HINTS[id] ?? WORLD_DEFAULT_HINT[world];
  return {
    id,
    world,
    title: `Lv ${id}: ${title}`,
    birds,
    blocks: m.blocks ?? [],
    boulders: m.boulders,
    pigs: m.pigs ?? [],
    bouncePads: m.bouncePads,
    windZones: m.windZones,
    goldenEgg: m.goldenEgg,
    recommendedAngle: hint.angle,
    recommendedPower: hint.power,
    tip,
    xrayWhy,
  };
}

/* ============================== WORLD 1 · SUNNY MEADOW (1.0×) ============================== */
const MEADOW: SlingLevel[] = [
  lvl(1, 'meadow', 'Double-Decker Cabin', ['red', 'chuck', 'blues'], [
    tower(640, [{ pig: 'n', key: true }, { post: 'wood', roof: 'ice', pig: 'n', top: 'n' }]),
  ], 'Two floors of piggies! Hit the bottom legs and let gravity bring the top floor crashing down.',
  'Tall towers fall over when their bottom legs break — gravity does the rest!'),

  lvl(2, 'meadow', 'Ice Palace Row', ['blues', 'blues', 'red'], [
    hut(580, { post: 'ice', pig: 'n' }),
    hut(700, { post: 'ice', pig: 'h' }),
    hut(820, { post: 'ice', pig: 'n' }),
  ], 'Three ice huts in a row! Split The Blues right above them to spray all three.',
  'Ice is fragile. Three small Blues cover more width than one bird.'),

  lvl(3, 'meadow', 'Timber Skyscraper', ['chuck', 'chuck', 'red'], [
    hut(555, { post: 'wood', roof: 'wood', pig: 'n', key: true }),
    tower(715, [{ pig: 'h', key: true }, { pig: 'n' }, { pig: 'n', top: 'n' }]),
  ], 'A three-floor wooden skyscraper! Dash Chuck into the middle floor.',
  'Chuck is super strong against wood. Breaking the middle makes the top fall too.'),

  lvl(4, 'meadow', 'Stone Shield Wall', ['matilda', 'bomb', 'red'], [
    wall(515, 125, 'stone', G, 28),
    hut(645, { post: 'wood', roof: 'stone', pig: 'h', key: true }),
    hut(765, { post: 'wood', roof: 'ice', pig: 'n', top: 'n' }),
  ], 'A tall stone wall guards the front. Lob high over it, then drop an egg!',
  'A higher angle makes a taller arc — that is how you get over walls.'),

  lvl(5, 'meadow', 'Bunker of Stone', ['bomb', 'terence', 'bomb'], [
    hut(555, { post: 'stone', roof: 'stone', pig: 'h', key: true }),
    tower(705, [{ post: 'stone', roof: 'stone', pig: 'h', key: true, span: 100 }, { post: 'stone', roof: 'wood', pig: 'k' }]),
  ], 'Solid stone bunker! Only Bomb blasts and heavy Terence can crack it.',
  'Stone is heavy and tough. Big mass or explosions are needed.'),

  lvl(6, 'meadow', 'Secret TNT Cellar', ['red', 'blues', 'chuck'], [
    tnt(640),
    hut(640, { post: 'stone', roof: 'wood', span: 110, h: 86 }),
    hut(640, { base: G - 104, post: 'ice', pig: 'n', top: 'h' }),
    hut(790, { post: 'wood', pig: 'n' }),
  ], 'There is a TNT crate hidden in the cellar! Find a way to set it off.',
  'Hitting TNT makes a big blast that pushes everything nearby away.'),

  lvl(7, 'meadow', 'Steel Front Door', ['matilda', 'matilda', 'bomb'], [
    wall(590, 170, 'steel', G, 26),
    hut(680, { post: 'wood', pig: 'h', h: 70 }),
    hut(800, { post: 'stone', roof: 'wood', pig: 'n' }),
  ], 'The front door is unbreakable steel! Go over the top and drop eggs straight down.',
  'Matilda’s egg falls straight down because gravity pulls it down.'),

  lvl(8, 'meadow', 'Twin Towers Bridge', ['terence', 'blues', 'red', 'chuck'], [
    tower(580, [{ pig: 'n' }, { post: 'ice', pig: 'n' }]),
    tower(740, [{ pig: 'h' }, { post: 'ice', pig: 'n' }]),
    block(660, G - 196 - 9, 200, 18, 'wood'),
    pig(660, G - 214, 'n'),
  ], 'A wooden bridge joins two towers. Knock one tower into the other!',
  'Falling blocks carry energy and can knock over the next tower like dominoes.'),

  lvl(9, 'meadow', 'Meadow Fortress', ['terence', 'bomb', 'chuck', 'blues'], [
    hut(560, { post: 'ice', pig: 'n' }),
    tower(700, [{ post: 'stone', roof: 'stone', pig: 'h', span: 100 }, { pig: 'n' }, { post: 'ice', top: 'k' }]),
    hut(815, { post: 'wood', pig: 'h' }),
    egg(815, 250),
  ], 'Meadow Fortress! Five piggies and a King on top. Plan which bird goes where.',
  'Each bird is best at one material. Match birds to blocks!'),
];

/* ============================== WORLD 2 · GADGET CANYON (machines) ============================== */
const MACHINES: SlingLevel[] = [
  lvl(10, 'machines', 'Double Ramp Rumble', ['red', 'chuck', 'bomb'], [
    rampBoulder(520, 320, 190, 0.32),
    hut(710, { post: 'stone', roof: 'wood', pig: 'h' }),
    hut(815, { post: 'wood', pig: 'n' }),
  ], 'Break the wooden plank holding the boulder so it drops onto the ramp and rolls into the forts!',
  'A boulder up high has stored energy. Free it and it turns into rolling energy.'),

  lvl(11, 'machines', 'Seesaw Sky Shot', ['matilda', 'bomb', 'chuck'], [
    seesaw(500),
    hut(645, { post: 'wood', pig: 'n' }),
    mesa(775, 170, 150),
    hut(775, { base: G - 170, post: 'ice', pig: 'k', h: 70 }),
  ], 'Drop weight on the LEFT side of the seesaw to fling the boulder up at the King!',
  'A lever: push one side down and the other side flies up.'),

  lvl(12, 'machines', 'Pendulum Alley', ['chuck', 'blues', 'red'], [
    pendulum(590, 250, 22, 630, 110),
    pendulum(745, 250, 22, 785, 110),
    hut(650, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(805, { post: 'stone', roof: 'ice', pig: 'h' }),
  ], 'Two wrecking balls hang over two forts. Cut the ropes!',
  'A swinging ball builds speed as it falls — that is a pendulum.'),

  lvl(13, 'machines', 'Trampoline Tunnel', ['red', 'chuck', 'bomb'], [
    block(700, 250, 320, 20, 'steel', { isStatic: true }),
    wall(545, 130, 'steel', 390, 22),
    hut(640, { post: 'ice', pig: 'n' }),
    tnt(730),
    hut(810, { post: 'wood', pig: 'h' }),
    pad(460, 96, -0.14),
  ], 'A low steel ceiling! Bounce off the purple pad and skip under it.',
  'When something bounces, it leaves at the same angle it arrived.'),

  lvl(14, 'machines', 'Boulder Domino Run', ['chuck', 'bomb', 'terence'], [
    rampBoulder(490, 300, 170, 0.3, 22),
    tnt(625),
    tower(710, [{ post: 'stone', roof: 'wood', pig: 'h' }, { post: 'wood', pig: 'n' }]),
    hut(820, { post: 'wood', pig: 'n' }),
  ], 'Start the chain: plank → boulder → ramp → TNT → tower!',
  'One small push can start a big chain reaction.'),

  lvl(15, 'machines', 'Hal’s Back Door', ['hal', 'bomb', 'hal'], [
    hut(465, { post: 'ice', pig: 'n', span: 68 }),
    wall(545, 175, 'steel', G, 24),
    ledge(605, 305, 120),
    pig(600, G, 'k'),
    tnt(645),
    block(675, G - 40, 18, 80, 'wood', { isKeystone: true }),
  ], 'Steel in front and on top. Send Hal past the fort and boomerang back in!',
  'Hal curves backward, so he can hit targets from behind.'),

  lvl(16, 'machines', 'Seesaw + Pendulum', ['matilda', 'chuck', 'bomb'], [
    seesaw(490),
    pendulum(700, 240, 22, 740, 100),
    hut(755, { post: 'stone', roof: 'wood', pig: 'h', span: 100 }),
    mesa(825, 115, 86),
    pig(825, G - 115, 'n'),
  ], 'Two machines at once! Use the lever AND the wrecking ball.',
  'Machines help you move heavy things with less effort.'),

  lvl(17, 'machines', 'Bounce to the Cave', ['blues', 'red', 'bomb', 'chuck'], [
    block(680, 230, 320, 20, 'steel', { isStatic: true }),
    wall(530, 130, 'steel', 370, 22),
    tower(660, [{ post: 'ice', pig: 'n' }, { post: 'ice', pig: 'h' }]),
    hut(775, { post: 'wood', pig: 'n' }),
    pad(440, 96, -0.16),
  ], 'The cave roof is low! Bounce under and split The Blues inside the cave.',
  'Low, flat shots fly under things; high shots go over them.'),

  lvl(18, 'machines', 'Grand Gadget Machine', ['chuck', 'matilda', 'bomb', 'terence'], [
    rampBoulder(460, 290, 165, 0.3, 22),
    tnt(590),
    pendulum(700, 210, 23, 730, 80),
    tower(705, [{ post: 'stone', roof: 'wood', pig: 'h', span: 105 }, { post: 'wood', roof: 'ice', pig: 'n' }]),
    hut(815, { post: 'stone', roof: 'wood', pig: 'k', span: 92 }),
    egg(820, 200),
  ], 'The Grand Gadget! Ramp, TNT and pendulum all at once.',
  'Engineers plan chain reactions step by step.'),
];

/* ============================== WORLD 3 · MOON CRATER (0.44×) ============================== */
const MOON: SlingLevel[] = [
  lvl(19, 'moon', 'Far Side Outpost', ['red', 'chuck', 'blues'], [
    hut(820, { post: 'ice', pig: 'n' }),
    tower(920, [{ post: 'wood', pig: 'h' }]),
  ], 'The outpost is far away! On the Moon, a gentle shot flies a long way.',
  'Weak gravity lets birds fly farther with less power.'),

  lvl(20, 'moon', 'Crater Rim Towers', ['blues', 'bomb', 'chuck'], [
    mesa(650, 120, 120),
    hut(650, { base: G - 120, post: 'ice', pig: 'n' }),
    mesa(820, 180, 120),
    hut(820, { base: G - 180, post: 'wood', pig: 'h' }),
    hut(920, { post: 'ice', pig: 'n' }),
  ], 'Forts sit up on tall crater rims. Aim a bit higher!',
  'To hit something higher up, you need a taller arc.'),

  lvl(21, 'moon', 'Moon Rock Bunker', ['bomb', 'terence', 'blues'], [
    hut(600, { post: 'stone', roof: 'ice', pig: 'n', key: true }),
    tower(755, [{ post: 'stone', roof: 'stone', pig: 'h', span: 100 }, { post: 'stone', roof: 'ice', pig: 'h' }]),
    hut(885, { post: 'ice', roof: 'ice', pig: 'n' }),
  ], 'Moon rock is tough. Bring the heavy birds!',
  'Mass stays the same on the Moon even though weight is less.'),

  lvl(22, 'moon', 'Low-G Air Jets', ['blues', 'chuck', 'terence'], [
    wall(545, 140, 'steel', G, 24),
    hut(645, { post: 'wood', roof: 'ice', pig: 'n', key: true }),
    ledge(765, 260, 160),
    hut(765, { base: 251, post: 'ice', pig: 'n', h: 70 }),
    hut(775, { post: 'stone', roof: 'wood', pig: 'h' }),
    wind(400, 160, 110, 310, 420),
  ], 'The air jet lifts light birds up high. Heavy birds barely rise!',
  'The same push moves light things more than heavy things (F = m × a).'),

  lvl(23, 'moon', 'Floating Pendulums', ['chuck', 'blues', 'bomb'], [
    hut(565, { post: 'ice', roof: 'ice', pig: 'n', span: 72 }),
    pendulum(640, 230, 22, 680, 90),
    pendulum(820, 230, 22, 860, 90),
    hut(700, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(880, { post: 'stone', roof: 'ice', pig: 'h' }),
  ], 'Moon pendulums swing slowly. Cut both ropes!',
  'In low gravity, pendulums swing slower.'),

  lvl(24, 'moon', 'Lunar Orbit Boomerang', ['hal', 'matilda', 'bomb'], [
    wall(650, 200, 'steel', G, 24),
    hut(760, { post: 'wood', pig: 'h' }),
    tnt(830),
    hut(900, { post: 'ice', pig: 'n' }),
  ], 'Float Hal over the wall and curve back into the TNT!',
  'Low gravity gives Hal more time in the air to curve.'),

  lvl(25, 'moon', 'Moon Seesaw Rocket', ['matilda', 'chuck', 'bomb'], [
    seesaw(520),
    mesa(800, 220, 140),
    hut(800, { base: G - 220, post: 'ice', pig: 'k', h: 70 }),
    hut(915, { post: 'wood', pig: 'h' }),
  ], 'In low gravity the seesaw boulder flies super high!',
  'Less gravity means launched things go higher.'),

  lvl(26, 'moon', 'Crystal Dome City', ['blues', 'blues', 'bomb', 'red'], [
    hut(620, { post: 'ice', pig: 'n' }),
    tower(740, [{ post: 'ice', pig: 'n' }, { post: 'ice', pig: 'h' }]),
    hut(860, { post: 'ice', pig: 'n' }),
    hut(950, { post: 'ice', pig: 'n', span: 60 }),
  ], 'Five ice domes! Split The Blues to hit lots at once.',
  'Spreading out covers a wide area.'),

  lvl(27, 'moon', 'Moon King Space Base', ['terence', 'matilda', 'blues', 'bomb'], [
    tnt(760),
    tower(760, [{ post: 'stone', roof: 'wood', span: 120, h: 86 }, { post: 'ice', pig: 'k', span: 100 }]),
    hut(620, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(900, { post: 'stone', roof: 'ice', pig: 'h' }),
    pendulum(720, 200, 22, 760, 70),
    egg(940, 180),
  ], 'The Moon King’s base! TNT in the basement and a wrecking ball above.',
  'Use everything you learned on the Moon!'),
];

/* ============================== WORLD 4 · GIANT VOLCANO (1.48×) ============================== */
const VOLCANO: SlingLevel[] = [
  lvl(28, 'volcano', 'Lava Rock Huts', ['red', 'chuck', 'bomb'], [
    hut(545, { post: 'wood', roof: 'stone', pig: 'h' }),
    hut(645, { post: 'wood', pig: 'n' }),
  ], 'Heavy gravity pulls birds down fast. Aim high with lots of power!',
  'Stronger gravity bends the path down sooner.'),

  lvl(29, 'volcano', 'Basalt Tower', ['terence', 'bomb', 'chuck'], [
    hut(465, { post: 'wood', roof: 'stone', pig: 'h', key: true }),
    tower(595, [{ post: 'stone', roof: 'stone', pig: 'h', span: 100 }, { post: 'wood', pig: 'n', top: 'n' }]),
  ], 'A basalt tower! Terence’s mass smashes stone.',
  'Momentum = mass × speed. Heavy birds hit harder.'),

  lvl(30, 'volcano', 'Updraft Over the Wall', ['matilda', 'blues', 'bomb'], [
    wall(510, 170, 'steel', G, 26),
    hut(605, { post: 'wood', pig: 'h' }),
    hut(705, { post: 'stone', roof: 'wood', pig: 'n' }),
    wind(360, 150, 120, 320, 900),
  ], 'Ride the hot air updraft over the steel wall!',
  'Hot air rises, and it can lift birds with it.'),

  lvl(31, 'volcano', 'Volcano Ramp Rush', ['chuck', 'red', 'bomb'], [
    rampBoulder(410, 330, 155, 0.3, 22),
    hut(525, { post: 'stone', roof: 'wood', pig: 'h' }),
    hut(620, { post: 'wood', pig: 'n' }),
  ], 'Heavy gravity makes the boulder roll extra fast!',
  'More gravity = more stored energy = faster roll.'),

  lvl(32, 'volcano', 'Obsidian Pendulums', ['blues', 'bomb', 'terence'], [
    pendulum(505, 240, 22, 535, 100),
    pendulum(615, 240, 22, 645, 100),
    hut(545, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(650, { post: 'stone', roof: 'ice', pig: 'k', span: 92 }),
  ], 'Two heavy wrecking balls! Slice the ropes.',
  'Things fall faster and harder in heavy gravity.'),

  lvl(33, 'volcano', 'Magma Cellar', ['red', 'blues', 'bomb'], [
    tnt(545),
    hut(545, { post: 'stone', roof: 'wood', span: 110, h: 86 }),
    hut(545, { base: G - 104, post: 'ice', pig: 'h', top: 'n' }),
    hut(650, { post: 'wood', pig: 'n' }),
  ], 'A TNT crate glows in the cellar. Blast it!',
  'Explosions push blocks outward in every direction.'),

  lvl(34, 'volcano', 'Lava Bounce', ['red', 'chuck', 'bomb'], [
    block(615, 300, 220, 18, 'steel', { isStatic: true }),
    hut(595, { post: 'ice', pig: 'n' }),
    tnt(675),
    hut(745, { post: 'wood', pig: 'h' }),
    pad(380, 96, -0.2, 1.3),
  ], 'Bounce under the steel roof in heavy gravity!',
  'A bounce pad gives the bird new upward speed.'),

  lvl(35, 'volcano', 'Twin Cone Castles', ['terence', 'bomb', 'chuck', 'matilda'], [
    tower(510, [{ post: 'stone', roof: 'wood', pig: 'h' }, { post: 'wood', pig: 'n' }]),
    tower(635, [{ post: 'stone', roof: 'wood', pig: 'h' }, { post: 'wood', top: 'k' }]),
  ], 'Two volcano castles! One bird each — make them count.',
  'Plan your shots: easiest target first, then the hardest.'),

  lvl(36, 'volcano', 'Volcano Citadel', ['chuck', 'matilda', 'bomb', 'terence'], [
    rampBoulder(395, 325, 145, 0.3, 21),
    tnt(500),
    tower(565, [{ post: 'stone', roof: 'wood', pig: 'h', span: 96 }, { post: 'wood', roof: 'ice', pig: 'n' }]),
    hut(655, { post: 'stone', roof: 'wood', pig: 'k', span: 90 }),
    wind(290, 160, 90, 300, 700),
    egg(655, 250),
  ], 'The Volcano Citadel! Ramp, TNT, updraft and a King.',
  'Heavy gravity champion! Use every trick.'),
];

/* ============================== WORLD 5 · RED MARS (0.38×) ============================== */
const MARS: SlingLevel[] = [
  lvl(37, 'mars', 'Rover Landing Site', ['red', 'chuck', 'blues'], [
    hut(780, { post: 'ice', pig: 'n' }),
    hut(900, { post: 'wood', pig: 'h' }),
  ], 'Welcome to Mars! Gravity is only 38% of Earth — use gentle power.',
  'Mars is smaller than Earth, so it pulls less.'),

  lvl(38, 'mars', 'Dust Devil Lift', ['blues', 'chuck', 'bomb'], [
    wall(560, 160, 'steel', G, 24),
    mesa(780, 200, 140),
    hut(780, { base: G - 200, post: 'ice', pig: 'h', h: 70 }),
    hut(900, { post: 'wood', pig: 'n' }),
    wind(380, 150, 110, 320, 380),
  ], 'A spinning dust devil lifts birds up! Ride it to the high fort.',
  'Wind pushes light things more than heavy things.'),

  lvl(39, 'mars', 'Red Rock Canyon', ['terence', 'bomb', 'chuck'], [
    hut(555, { post: 'stone', roof: 'wood', pig: 'h', key: true }),
    tower(700, [{ post: 'stone', roof: 'stone', pig: 'h', span: 100 }, { post: 'stone', roof: 'wood', pig: 'n' }]),
    tower(860, [{ post: 'wood', pig: 'h' }, { post: 'wood', pig: 'n' }]),
  ], 'Red rock forts. Heavy birds for stone, Chuck for wood!',
  'Match the bird to the material.'),

  lvl(40, 'mars', 'Olympus Mons Peak', ['matilda', 'blues', 'bomb'], [
    hut(535, { post: 'ice', roof: 'ice', pig: 'h' }),
    mesa(820, 260, 160),
    hut(820, { base: G - 260, post: 'wood', pig: 'k', span: 96, h: 70 }),
    hut(660, { post: 'ice', pig: 'n' }),
  ], 'Olympus Mons is the tallest volcano in the solar system! Hit the King on top.',
  'On Mars a high lob floats a long time.'),

  lvl(41, 'mars', 'Martian Pendulums', ['chuck', 'blues', 'bomb'], [
    pendulum(660, 220, 22, 700, 80),
    pendulum(840, 220, 22, 880, 80),
    hut(720, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(900, { post: 'stone', roof: 'ice', pig: 'h', span: 70 }),
  ], 'Cut the ropes so the wrecking balls drop on the forts.',
  'In low gravity, things fall slowly but still fall!'),

  lvl(42, 'mars', 'Crater Trampoline', ['red', 'chuck', 'bomb'], [
    block(720, 240, 330, 20, 'steel', { isStatic: true }),
    wall(565, 135, 'steel', 385, 22),
    hut(660, { post: 'ice', pig: 'n' }),
    tnt(760),
    hut(860, { post: 'wood', pig: 'h' }),
    pad(460, 96, -0.12),
  ], 'Skip under the cave roof using the bounce pad!',
  'Low, flat shots pass under ceilings.'),

  lvl(43, 'mars', 'Hal’s Mars Orbit', ['hal', 'bomb', 'hal'], [
    hut(565, { post: 'ice', pig: 'n', span: 70 }),
    wall(660, 210, 'steel', G, 24),
    ledge(725, 270, 130),
    pig(720, G, 'k'),
    tnt(765),
    block(795, G - 40, 18, 80, 'wood'),
  ], 'The front and roof are steel. Boomerang in from behind!',
  'Hal flies past, then curves back.'),

  lvl(44, 'mars', 'Mars Colony Domes', ['blues', 'blues', 'bomb', 'red'], [
    hut(525, { post: 'ice', roof: 'ice', pig: 'h' }),
    hut(640, { post: 'ice', pig: 'n' }),
    hut(750, { post: 'ice', pig: 'h' }),
    tower(860, [{ post: 'ice', pig: 'n' }, { post: 'ice', pig: 'n' }]),
  ], 'A colony of glass domes. Blues shatter glass best!',
  'Three little birds spread out to cover more area.'),

  lvl(45, 'mars', 'Martian Mega Base', ['terence', 'matilda', 'chuck', 'bomb'], [
    tnt(700),
    tower(700, [{ post: 'stone', roof: 'wood', span: 120, h: 86 }, { post: 'wood', pig: 'k', span: 100 }]),
    mesa(880, 180, 120),
    hut(880, { base: G - 180, post: 'ice', pig: 'h' }),
    hut(560, { post: 'wood', pig: 'h' }),
    wind(380, 160, 100, 300, 360),
    egg(920, 160),
  ], 'The Martian Mega Base! Dust devil, TNT and a King.',
  'You are a Mars physics champion!'),
];

/* ============================== WORLD 6 · CORAL REEF (water drag) ============================== */
const REEF: SlingLevel[] = [
  lvl(46, 'reef', 'Seaweed Shacks', ['red', 'chuck', 'blues'], [
    hut(560, { post: 'wood', pig: 'n' }),
    hut(660, { post: 'ice', pig: 'h' }),
  ], 'Underwater! The water slows birds down, so pull extra hard.',
  'Water pushes back on moving things. That is called drag.'),

  lvl(47, 'reef', 'Bubble Column', ['blues', 'chuck', 'bomb'], [
    wall(500, 150, 'steel', G, 24),
    mesa(640, 160, 120),
    hut(640, { base: G - 160, post: 'ice', pig: 'h', h: 70 }),
    wind(360, 150, 100, 320, 520),
  ], 'Rising bubbles lift birds up. Ride them over the wall!',
  'Bubbles rise because water pushes up on them (buoyancy).'),

  lvl(48, 'reef', 'Coral Castle', ['terence', 'bomb', 'chuck'], [
    hut(465, { post: 'wood', roof: 'stone', pig: 'h', key: true }),
    tower(590, [{ post: 'stone', roof: 'stone', pig: 'h', span: 100 }, { post: 'wood', pig: 'n' }]),
  ], 'Coral stone is tough. Bring heavy Terence!',
  'Heavy birds keep going through water better than light ones.'),

  lvl(49, 'reef', 'Sunken Ship TNT', ['red', 'blues', 'bomb'], [
    tnt(590),
    hut(590, { post: 'wood', roof: 'wood', span: 110, h: 86 }),
    hut(590, { base: G - 104, post: 'ice', pig: 'h', top: 'n' }),
    hut(700, { post: 'wood', pig: 'n' }),
  ], 'A sunken ship with TNT in the hold!',
  'Explosions work underwater too!'),

  lvl(50, 'reef', 'Kelp Pendulums', ['chuck', 'blues', 'bomb'], [
    pendulum(520, 240, 22, 560, 110),
    pendulum(650, 240, 22, 690, 110),
    hut(580, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(700, { post: 'stone', roof: 'ice', pig: 'h' }),
  ], 'Cut the kelp ropes to drop the rocks!',
  'Drag slows the swinging rocks, but gravity still wins.'),

  lvl(51, 'reef', 'Clam Shell Bounce', ['red', 'chuck', 'bomb'], [
    block(610, 280, 240, 18, 'steel', { isStatic: true }),
    hut(590, { post: 'ice', pig: 'n' }),
    tnt(680),
    pad(400, 90, -0.16, 1.35),
  ], 'Bounce off the giant clam to get under the rock shelf!',
  'A bounce gives back energy that drag took away.'),

  lvl(52, 'reef', 'Hal the Dolphin', ['hal', 'bomb', 'hal'], [
    wall(500, 190, 'steel', G, 24),
    ledge(555, 300, 110),
    pig(550, G, 'k'),
    tnt(590),
    block(620, G - 40, 18, 80, 'wood'),
  ], 'Swim Hal past the reef wall and boomerang back!',
  'Hal curves back to hit from behind.'),

  lvl(53, 'reef', 'Pearl Tower', ['blues', 'terence', 'chuck', 'bomb'], [
    hut(485, { post: 'ice', roof: 'ice', pig: 'h', key: true }),
    tower(610, [{ post: 'ice', pig: 'n' }, { post: 'wood', pig: 'h' }, { post: 'ice', top: 'n' }]),
  ], 'The Pearl Tower! Three floors of piggies.',
  'Knock out low supports so the top falls.'),

  lvl(54, 'reef', 'Atlantis Palace', ['terence', 'matilda', 'chuck', 'bomb'], [
    tnt(600),
    tower(600, [{ post: 'stone', roof: 'wood', span: 110, h: 86 }, { post: 'wood', pig: 'k', span: 96 }]),
    hut(720, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(480, { post: 'ice', pig: 'n' }),
    wind(340, 160, 80, 300, 500),
    egg(720, 240),
  ], 'The lost palace of Atlantis! Drag, bubbles and a King.',
  'You mastered drag and buoyancy!'),
];

/* ============================== WORLD 7 · JUPITER STORM (2.5×) ============================== */
const JUPITER: SlingLevel[] = [
  lvl(55, 'jupiter', 'Gas Giant Landing', ['red', 'chuck', 'blues'], [
    hut(420, { post: 'wood', pig: 'n' }),
    hut(500, { post: 'ice', pig: 'h', span: 60 }),
  ], 'Jupiter pulls 2.5× harder than Earth! Forts are close — aim high, pull hard.',
  'Jupiter is the biggest planet, so it has the strongest pull.'),

  lvl(56, 'jupiter', 'Storm Shield', ['matilda', 'bomb', 'red'], [
    wall(360, 110, 'steel', G, 22),
    hut(440, { post: 'wood', pig: 'h', span: 70 }),
    hut(520, { post: 'ice', pig: 'n', span: 60 }),
  ], 'A steel wall up close! In strong gravity, a high lob drops fast behind it.',
  'Strong gravity makes arcs short and steep.'),

  lvl(57, 'jupiter', 'Great Red Spot Lift', ['blues', 'chuck', 'bomb'], [
    wall(360, 150, 'steel', G, 22),
    mesa(470, 150, 100),
    hut(470, { base: G - 150, post: 'ice', pig: 'h', span: 70, h: 64 }),
    wind(250, 120, 90, 350, 1500),
  ], 'The Great Red Spot storm lifts birds! Ride it up.',
  'A strong wind can fight even strong gravity.'),

  lvl(58, 'jupiter', 'Heavy Metal Fort', ['terence', 'bomb', 'terence'], [
    hut(350, { post: 'stone', roof: 'wood', pig: 'h', span: 68, key: true }),
    tower(455, [{ post: 'stone', roof: 'stone', pig: 'h', span: 90 }, { post: 'stone', roof: 'wood', pig: 'n', span: 80 }]),
  ], 'Stone fort on Jupiter. Heavy hitters only!',
  'Heavy birds carry lots of momentum.'),

  lvl(59, 'jupiter', 'Jupiter Ramp', ['chuck', 'bomb', 'red'], [
    rampBoulder(330, 350, 130, 0.3, 20),
    hut(460, { post: 'wood', roof: 'stone', pig: 'h', span: 80 }),
  ], 'In huge gravity, the boulder zooms down the ramp!',
  'More gravity, more stored energy.'),

  lvl(60, 'jupiter', 'Storm Pendulum', ['chuck', 'blues', 'bomb'], [
    pendulum(420, 260, 22, 450, 130),
    hut(460, { post: 'stone', roof: 'ice', pig: 'h', span: 80 }),
    hut(540, { post: 'wood', pig: 'n', span: 60 }),
  ], 'Cut the rope — the rock falls FAST on Jupiter!',
  'In strong gravity, falling things speed up quickly.'),

  lvl(61, 'jupiter', 'Moon Io Bounce', ['red', 'chuck', 'bomb'], [
    block(460, 330, 180, 18, 'steel', { isStatic: true }),
    hut(450, { post: 'ice', pig: 'n', span: 70 }),
    tnt(520),
    pad(300, 80, -0.3, 1.35),
  ], 'Bounce off the pad to slide under the shelf!',
  'Bounce pads turn downward speed into upward speed.'),

  lvl(62, 'jupiter', 'Cloud Band Towers', ['blues', 'terence', 'chuck'], [
    tower(400, [{ post: 'ice', pig: 'n', span: 70 }, { post: 'ice', pig: 'n', span: 70 }]),
    tower(510, [{ post: 'wood', pig: 'h', span: 70 }, { post: 'wood', top: 'n', span: 70 }]),
  ], 'Two towers in the clouds. Ice first, then wood!',
  'Plan which bird goes to which tower.'),

  lvl(63, 'jupiter', 'King of the Giants', ['terence', 'matilda', 'bomb', 'chuck'], [
    tnt(430),
    tower(430, [{ post: 'stone', roof: 'wood', span: 100, h: 80 }, { post: 'wood', pig: 'k', span: 90 }]),
    hut(540, { post: 'stone', roof: 'ice', pig: 'h', span: 70 }),
    wind(240, 140, 80, 330, 1300),
    egg(540, 280),
  ], 'The King of the Giants! Use the storm and the TNT.',
  'You beat the strongest gravity in the solar system!'),
];

/* ============================== WORLD 8 · FROSTY COMET (0.18×) ============================== */
const COMET: SlingLevel[] = [
  lvl(64, 'comet', 'Comet Touchdown', ['red', 'chuck', 'blues'], [
    hut(760, { post: 'ice', pig: 'n' }),
    hut(880, { post: 'ice', pig: 'h' }),
  ], 'Comet gravity is tiny! Pull back just a little bit.',
  'Tiny objects have tiny gravity.'),

  lvl(65, 'comet', 'Ice Spire', ['chuck', 'blues', 'red'], [
    tower(780, [{ post: 'ice', pig: 'n' }, { post: 'ice', pig: 'n' }, { post: 'ice', top: 'h' }]),
  ], 'A tall ice spire. Blocks fall in slow motion here!',
  'Weak gravity makes everything fall slowly.'),

  lvl(66, 'comet', 'Frozen Bunker', ['bomb', 'terence', 'blues'], [
    hut(610, { post: 'ice', roof: 'stone', pig: 'h', key: true }),
    tower(760, [{ post: 'stone', roof: 'stone', pig: 'h', span: 100 }, { post: 'stone', roof: 'ice', pig: 'h' }]),
    hut(900, { post: 'ice', pig: 'n', span: 70 }),
  ], 'Frozen stone bunker. Blast it with Bomb!',
  'Explosions push just as hard even in low gravity.'),

  lvl(67, 'comet', 'Comet Tail Jets', ['blues', 'terence', 'chuck'], [
    wall(555, 150, 'steel', G, 24),
    ledge(765, 241, 145),
    hut(765, { base: 232, post: 'ice', pig: 'h', h: 64 }),
    hut(770, { post: 'wood', pig: 'n', span: 84 }),
    wind(390, 150, 100, 320, 240),
  ], 'Gas jets shoot out of the comet. Light birds float right up!',
  'Comets shoot out gas jets when they warm up near the Sun.'),

  lvl(68, 'comet', 'Drifting Boulders', ['chuck', 'blues', 'bomb'], [
    pendulum(660, 220, 22, 700, 80),
    pendulum(840, 220, 22, 880, 80),
    hut(720, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(900, { post: 'stone', roof: 'ice', pig: 'h', span: 70 }),
  ], 'Slow-motion wrecking balls! Cut both ropes.',
  'Tiny gravity = super slow falling.'),

  lvl(69, 'comet', 'Orbit Boomerang', ['hal', 'bomb', 'hal'], [
    hut(475, { post: 'ice', pig: 'n', span: 68 }),
    wall(560, 215, 'steel', G, 24),
    ledge(615, 265, 110),
    pig(610, G, 'k'),
    tnt(655),
    block(685, G - 40, 18, 80, 'wood'),
  ], 'Float Hal way past the fort and curve him back in!',
  'Hal’s boomerang works great when he can float.'),

  lvl(70, 'comet', 'Crystal Field', ['blues', 'red', 'bomb'], [
    hut(620, { post: 'ice', pig: 'n', span: 70 }),
    hut(720, { post: 'ice', pig: 'h', span: 70 }),
    hut(820, { post: 'ice', pig: 'n', span: 70 }),
    hut(910, { post: 'ice', pig: 'n', span: 60 }),
  ], 'A whole field of crystal huts. Split and shatter!',
  'Spread your shots wide.'),

  lvl(71, 'comet', 'Seesaw Space Launch', ['matilda', 'chuck', 'bomb'], [
    seesaw(520),
    mesa(800, 180, 140),
    hut(800, { base: G - 180, post: 'ice', pig: 'h', h: 64 }),
    hut(920, { post: 'wood', pig: 'n', span: 70 }),
  ], 'On a comet the seesaw boulder flies up to space!',
  'With tiny gravity, a small push goes a long way.'),

  lvl(72, 'comet', 'Galaxy Champion', ['terence', 'matilda', 'blues', 'chuck', 'bomb'], [
    tnt(760),
    tower(760, [{ post: 'stone', roof: 'wood', span: 120, h: 86 }, { post: 'wood', pig: 'k', span: 100 }, { post: 'ice', top: 'h' }]),
    hut(620, { post: 'stone', roof: 'ice', pig: 'h' }),
    hut(900, { post: 'ice', pig: 'h', span: 70 }),
    pendulum(720, 160, 22, 760, 50),
    wind(400, 150, 100, 320, 240),
    egg(930, 150),
  ], 'The final mission! Become the Galaxy Physics Champion!',
  'You have mastered gravity on 8 worlds!'),
];

export const PRO_LEVELS: SlingLevel[] = [
  ...MEADOW,
  ...MACHINES,
  ...MOON,
  ...VOLCANO,
  ...MARS,
  ...REEF,
  ...JUPITER,
  ...COMET,
];

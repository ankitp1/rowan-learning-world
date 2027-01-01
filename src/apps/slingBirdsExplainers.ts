/**
 * Spoken & visual science explainers for Sling Birds: Angles & Physics Lab.
 *
 * Gives 5-year-old players clear audio guidance:
 * 1. At the start of every Gravity World — what changed in the physics and why it matters for aiming.
 * 2. Every time a level (or bird in the slingshot) asks the player to do something new —
 *    what the new bird, block, simple machine, or planet force does and why it matters.
 * 3. On demand via the "Explain Level" button on any of the 72 missions.
 */
import {
  BIRD_ROSTER,
  GRAVITY_WORLDS,
  SLING_BIRDS_LEVELS,
  type BirdType,
  type GravityWorldId,
  type SlingLevel,
} from './slingBirdsLogic';

export interface WorldExplainer {
  world: GravityWorldId;
  headline: string;
  whatIsDifferent: string;
  whyItMatters: string;
  spokenScript: string;
}

export type MechanicExplainerId =
  | 'bird_red'
  | 'bird_blues'
  | 'bird_chuck'
  | 'bird_matilda'
  | 'bird_bomb'
  | 'bird_terence'
  | 'bird_hal'
  | 'mat_tnt'
  | 'mat_steel_shield'
  | 'mech_high_mesa'
  | 'mech_golden_egg'
  | 'mech_ramp'
  | 'mech_seesaw'
  | 'mech_pendulum'
  | 'mech_bounce_pad'
  | 'wind_lunar_jet'
  | 'wind_volcano_updraft'
  | 'wind_mars_dust_devil'
  | 'wind_reef_bubbles'
  | 'wind_jupiter_storm'
  | 'wind_comet_jet';

export interface MechanicExplainer {
  id: MechanicExplainerId;
  badge: string;
  title: string;
  whatIsDifferent: string;
  whyItMatters: string;
  spokenScript: string;
}

export const WORLD_EXPLAINERS: Record<GravityWorldId, WorldExplainer> = {
  meadow: {
    world: 'meadow',
    headline: 'World 1: Sunny Meadow — Normal Earth Gravity!',
    whatIsDifferent:
      'Gravity pulls at normal Earth strength (1.0×), curving every shot into a smooth rainbow arc.',
    whyItMatters:
      'A 45° angle flies the farthest, and knocking out bottom wooden legs lets gravity crash the whole roof down for you!',
    spokenScript:
      'Welcome to Sunny Meadow! Here gravity pulls just like on Earth. That matters because a 45 degree angle flies the farthest, and if you knock out the bottom legs of a tall cabin, gravity pulls the whole roof crashing down!',
  },
  machines: {
    world: 'machines',
    headline: 'World 2: Gadget Canyon — Simple Machines!',
    whatIsDifferent:
      'These forts are guarded by steel ramps, seesaw levers, swinging wrecking balls, and purple bounce pads.',
    whyItMatters:
      'Direct shots often cannot break everything — hit the machine trigger so one small push starts a giant chain reaction!',
    spokenScript:
      'Welcome to Gadget Canyon! What is different here is simple machines, like ramps, seesaws, swinging wrecking balls, and bounce pads. That matters because you do not need to smash every wall yourself. Trigger the machine so one small push starts a big chain reaction!',
  },
  moon: {
    world: 'moon',
    headline: 'World 3: Moon Crater — Weak Lunar Gravity!',
    whatIsDifferent:
      'The Moon is much smaller than Earth, so its gravity pulls less than half as hard (0.44×).',
    whyItMatters:
      'Full-power shots will sail right over the fort! Pull back gentler and aim lower so your birds glide onto the target.',
    spokenScript:
      'Welcome to Moon Crater! The Moon is smaller than Earth, so gravity pulls less than half as hard here. That matters because your birds float way farther in the sky. Use gentler power and lower angles so you do not sail right over the fort!',
  },
  volcano: {
    world: 'volcano',
    headline: 'World 4: Giant Volcano — Heavy Gravity!',
    whatIsDifferent:
      'This massive volcano world pulls almost one-and-a-half times harder than Earth (1.48×).',
    whyItMatters:
      'Low shots get pulled into the dirt early! Aim higher (around 50° to 60°) and pull strong power to reach the forts.',
    spokenScript:
      'Welcome to Giant Volcano! What is different here is heavy gravity pulling your birds down super fast. That matters because flat shots will drop into the ground early. Aim higher up, around 50 to 60 degrees, and pull strong power!',
  },
  mars: {
    world: 'mars',
    headline: 'World 5: Red Mars — Long Canyon Glides!',
    whatIsDifferent:
      'The Red Planet pulls only 38% as hard as Earth (0.38×), with wide rusty canyons and spinning dust devils.',
    whyItMatters:
      'Even a medium pull floats all the way across the screen — watch your aiming dots and let Mars gravity carry you!',
    spokenScript:
      'Welcome to Red Mars! Mars is smaller than Earth, so gravity pulls gently at just 38 percent. That matters because even a gentle pull carries your bird across wide red canyons. Watch the aiming dots carefully so you land right on the fort!',
  },
  reef: {
    world: 'reef',
    headline: 'World 6: Coral Reef — Underwater Drag & Bubbles!',
    whatIsDifferent:
      'You are shooting underwater! Water floats birds a bit (0.62×), AND water pushes back to slow fast shots down (drag).',
    whyItMatters:
      'Because water drag steals your speed mid-swim, pull extra power or ride rising bubble streams to reach distant coral forts!',
    spokenScript:
      'Splash! Welcome to Coral Reef! What is different underwater is drag. Water pushes back against moving birds and slows them down as they swim. That matters because gentle shots lose speed and stop short, so pull extra hard!',
  },
  jupiter: {
    world: 'jupiter',
    headline: 'World 7: Jupiter Storm — Monster 2.5× Gravity!',
    whatIsDifferent:
      'Jupiter is the biggest planet in our solar system, pulling two-and-a-half times harder than Earth (2.5×)!',
    whyItMatters:
      'Birds drop like heavy rocks! Forts sit much closer, and you must aim high with nearly 100% power.',
    spokenScript:
      'Welcome to Jupiter Storm! Jupiter is the biggest planet in our solar system, so gravity pulls two and a half times harder than Earth! That matters because birds fall steep and fast. Aim high up and pull full 100 percent power!',
  },
  comet: {
    world: 'comet',
    headline: 'World 8: Frosty Comet — Tiny Space Gravity!',
    whatIsDifferent:
      'An icy comet is tiny compared to a planet, so its gravity is super weak (0.18×) — blocks even fall in slow motion!',
    whyItMatters:
      'Pull back just a tiny bit! Strong shots will zoom straight off into deep space instead of curving down.',
    spokenScript:
      'Welcome to Frosty Comet! A comet is tiny compared to a planet, so gravity here is super weak and everything falls in slow motion. That matters because a big pull will shoot straight into space. Use a tiny, gentle pull to float right onto the crystals!',
  },
};

export const MECHANIC_EXPLAINERS: Record<MechanicExplainerId, MechanicExplainer> = {
  bird_red: {
    id: 'bird_red',
    badge: '🐦',
    title: 'Red’s Sonic Chirp & Bottom Legs',
    whatIsDifferent: 'Red is loaded in the slingshot, facing a two-story wooden cabin.',
    whyItMatters:
      'Tap anywhere while Red is in mid-air for a Sonic Chirp push, and aim at bottom legs so the top floor collapses!',
    spokenScript:
      'New move! While Red is flying through the air, you can tap the screen before he hits to unleash a Sonic Chirp push. Aim low at the bottom legs so the top floor comes crashing down!',
  },
  bird_blues: {
    id: 'bird_blues',
    badge: '🐦🐦🐦',
    title: 'Split The Blues Against Blue Ice!',
    whatIsDifferent:
      'Blue Ice blocks and a hard-hat piggy are ahead, and The Blues are in your slingshot.',
    whyItMatters:
      'Tap the screen mid-air before impact to split into 3 birds! Three birds cover wide roofs and shatter fragile blue ice.',
    spokenScript:
      'Something new! Those shiny blue blocks are fragile ice, and one piggy wears a hard hat. Launch The Blues high, then tap the screen in mid air before you hit anything to split into three birds and shower all the ice huts at once!',
  },
  bird_chuck: {
    id: 'bird_chuck',
    badge: '⚡',
    title: 'Yellow Chuck’s Wood-Slicing Turbo Dash!',
    whatIsDifferent:
      'Triangular yellow Chuck is up first against thick wooden walls.',
    whyItMatters:
      'Tap mid-air to rocket Chuck forward in a straight speed dash that deals triple damage to wood!',
    spokenScript:
      'Meet yellow Chuck! What is new with Chuck is his Turbo Speed Dash. Point him toward wooden pillars, then tap the screen in mid air to zoom forward fast and slice straight through wood!',
  },
  mech_high_mesa: {
    id: 'mech_high_mesa',
    badge: '⛰️',
    title: 'High Lookout Platform',
    whatIsDifferent: 'A second piggy is perched way up high on a steel cliff platform.',
    whyItMatters:
      'Flat shots pass underneath high cliffs — save one bird to aim at a steeper angle so your arc climbs up to the ledge!',
    spokenScript:
      'Look up high! There is also a lookout fort perched on a tall cliff. Save a bird and tilt your angle higher so your shot climbs all the way up to that top platform!',
  },
  bird_matilda: {
    id: 'bird_matilda',
    badge: '🥚',
    title: 'Matilda’s Top-Down Egg Bomb!',
    whatIsDifferent:
      'A tall gray wall shields the front of the huts, and white Matilda is in the slingshot.',
    whyItMatters:
      'Low shots get blocked by the shield! Lob Matilda high over the wall, then tap mid-air right above the fort to drop an Egg Bomb straight down.',
    spokenScript:
      'New strategy! A tall stone shield blocks low shots from the front. Launch white Matilda in a high arc over the wall, then tap the screen right when she is above the huts to drop an explosive Egg Bomb straight down!',
  },
  bird_bomb: {
    id: 'bird_bomb',
    badge: '💣',
    title: 'Black Bomb vs. Heavy Gray Stone!',
    whatIsDifferent:
      'This bunker is built of thick gray stone sheltering a tough crowned King Piggy.',
    whyItMatters:
      'Light birds bounce right off heavy stone! Fire round black Bomb onto the stone (or tap mid-air) for a giant shockwave explosion.',
    spokenScript:
      'Watch out! Thick gray stone is too tough for light birds, and a King Piggy is hiding inside. Launch black Bomb right into the stone bunker, or tap mid air right next to it, to blow the stone walls apart!',
  },
  mat_tnt: {
    id: 'mat_tnt',
    badge: '🧨',
    title: 'Red TNT Chain-Reaction Crates!',
    whatIsDifferent: 'A bright red TNT crate is tucked inside the fortress cellar.',
    whyItMatters:
      'You do not have to break every block — one good hit on the TNT triggers a blast that blows the whole fort apart from the inside!',
    spokenScript:
      'Spot that red TNT crate in the cellar! Why that matters: if your bird or a falling block bumps the TNT, it explodes and blasts the whole fortress from the inside!',
  },
  mat_steel_shield: {
    id: 'mat_steel_shield',
    badge: '🛡️',
    title: 'Unbreakable Silver Steel Wall!',
    whatIsDifferent: 'A tall, bolted silver steel wall blocks the front door.',
    whyItMatters:
      'Nothing can break silver steel — not even bombs! Never shoot straight at steel; lob high over the top instead.',
    spokenScript:
      'Heads up! That shiny silver wall with bolts is unbreakable steel. Even bombs cannot smash through it! Do not shoot straight at the steel door. Lob high over the top and drop eggs behind it!',
  },
  bird_terence: {
    id: 'bird_terence',
    badge: '💪',
    title: 'Giant Terence’s Unstoppable Mass!',
    whatIsDifferent:
      'Huge dark-red Terence is nearly five times heavier than normal birds.',
    whyItMatters:
      'More mass means huge momentum! Terence has no tap trick — just aim him straight through towers so they topple like dominoes.',
    spokenScript:
      'Here comes giant Terence! Terence is almost five times heavier than other birds. That extra mass gives him unstoppable momentum, so he plows right through towers and knocks one tower into the next like dominoes!',
  },
  mech_golden_egg: {
    id: 'mech_golden_egg',
    badge: '🥇',
    title: 'Bonus Shiny Golden Egg!',
    whatIsDifferent: 'A glowing Golden Egg is floating above the battlefield.',
    whyItMatters:
      'Hitting a Golden Egg awards 5,000 bonus points — see if you can curve a shot through it while clearing the fort!',
    spokenScript:
      'Ooh, look for the shiny Golden Egg! If you fly a bird through the Golden Egg, you earn five thousand bonus science points!',
  },
  mech_ramp: {
    id: 'mech_ramp',
    badge: '📐',
    title: 'Boulder Ramp Trapdoor!',
    whatIsDifferent:
      'A heavy boulder rests on a wooden plank above a tilted steel ramp.',
    whyItMatters:
      'High boulders hold stored energy! Break that wooden plank so the boulder drops onto the ramp and thunders through the stone fort.',
    spokenScript:
      'Look at the boulder sitting up high above the slanted steel ramp! Break the wooden plank underneath the boulder so gravity drops it onto the ramp and rolls it straight through the fort!',
  },
  mech_seesaw: {
    id: 'mech_seesaw',
    badge: '⚖️',
    title: 'Seesaw Lever Catapult!',
    whatIsDifferent:
      'A steel seesaw beam sits on the ground with a boulder resting on its right end, and the King is up high.',
    whyItMatters:
      'Hit or drop Matilda’s Egg Bomb onto the LEFT side of the seesaw! Pushing the left side down whips the right side up like a catapult.',
    spokenScript:
      'Time for lever science! See the boulder sitting on the right side of that steel seesaw? Fly Matilda over the left side of the seesaw and tap to drop an Egg Bomb! Pushing the left side down flings the boulder up at the King!',
  },
  mech_pendulum: {
    id: 'mech_pendulum',
    badge: '⛓️',
    title: 'Swinging Wrecking-Ball Ropes!',
    whatIsDifferent: 'Heavy stone boulders are hanging from ropes right above the forts.',
    whyItMatters:
      'Fly a bird straight across the thin rope to slice it! Once the rope snaps, gravity drops the heavy wrecking ball onto the stone roof.',
    spokenScript:
      'Look up at the hanging wrecking balls! You do not have to hit the forts directly. Aim your bird right through the hanging ropes to cut them, and gravity will drop those heavy boulders straight onto the roofs!',
  },
  mech_bounce_pad: {
    id: 'mech_bounce_pad',
    badge: '🟣',
    title: 'Purple Trampoline Bank Shot!',
    whatIsDifferent:
      'A low steel cave roof blocks every high shot, and a glowing purple Bounce Pad sits on the floor in front.',
    whyItMatters:
      'Aim LOW down at the purple Bounce Pad! Your bird will bounce off the pad at a low angle and skip right under the steel ceiling.',
    spokenScript:
      'A low steel ceiling blocks the sky! See that glowing purple bounce pad on the ground? Aim low right at the purple pad so your bird bounces underneath the steel wall and slides into the cave!',
  },
  bird_hal: {
    id: 'bird_hal',
    badge: '🪃',
    title: 'Green Hal’s Boomerang Backdoor!',
    whatIsDifferent:
      'Unbreakable steel blocks BOTH the front wall and the roof — only the back side of the fort is open!',
    whyItMatters:
      'Lob green Hal high over the roof until he flies PAST the fort, then tap mid-air so he spins backward like a boomerang into the back door!',
    spokenScript:
      'Meet green Hal, the boomerang bird! Unbreakable steel guards the front and the roof, leaving only the back door open. Lob Hal high past the fort, then tap the screen once he is behind it so he curves backward into the TNT!',
  },
  wind_lunar_jet: {
    id: 'wind_lunar_jet',
    badge: '💨',
    title: 'Rising Air Jet — Light vs. Heavy Birds!',
    whatIsDifferent: 'A glowing blue column of rising air blows upward in front of the steel wall.',
    whyItMatters:
      'The same upward wind pushes light birds like The Blues way up to the high ledge, while heavy Terence barely rises and smashes the low fort!',
    spokenScript:
      'New physics force! That glowing blue column is a rising air jet. Light birds like The Blues get lifted high up over the wall, while heavy Terence barely rises at all and plows low!',
  },
  wind_volcano_updraft: {
    id: 'wind_volcano_updraft',
    badge: '🔥',
    title: 'Hot Volcano Thermal Updraft!',
    whatIsDifferent: 'Hot rising air rushes upward right in front of the tall steel shield.',
    whyItMatters:
      'Hot air rises! Fly into the updraft column to get boosted high over the steel shield even in heavy volcano gravity.',
    spokenScript:
      'Feel that hot volcano updraft! Hot air rises fast. Fly your bird into the rising air column so it lifts you right over the tall steel wall despite the heavy gravity!',
  },
  wind_mars_dust_devil: {
    id: 'wind_mars_dust_devil',
    badge: '🌪️',
    title: 'Spinning Martian Dust Devil!',
    whatIsDifferent: 'A swirling Martian whirlwind spins upward in the middle of the canyon.',
    whyItMatters:
      'Glide gently into the dust devil so it carries light birds all the way up to the high red-rock cliff!',
    spokenScript:
      'Look at that spinning Martian dust devil! Glide your bird into the whirlwind and let the rising wind float you up onto the high cliff fort!',
  },
  wind_reef_bubbles: {
    id: 'wind_reef_bubbles',
    badge: '🫧',
    title: 'Underwater Bubble Lift!',
    whatIsDifferent: 'A stream of sea bubbles rises upward beside the reef wall.',
    whyItMatters:
      'Water pushes bubbles up — that is called buoyancy! Swim into the bubble column to float right over the steel reef wall.',
    spokenScript:
      'Bubbles ahead! Underwater, rising bubbles create buoyancy that lifts your bird upward. Swim into the bubble stream to float up and over the tall reef wall!',
  },
  wind_jupiter_storm: {
    id: 'wind_jupiter_storm',
    badge: '⛈️',
    title: 'Great Red Spot Storm Winds!',
    whatIsDifferent: 'A super-powerful storm updraft roars upward in front of the wall.',
    whyItMatters:
      'Jupiter’s massive gravity pulls down hard, so ride the Great Red Spot wind column to get boosted up onto the high cliff!',
    spokenScript:
      'That is the Great Red Spot storm! Even on heavy Jupiter, those mighty storm winds push hard enough to lift your bird up over the steel wall!',
  },
  wind_comet_jet: {
    id: 'wind_comet_jet',
    badge: '☄️',
    title: 'Comet Gas Jets!',
    whatIsDifferent: 'Icy gas jets shoot upward out of the warming comet crust.',
    whyItMatters:
      'In tiny comet gravity, even a gentle gas jet lifts light birds super high, while heavy Terence stays low!',
    spokenScript:
      'Real space science! When a comet warms up, gas jets shoot out from the ice. Light birds float way up on the gas jet to reach the tall spire, while heavy Terence glides underneath!',
  },
};

const BIRD_TO_MECHANIC: Record<BirdType, MechanicExplainerId> = {
  red: 'bird_red',
  blues: 'bird_blues',
  chuck: 'bird_chuck',
  matilda: 'bird_matilda',
  bomb: 'bird_bomb',
  terence: 'bird_terence',
  hal: 'bird_hal',
};

const WORLD_WIND_MECHANIC: Partial<Record<GravityWorldId, MechanicExplainerId>> = {
  moon: 'wind_lunar_jet',
  volcano: 'wind_volcano_updraft',
  mars: 'wind_mars_dust_devil',
  reef: 'wind_reef_bubbles',
  jupiter: 'wind_jupiter_storm',
  comet: 'wind_comet_jet',
};

/** True when `level` is the opening mission of its gravity world. */
export function isFirstLevelOfWorld(
  level: SlingLevel,
  levels: SlingLevel[] = SLING_BIRDS_LEVELS
): boolean {
  const first = levels.find((l) => l.world === level.world);
  return first ? first.id === level.id : false;
}

/**
 * Returns all notable mechanics present in `level`, ordered so the most important
 * newly-introduced gameplay twist (machines & hazards -> special blocks -> lead bird)
 * is explained first.
 */
export function detectLevelMechanics(level: SlingLevel): MechanicExplainerId[] {
  const out: MechanicExplainerId[] = [];
  const add = (id: MechanicExplainerId) => {
    if (!out.includes(id)) out.push(id);
  };

  // 1. Simple machines & world-specific wind forces (must change how you aim!)
  if ((level.bouncePads ?? []).length > 0) add('mech_bounce_pad');
  if (level.blocks.some((b) => b.pivot)) add('mech_seesaw');
  if ((level.boulders ?? []).some((b) => b.ropeAnchor)) add('mech_pendulum');
  if (level.blocks.some((b) => b.isStatic && b.angle && Math.abs(b.angle) > 0.05)) {
    add('mech_ramp');
  }
  if ((level.windZones ?? []).length > 0) {
    add(WORLD_WIND_MECHANIC[level.world] ?? 'wind_lunar_jet');
  }

  // 2. Tall unbreakable standalone steel shield wall blocking horizontal shots (e.g. Lv 7, Lv 15)
  const hasSteelShieldWall = level.blocks.some(
    (b) =>
      b.isStatic &&
      b.material === 'steel' &&
      b.h >= 105 &&
      b.w <= 40 &&
      !b.angle &&
      !level.blocks.some(
        (top) =>
          top !== b &&
          top.isStatic &&
          top.material === 'steel' &&
          Math.abs(top.x - b.x) < 4 &&
          top.w >= 80
      )
  );
  // Put Hal ahead of steel shield on Hal's debut (Lv 15) since boomerang is the solution
  if (level.birds[0] === 'hal') add('bird_hal');
  if (hasSteelShieldWall) add('mat_steel_shield');

  // 3. TNT chain-reaction crates
  if (level.blocks.some((b) => b.material === 'tnt')) add('mat_tnt');

  // 4. Lead bird superpower (when leading the queue!)
  const leadBird = level.birds[0];
  if (leadBird) add(BIRD_TO_MECHANIC[leadBird]);

  // 5. Secondary new features on the field (elevated cliff mesas, golden eggs)
  const hasElevatedMesa = level.blocks.some(
    (b) => b.isStatic && b.material === 'steel' && b.w >= 85 && b.h <= 26 && b.y < 380 && !b.angle
  );
  if (hasElevatedMesa) add('mech_high_mesa');
  if (level.goldenEgg) add('mech_golden_egg');

  return out;
}

/** Quick 1-sentence voice tip when a brand-new bird hops into the slingshot mid-level. */
export function getBirdFirstLoadExplainer(bird: BirdType): MechanicExplainer {
  return MECHANIC_EXPLAINERS[BIRD_TO_MECHANIC[bird]];
}

export function getBirdMechanicId(bird: BirdType): MechanicExplainerId {
  return BIRD_TO_MECHANIC[bird];
}

/** Cleans math symbols so Web Speech / AndroidTTS pronounces numbers and degrees naturally. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/(\d+(?:\.\d+)?)\s*×\s*G\b/gi, '$1 times gravity')
    .replace(/(\d+(?:\.\d+)?)\s*×/g, '$1 times')
    .replace(/(\d+)\s*°\s*[–-]\s*(\d+)\s*°/g, '$1 to $2 degrees')
    .replace(/~(\d+)\s*°/g, 'about $1 degrees')
    .replace(/(\d+)\s*°/g, '$1 degrees')
    .replace(/→/g, ', then ')
    .replace(/F\s*=\s*m\s*[×x*]\s*a/gi, 'force equals mass times acceleration')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface LevelEntryAudioPlan {
  worldExplainer: WorldExplainer;
  isWorldStart: boolean;
  shouldOpenWorldCard: boolean;
  primaryNewMechanic: MechanicExplainer | null;
  secondaryNewMechanic: MechanicExplainer | null;
  mechanicsToMarkSeen: MechanicExplainerId[];
  immediateSpeech: string | null;
}

/**
 * Decides what to show and speak when entering `level`:
 * - Opens the World Briefing Card & speaks the world science explainer the first time
 *   the player enters any of the 8 worlds.
 * - Re-entering Mission #1 of an already-seen world speaks a concise world reminder.
 * - Entering any level with an unseen bird, block, machine, or wind force automatically
 *   speaks what is new in this level and why it matters!
 */
export function planLevelEntryExplainer(
  level: SlingLevel,
  seenWorlds: ReadonlySet<GravityWorldId>,
  seenMechanics: ReadonlySet<MechanicExplainerId>,
  playerName?: string,
  levels: SlingLevel[] = SLING_BIRDS_LEVELS
): LevelEntryAudioPlan {
  const worldExplainer = WORLD_EXPLAINERS[level.world];
  const isWorldStart = isFirstLevelOfWorld(level, levels);
  const worldUnseen = !seenWorlds.has(level.world);
  const shouldOpenWorldCard = worldUnseen;

  const levelMechs = detectLevelMechanics(level);
  const unseenMechs = levelMechs.filter((m) => !seenMechanics.has(m));
  const primaryNewMechanic = unseenMechs[0] ? MECHANIC_EXPLAINERS[unseenMechs[0]] : null;
  const secondaryNewMechanic =
    unseenMechs[1] && unseenMechs[1] !== 'bird_red'
      ? MECHANIC_EXPLAINERS[unseenMechs[1]]
      : null;

  const greeting =
    level.id === 1 && worldUnseen && playerName ? `Hi ${playerName}! ` : '';

  if (shouldOpenWorldCard) {
    // On Lv 1, mark bird_red seen right away so closing the Sunny Meadow card doesn't immediately double-talk;
    // on other world starts (like Lv 10 Gadget Canyon + Boulder Ramp), keep unseenMechs for right after "Let's Play!"
    const markNow: MechanicExplainerId[] =
      level.id === 1 && unseenMechs.includes('bird_red') ? ['bird_red'] : [];
    return {
      worldExplainer,
      isWorldStart,
      shouldOpenWorldCard: true,
      primaryNewMechanic: level.id === 1 ? MECHANIC_EXPLAINERS.bird_red : primaryNewMechanic,
      secondaryNewMechanic: null,
      mechanicsToMarkSeen: markNow,
      immediateSpeech: cleanForSpeech(`${greeting}${worldExplainer.spokenScript}`),
    };
  }

  // Already-seen world: check for brand-new mechanics on this level!
  if (primaryNewMechanic) {
    const markNow: MechanicExplainerId[] = [primaryNewMechanic.id];
    let script = primaryNewMechanic.spokenScript;
    if (secondaryNewMechanic && secondaryNewMechanic.id === 'mech_high_mesa') {
      script += ` ${secondaryNewMechanic.spokenScript}`;
      markNow.push(secondaryNewMechanic.id);
    }
    return {
      worldExplainer,
      isWorldStart,
      shouldOpenWorldCard: false,
      primaryNewMechanic,
      secondaryNewMechanic,
      mechanicsToMarkSeen: markNow,
      immediateSpeech: cleanForSpeech(script),
    };
  }

  // Re-visiting Mission 1 of an already-seen world: give a short spoken reminder of what makes this world different!
  if (isWorldStart) {
    return {
      worldExplainer,
      isWorldStart: true,
      shouldOpenWorldCard: false,
      primaryNewMechanic: null,
      secondaryNewMechanic: null,
      mechanicsToMarkSeen: [],
      immediateSpeech: cleanForSpeech(
        `${worldExplainer.whatIsDifferent} ${worldExplainer.whyItMatters}`
      ),
    };
  }

  return {
    worldExplainer,
    isWorldStart: false,
    shouldOpenWorldCard: false,
    primaryNewMechanic: null,
    secondaryNewMechanic: null,
    mechanicsToMarkSeen: [],
    immediateSpeech: null,
  };
}

/**
 * Full on-demand spoken briefing for ANY of the 72 levels when Rowan taps "Explain Level".
 * Explains the world physics, the loaded bird's power, what is special on this level, and why it matters.
 */
export function buildLevelAudioBriefing(level: SlingLevel): string {
  const worldMeta = GRAVITY_WORLDS.find((w) => w.id === level.world) || GRAVITY_WORLDS[0];
  const worldExp = WORLD_EXPLAINERS[level.world];
  const lead = level.birds[0] ? BIRD_ROSTER[level.birds[0]] : null;
  const leadLine = lead
    ? `Up first is ${lead.name} with ${lead.powerName}, best against ${lead.bestAgainst}.`
    : '';
  return cleanForSpeech(
    `${level.title}, in ${worldMeta.name}. ${worldExp.whatIsDifferent} ${level.tip} Why it matters: ${level.xrayWhy} ${leadLine}`
  );
}

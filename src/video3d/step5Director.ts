import * as THREE from 'three';
import { drawAmbientSparkles, drawVignette } from './../video/backgrounds';
import { drawOverlay, drawPopups } from './../video/overlays';
import {
  CANVAS_H as LOGICAL_H,
  CANVAS_W as LOGICAL_W,
  drawCleanCaption,
  drawFilmstripBorder,
  drawTimeTag,
  findActiveSubtitle,
} from './../video/renderer';
import { CLIPS } from './../video/storyboard';
import { Shot, SubtitleCue } from './../video/types';
import {
  applyPose3D,
  buildMom3D,
  buildMomo3D,
  buildTori3D,
  Character3D,
  Pose3D,
} from './characters3d';
import { FaceEmotion, FaceGlowState, FaceMaskState } from './faceController';
import { animateRoomActors, buildAllRooms, RoomId, RoomMeta } from './rooms3d';
import { createSkyDome, mk, toonMat } from './toonMaterials';

export const OUT_W = 1280;
export const OUT_H = 720;
export const ACT1_CLIP_COUNT = 2; // Clip 1 (0:00–0:32.15) + Clip 2 (0:32.15–1:29.93)
export const ACT1_DURATION = CLIPS[0].duration + CLIPS[1].duration; // 89.93s
export const ACT2_DURATION = CLIPS[2].duration + CLIPS[3].duration; // 224.67s
export const ACT3_DURATION = CLIPS[4].duration + CLIPS[5].duration; // 272.05s
export const ACT12_DURATION = ACT1_DURATION + ACT2_DURATION; // 314.60s
export const ACT123_DURATION = ACT12_DURATION + ACT3_DURATION; // 586.65s

export interface Step5BeatMeta {
  id: string;
  clipIndex: number;
  label: string;
  cameraLabel: string;
  roomLabel: string;
  note: string;
}

export function getStep5BeatMeta(shotId: string): Step5BeatMeta {
  const meta = BEAT_META[shotId] || BEAT_META['c1-s1a'];
  return { id: shotId, ...meta };
}

const BEAT_META: Record<string, Omit<Step5BeatMeta, 'id'>> = {
  // ── Clip 1: The Front Door Rule ──
  'c1-s1a': {
    clipIndex: 0,
    label: 'Day 1 Arrival',
    cameraLabel: 'Wide Push-In',
    roomLabel: 'Entryway B',
    note: 'Momo walks in half-asleep rubbing puffy eyes, holding tinted lip gloss.',
  },
  'c1-s1b': {
    clipIndex: 0,
    label: 'Sleepy Eyes CU',
    cameraLabel: 'Extreme Close-Up',
    roomLabel: 'Entryway B',
    note: 'Day 1 puffy tired eyes & messy hair up close (silent narration).',
  },
  'c1-s2a': {
    clipIndex: 0,
    label: 'Lip Gloss Take',
    cameraLabel: 'Wide Two-Shot',
    roomLabel: 'Entryway B',
    note: 'Mom walks in and physically collects the lip gloss out of Momo’s hand.',
  },
  'c1-s2b': {
    clipIndex: 0,
    label: 'Handoff Reaction',
    cameraLabel: 'Medium Two-Shot',
    roomLabel: 'Entryway B',
    note: 'Mom holds the collected gloss kindly while Momo freezes in shock.',
  },
  'c1-s3a': {
    clipIndex: 0,
    label: 'No Makeup Rule',
    cameraLabel: 'Reverse CU (Mom)',
    roomLabel: 'Entryway B',
    note: 'Mom speaks aloud; banned lip gloss icon pops neatly in the left wing.',
  },
  'c1-s3b': {
    clipIndex: 0,
    label: '$30 Serum Card',
    cameraLabel: 'Diagonal Wipe + 2D',
    roomLabel: 'Entryway B',
    note: '2D $30 serum red-X cutaway beside wincing Day 1 Momo.',
  },
  'c1-s3c': {
    clipIndex: 0,
    label: 'Wash, Bag, Learn',
    cameraLabel: 'Medium Two-Shot',
    roomLabel: 'Entryway B',
    note: 'Mom speaks; three word-synced 2D bubbles pop above.',
  },
  'c1-s4': {
    clipIndex: 0,
    label: 'Zero Allowance',
    cameraLabel: 'Close-Up (Momo)',
    roomLabel: 'Entryway B',
    note: 'Silent reflection with empty wallet & crossed dollar icons.',
  },
  'c1-s5a': {
    clipIndex: 0,
    label: 'Classroom Memory',
    cameraLabel: 'Wave-Wipe Wide',
    roomLabel: 'Classroom',
    note: 'Seated under harsh lights with classmates at exact desk height.',
  },
  'c1-s5b': {
    clipIndex: 0,
    label: 'Feeling Invisible',
    cameraLabel: 'Slow Pull-Back',
    roomLabel: 'Classroom',
    note: 'Moody pull-back before transitioning to lunch with Tori.',
  },

  // ── Clip 2: The 30-Day Bet & Promise ──
  'c2-s1a': {
    clipIndex: 1,
    label: 'Day 1 Lunch',
    cameraLabel: 'Iris Wide Seated',
    roomLabel: 'Cafeteria',
    note: 'Momo & Tori seated solidly side-by-side on the centered lunch bench.',
  },
  'c2-s2a': {
    clipIndex: 1,
    label: 'Tori Shocked',
    cameraLabel: 'Reverse CU (Tori)',
    roomLabel: 'Cafeteria',
    note: 'Tori reacts aloud with banned lip gloss & $0 allowance icons.',
  },
  'c2-s2b': {
    clipIndex: 1,
    label: '30-Day Bet',
    cameraLabel: 'Wide + Calendar',
    roomLabel: 'Cafeteria',
    note: 'Tori pitches the 30-day bet beside the animated calendar flip.',
  },
  'c2-s3a': {
    clipIndex: 1,
    label: 'Challenge Accepted',
    cameraLabel: 'Flash Dream CU',
    roomLabel: 'Confetti Stage',
    note: 'Momo accepts the bet with sparkles & dreamy confetti backdrop.',
  },
  'c2-s3b': {
    clipIndex: 1,
    label: 'Day 30 Hallway',
    cameraLabel: 'Wave-Wipe Walk',
    roomLabel: 'Hallway Lockers',
    note: 'Day 30 outfits! Both walk as Tori rushes to grab Momo’s shoulder.',
  },
  'c2-s4a': {
    clipIndex: 1,
    label: 'Highlighter?',
    cameraLabel: 'CU (Tori) + Bubble',
    roomLabel: 'Hallway Lockers',
    note: 'Tori pauses in shock wondering if Momo snuck highlighter.',
  },
  'c2-s4b': {
    clipIndex: 1,
    label: 'First Period Glow',
    cameraLabel: 'CU (Momo)',
    roomLabel: 'Hallway Lockers',
    note: 'Day 30 Momo glows softly while Tori speaks off-camera.',
  },
  'c2-s5a': {
    clipIndex: 1,
    label: 'Zero Products',
    cameraLabel: 'Extreme CU (Momo)',
    roomLabel: 'Hallway Lockers',
    note: 'Momo smiles & shrugs aloud with crossed-out highlighter icon.',
  },
  'c2-m1': {
    clipIndex: 1,
    label: 'Hack 1/7: Spoons',
    cameraLabel: 'Flash Montage CU',
    roomLabel: 'Home Bathroom',
    note: 'Chilled metal spoons teaser in gingham bow pajamas.',
  },
  'c2-m2': {
    clipIndex: 1,
    label: 'Hack 2/7: Oats',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Kitchen',
    note: 'Oat & honey mask animated 2D cutaway.',
  },
  'c2-m3': {
    clipIndex: 1,
    label: 'Hack 3/7: Brows',
    cameraLabel: 'Diag-Wipe CU',
    roomLabel: 'Home Bathroom',
    note: 'Clean dry toothbrush brow-lift teaser.',
  },
  'c2-m4': {
    clipIndex: 1,
    label: 'Hack 4/7: Lips',
    cameraLabel: 'Push-Left CU',
    roomLabel: 'Home Bathroom',
    note: 'Warm damp washcloth lip teaser.',
  },
  'c2-m5': {
    clipIndex: 1,
    label: 'Hack 5/7: Hair',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Momo Bedroom',
    note: '3-way hair part upgrade 2D example.',
  },
  'c2-m6': {
    clipIndex: 1,
    label: 'Hack 6/7: Scent',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Momo Bedroom',
    note: 'Zero-perfume lotion scent-lock 2D example.',
  },
  'c2-m7': {
    clipIndex: 1,
    label: 'Hack 7/7: Closet',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Momo Bedroom',
    note: 'Window-light outfit capsule 2D example.',
  },
  'c2-s6a': {
    clipIndex: 1,
    label: 'All Hair & Skin',
    cameraLabel: '3-Panel 2D Card',
    roomLabel: 'Scrapbook Card',
    note: 'Every hair texture & skin tone visual split.',
  },
  'c2-s6b': {
    clipIndex: 1,
    label: 'Day 5 Disaster',
    cameraLabel: 'Zoom Rush Teaser',
    roomLabel: 'Hallway Lockers',
    note: 'Tori drags beet-blushed Day 5 Momo running to the bathroom!',
  },
  'c2-s7a': {
    clipIndex: 1,
    label: 'Cheat Sheet Flash',
    cameraLabel: 'Flash 2D Preview',
    roomLabel: 'Scrapbook Card',
    note: 'Quick 2-second preview of the Day 30 screenshot cheat sheet.',
  },
  'c2-s7b': {
    clipIndex: 1,
    label: 'Who This Is For',
    cameraLabel: '3-Beat 2D Strip',
    roomLabel: 'Scrapbook Card',
    note: 'Strict parents • zero allowance • worn out by lunch.',
  },
  'c2-s7c': {
    clipIndex: 1,
    label: 'Let’s Fix It!',
    cameraLabel: 'Iris Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Day 30 Momo speaks straight to us warmly from her sunlit bedroom.',
  },

  // ── Clip 3: Habit 1/7 — Chilled Metal Spoons ──
  'c3-s1a': {
    clipIndex: 2,
    label: '6:30 AM Kitchen',
    cameraLabel: 'Wave-Wipe Wide',
    roomLabel: 'Kitchen',
    note: 'Momo pads into the bright pastel kitchen in bow pajamas rubbing sleepy eyes.',
  },
  'c3-s1b': {
    clipIndex: 2,
    label: '60-Second Fix',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Cozy bedroom cutaway speaking to us with Puffy Eyes & 60s Fix badges.',
  },
  'c3-s2a': {
    clipIndex: 2,
    label: 'No Bare Ice!',
    cameraLabel: 'Dramatic CU',
    roomLabel: 'Kitchen',
    note: 'Shocked warning against rubbing bare melting ice straight across cheeks.',
  },
  'c3-s2b': {
    clipIndex: 2,
    label: 'Ice Burn Card',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Exact 2D cutaway showing bare ice irritation & cold shirt drips.',
  },
  'c3-s3a': {
    clipIndex: 2,
    label: 'Grab 2 Spoons',
    cameraLabel: 'Wide Walk',
    roomLabel: 'Kitchen',
    note: 'Momo walks straight toward the mint retro fridge holding two spoons.',
  },
  'c3-s3a2': {
    clipIndex: 2,
    label: 'Freezer Chill',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Popping two clean metal spoons into the frosty freezer for 5 minutes.',
  },
  'c3-s3b': {
    clipIndex: 2,
    label: 'Brush Teeth First',
    cameraLabel: 'Vanity CU',
    roomLabel: 'Home Bathroom',
    note: 'Brushing teeth with mint foam while the teaspoons chill in the freezer.',
  },
  'c3-s4r': {
    clipIndex: 2,
    label: 'Rinse Face Clean',
    cameraLabel: 'Vanity CU',
    roomLabel: 'Home Bathroom',
    note: 'Rinsing face with bare hands & sparkling water (no spoons yet!).',
  },
  'c3-s4a': {
    clipIndex: 2,
    label: 'Wrist Temp Test',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Safety check testing the rounded back of the spoon on the wrist first.',
  },
  'c3-s4b': {
    clipIndex: 2,
    label: 'Cool Under Eyes',
    cameraLabel: 'Iris Extreme CU',
    roomLabel: 'Home Bathroom',
    note: 'Rounded chilled spoons gently waking up morning puffy eyes.',
  },
  'c3-s4b2': {
    clipIndex: 2,
    label: 'Glide to Temples',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: '20-second outward glide under each eye toward the temples.',
  },
  'c3-s4c': {
    clipIndex: 2,
    label: 'Instant Awake Glow',
    cameraLabel: 'Medium Sparkle',
    roomLabel: 'Kitchen',
    note: 'Morning puffiness shrinks fast right before Mom walks in.',
  },
  'c3-s5': {
    clipIndex: 2,
    label: 'Mom Walks In!',
    cameraLabel: 'Wide Two-Shot',
    roomLabel: 'Kitchen',
    note: 'Mom walks in holding coffee and spots Momo holding spoons to her eyes!',
  },
  'c3-s6a': {
    clipIndex: 2,
    label: 'Zero Dollars, Mom!',
    cameraLabel: 'Reverse CU (Momo)',
    roomLabel: 'Kitchen',
    note: 'Momo cheerfully defends her free eye hack while Mom watches.',
  },
  'c3-s6b': {
    clipIndex: 2,
    label: 'At Least It’s Free',
    cameraLabel: 'Reverse CU (Mom)',
    roomLabel: 'Kitchen',
    note: 'Mom softens with a warm shrug before reminding her about breakfast.',
  },
  'c3-s7': {
    clipIndex: 2,
    label: 'Habit 1 Win!',
    cameraLabel: 'Dream Confetti CU',
    roomLabel: 'Confetti Stage',
    note: 'Joyful confetti celebration: rule-safe, $0, and wide awake!',
  },

  // ── Clip 4: Habits 2 & 3 — Oat Mask + Lashes ──
  'c4-s1a': {
    clipIndex: 3,
    label: 'Day 3 Mirror Check',
    cameraLabel: 'Extreme CU',
    roomLabel: 'Home Bathroom',
    note: 'Brighter eyes on Day 3, but still dull skin and stubborn chin bumps.',
  },
  'c4-s1b': {
    clipIndex: 3,
    label: 'Pantry Oat Rescue',
    cameraLabel: 'Wide Walk',
    roomLabel: 'Kitchen',
    note: 'Momo carries a cozy oat bowl across the kitchen in her Day 3 plaid skirt.',
  },
  'c4-s2a': {
    clipIndex: 3,
    label: 'Skip Harsh Mixes!',
    cameraLabel: 'Dramatic CU',
    roomLabel: 'Kitchen',
    note: 'Warning icons pop for lemon juice, baking soda, and raw toothpaste.',
  },
  'c4-s2b': {
    clipIndex: 3,
    label: 'Oat & Honey Bowl',
    cameraLabel: 'Medium Sparkle',
    roomLabel: 'Kitchen',
    note: 'Habit 2/7: mixing a gentle 10-minute rolled oat & honey mask.',
  },
  'c4-s3a': {
    clipIndex: 3,
    label: 'Crush Oats Fine',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Crushing 1 tbsp plain rolled oats with the back of a spoon.',
  },
  'c4-s3a2': {
    clipIndex: 3,
    label: 'Soak Until Milky',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Soaking crushed oats in 2 tbsp warm water until soothing and milky.',
  },
  'c4-s3b': {
    clipIndex: 3,
    label: 'Stir in ½ Tsp Honey',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Drizzling & folding half a teaspoon of plain honey into the oat mix.',
  },
  'c4-s3c': {
    clipIndex: 3,
    label: 'Smooth Thin Layer',
    cameraLabel: 'Vanity CU',
    roomLabel: 'Home Bathroom',
    note: 'Softly applying the creamy oat & honey mask onto clean damp cheeks.',
  },
  'c4-s3d': {
    clipIndex: 3,
    label: 'Math Homework Wait',
    cameraLabel: 'Desk Medium',
    roomLabel: 'Momo Bedroom',
    note: 'Doing math homework at her pink desk while the oat mask sits for 10 min.',
  },
  'c4-s3e': {
    clipIndex: 3,
    label: 'Lukewarm Rinse',
    cameraLabel: 'Vanity CU',
    roomLabel: 'Home Bathroom',
    note: 'Rinsing the oat mask away cleanly with splashing lukewarm water.',
  },
  'c4-s4a': {
    clipIndex: 3,
    label: 'Why It Works',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Glowing rinsed skin hosting from her room with redness & moisture badges.',
  },
  'c4-s4b': {
    clipIndex: 3,
    label: 'Habit 2 Glow!',
    cameraLabel: 'Dream Confetti CU',
    roomLabel: 'Confetti Stage',
    note: 'Naturally dewy daylight skin — zero grease, zero harsh sting!',
  },
  'c4-s5a': {
    clipIndex: 3,
    label: 'Day 4 Elbow Tap!',
    cameraLabel: 'Classroom Wide',
    roomLabel: 'Classroom',
    note: 'Tori walks right up to Momo’s desk and taps her chin off her hand!',
  },
  'c4-s5b': {
    clipIndex: 3,
    label: 'Hands Off Face!',
    cameraLabel: 'Reverse CU (Tori)',
    roomLabel: 'Classroom',
    note: 'Tori scolds her aloud about desks, lockers & phone germs while Momo sits.',
  },
  'c4-s5b2': {
    clipIndex: 3,
    label: 'Desk Germs Card',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Exact 2D diagram showing how phone & desk germs transfer onto cheeks.',
  },
  'c4-s6': {
    clipIndex: 3,
    label: 'Bumps Calming Down',
    cameraLabel: 'Reverse CU (Momo)',
    roomLabel: 'Classroom',
    note: 'Hands-off rule + oat mask cut half the stubborn bumps in two weeks!',
  },
  'c4-s7a': {
    clipIndex: 3,
    label: 'Week 2 Trophy Hall',
    cameraLabel: 'Wave-Wipe Walk',
    roomLabel: 'Trophy Gallery Hall',
    note: 'New sunlit gallery wing w/ trophy case & windows — Tori doubts lash trick.',
  },
  'c4-s7b': {
    clipIndex: 3,
    label: 'Oatmeal Lashes?',
    cameraLabel: 'Reverse CU (Tori)',
    roomLabel: 'Trophy Gallery Hall',
    note: 'Tori teases aloud beside the trophy case while Momo stays listening.',
  },
  'c4-s8h': {
    clipIndex: 3,
    label: 'Habit 3 Intro',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Speaking from her room about an everyday shelf secret already at home.',
  },
  'c4-s8a': {
    clipIndex: 3,
    label: 'Plain Vaseline Reveal',
    cameraLabel: 'Zoom Hero Reveal',
    roomLabel: 'Home Bathroom',
    note: 'Habit 3/7 hero reveal: glowing golden halo + enlarged Vaseline jar!',
  },
  'c4-s9w': {
    clipIndex: 3,
    label: 'Wash Face First',
    cameraLabel: 'Vanity Rinse CU',
    roomLabel: 'Home Bathroom',
    note: 'Actually washing her face with sparkling water before blotting brows.',
  },
  'c4-s9a': {
    clipIndex: 3,
    label: 'Blot Brows Dry',
    cameraLabel: 'Close-Up (Momo)',
    roomLabel: 'Home Bathroom',
    note: 'Holding a clean dry tissue to remove oil before grooming brows.',
  },
  'c4-s9b': {
    clipIndex: 3,
    label: 'Step 1: Blot Dry',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Step 1 ONLY: blotting lotion & oil droplets dry with tissue (no brush yet!).',
  },
  'c4-s9c1': {
    clipIndex: 3,
    label: 'Step 2: Brush Up',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Step 2: sweeping clean dry pink toothbrush upward & outward.',
  },
  'c4-s9c': {
    clipIndex: 3,
    label: 'Brush Brows Up',
    cameraLabel: 'Glow Close-Up',
    roomLabel: 'Home Bathroom',
    note: 'Clean dry toothbrush sculpting an instant neat lifted brow shape.',
  },
  'c4-s10a': {
    clipIndex: 3,
    label: 'Warm Pinpoint Press',
    cameraLabel: 'Medium Vanity',
    roomLabel: 'Home Bathroom',
    note: 'Microscopic warmed touch pressed gently upward against lashes.',
  },
  'c4-s10b': {
    clipIndex: 3,
    label: '10-Sec Lash Lift',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Exact 2D close-up: warm fingertip upward lash hold for 10 seconds.',
  },
  'c4-s11': {
    clipIndex: 3,
    label: 'Separate Strands',
    cameraLabel: 'Close-Up (Momo)',
    roomLabel: 'Home Bathroom',
    note: 'Using the clean dry toothbrush to fan out tips cleanly — never globbing.',
  },
  'c4-s12': {
    clipIndex: 3,
    label: 'Glossy Lash Sheen',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Before vs After: darker curved glossy lashes catching sunlight like clear mascara!',
  },
  'c4-s12b': {
    clipIndex: 3,
    label: 'Classroom Glow Win!',
    cameraLabel: 'Sunlit CU',
    roomLabel: 'Classroom',
    note: 'Act 2 finale: lifted glossy lashes sparkling in sunlit classroom!',
  },

  // ── Clip 5: Habit 4/7 — Beet Blush Disaster & Poll ──
  'c5-s1': {
    clipIndex: 4,
    label: 'Habit 4 Intro',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Cozy bedroom host holding a beet introducing rosy lips & Day 5 fail.',
  },
  'c5-s2a': {
    clipIndex: 4,
    label: 'No Harsh Sugar!',
    cameraLabel: 'Dramatic CU',
    roomLabel: 'Home Bathroom',
    note: 'Warning against scrubbing raw flaky lips with sugar.',
  },
  'c5-s2b': {
    clipIndex: 4,
    label: 'Warm Washcloth Press',
    cameraLabel: 'Extreme CU',
    roomLabel: 'Home Bathroom',
    note: 'Gently pressing a warm damp washcloth over lips to melt flakes.',
  },
  'c5-s2b2': {
    clipIndex: 4,
    label: 'Lip Steam Card',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: '30-second warm damp washcloth smooth lip prep.',
  },
  'c5-s3a': {
    clipIndex: 4,
    label: 'Fridge Beet Hunt',
    cameraLabel: 'Wide Walk',
    roomLabel: 'Kitchen',
    note: 'Finding fresh beet or berry juice straight from the fridge.',
  },
  'c5-s3b': {
    clipIndex: 4,
    label: '3-Second Dot Rule',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'One tiny drop of beet juice blended within 3 seconds!',
  },
  'c5-s3b2': {
    clipIndex: 4,
    label: 'Dab & Blend Lips',
    cameraLabel: 'Glow Close-Up',
    roomLabel: 'Home Bathroom',
    note: 'Lightly dabbing and blending rosy berry tint with clean fingertips.',
  },
  'c5-s4a': {
    clipIndex: 4,
    label: 'Within 3 Seconds!',
    cameraLabel: 'Flash Freeze CU',
    roomLabel: 'Confetti Stage',
    note: 'Dramatic tension freeze right before the Day 5 disaster flashback.',
  },
  'c5-s4b': {
    clipIndex: 4,
    label: '6 Minutes Late!',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: '6:36 AM alarm snooze panic graphic.',
  },
  'c5-s4b2': {
    clipIndex: 4,
    label: 'Missing Left Shoe!',
    cameraLabel: 'Bedroom Sprint',
    roomLabel: 'Momo Bedroom',
    note: 'Sprinting around bedroom hunting for her left shoe with neon beet circles!',
  },
  'c5-s4c': {
    clipIndex: 4,
    label: 'Hallway Beet Dash',
    cameraLabel: 'Wide Rush',
    roomLabel: 'Hallway Lockers',
    note: 'Running straight to school with two unblended neon-pink beet stamps (no veggies in hand!).',
  },
  'c5-s5a': {
    clipIndex: 4,
    label: 'Tori Spots Circles!',
    cameraLabel: 'Reverse CU (Tori)',
    roomLabel: 'Hallway Lockers',
    note: 'Tori gasps aloud at the neon pink circles while Momo stays in frame.',
  },
  'c5-s5b': {
    clipIndex: 4,
    label: 'Neon Pink Panic',
    cameraLabel: 'Extreme CU (Momo)',
    roomLabel: 'Hallway Lockers',
    note: 'Close-up of Momo realizing two bright beet circles stamped her cheeks.',
  },
  'c5-s6a': {
    clipIndex: 4,
    label: 'Forgot To Blend!',
    cameraLabel: 'Reverse CU (Momo)',
    roomLabel: 'Hallway Lockers',
    note: 'Momo panics aloud admitting she forgot to blend (empty hands — zero beetroot in school!).',
  },
  'c5-s6b': {
    clipIndex: 4,
    label: 'Bathroom Sprint!',
    cameraLabel: 'Section C Drag',
    roomLabel: 'Hallway Restroom Wing',
    note: 'Tori grabs Momo’s wrist dragging her past the fountain toward the restroom!',
  },
  'c5-s7': {
    clipIndex: 4,
    label: 'Emergency Scrub',
    cameraLabel: 'School Bath CU',
    roomLabel: 'School Bathroom',
    note: 'Scrubbing faded pink beet blotches with wet paper towels as Tori watches.',
  },
  'c5-s7b': {
    clipIndex: 4,
    label: '90s Scrub Card',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Emergency wet paper towel scrub breakdown.',
  },
  'c5-s8a': {
    clipIndex: 4,
    label: 'Blend Immediately',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Softly blended rosy cheeks sharing the key lesson from her bedroom.',
  },
  'c5-s8p': {
    clipIndex: 4,
    label: 'Wrist Patch Test',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Testing one tiny dot on the inner wrist first for sensitive skin.',
  },
  'c5-s8f': {
    clipIndex: 4,
    label: 'Natural Flush & Bottle',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Before vs After prettiest rosy flush + 0% smudge water bottle check!',
  },
  'c5-s8b': {
    clipIndex: 4,
    label: 'Rosy Glow Payoff!',
    cameraLabel: 'Bedroom Glow CU',
    roomLabel: 'Momo Bedroom',
    note: 'Smiling brightly with soft blended rosy cheeks & lips!',
  },
  'c5-s9': {
    clipIndex: 4,
    label: 'Viewer Morning Poll',
    cameraLabel: 'Interactive Card',
    roomLabel: 'Trophy Gallery Hall',
    note: 'Option A (humidity frizz) vs Option B (oversleeping puffy eyes)!',
  },

  // ── Clip 6: Habits 5, 6 & 7 — Hair, Scent & Outfits ──
  'c6-s1a': {
    clipIndex: 5,
    label: 'Week 3 Host Intro',
    cameraLabel: 'Bedroom Wide Host',
    roomLabel: 'Momo Bedroom',
    note: 'Habit 5/7 intro from her bedroom in lavender knit sweater.',
  },
  'c6-s1t': {
    clipIndex: 5,
    label: 'All 5 Hair Types',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Straight, Wavy, Curly, 4C Coils & Braids lighting up in sync!',
  },
  'c6-s1b': {
    clipIndex: 5,
    label: '3 Free Upgrades',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Three $0 upgrades explained from Momo’s bedroom (no school hallway!).',
  },
  'c6-s2a': {
    clipIndex: 5,
    label: 'Shift Hair Part',
    cameraLabel: 'Medium Vanity',
    roomLabel: 'Home Bathroom',
    note: 'Smoothing hair gently to show an off-center flattering part.',
  },
  'c6-s2b': {
    clipIndex: 5,
    label: 'Hair Part Upgrade',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Clear full-face flat center part vs off-center + 2 wispy strands!',
  },
  'c6-s3a': {
    clipIndex: 5,
    label: 'Tame Flyaways',
    cameraLabel: 'Extreme CU',
    roomLabel: 'Home Bathroom',
    note: 'Toothbrush dipped in water & tiny conditioner drop smoothing edges.',
  },
  'c6-s3b': {
    clipIndex: 5,
    label: 'Crown Halo & Edges',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Home Bathroom',
    note: 'Toothbrush + water + 1 cond. drop smoothing Loose, Curls, Puff & Braids!',
  },
  'c6-s4a': {
    clipIndex: 5,
    label: 'Night Scarf Wrap',
    cameraLabel: 'Bedroom Medium',
    roomLabel: 'Momo Bedroom',
    note: 'Wrapping hair in a satin scarf in gingham pajamas before bed.',
  },
  'c6-s4b': {
    clipIndex: 5,
    label: 'Cotton vs Satin Card',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Sleeping head: cotton frizz (20m) vs bowed satin scarf / soft tee (2m)!',
  },
  'c6-s5': {
    clipIndex: 5,
    label: 'Habit 6: Fresh Scent',
    cameraLabel: 'Bedroom Host CU',
    roomLabel: 'Momo Bedroom',
    note: 'Skip expensive perfume — hosted from Momo’s bedroom!',
  },
  'c6-s6a': {
    clipIndex: 5,
    label: 'Bathroom Scent Duo',
    cameraLabel: 'Medium Vanity',
    roomLabel: 'Home Bathroom',
    note: 'Showing everyday family body lotion ready after a shower.',
  },
  'c6-s6b': {
    clipIndex: 5,
    label: 'Damp-Skin Lotion',
    cameraLabel: 'Glow Close-Up',
    roomLabel: 'Home Bathroom',
    note: 'Smoothing lotion onto damp neck & wrists to lock scent twice as long.',
  },
  'c6-s6c': {
    clipIndex: 5,
    label: 'Warm Vanilla Drop',
    cameraLabel: 'Kitchen CU',
    roomLabel: 'Kitchen',
    note: 'Bonus cupboard trick: one tiny drop of vanilla extract mixed into lotion.',
  },
  'c6-s7': {
    clipIndex: 5,
    label: 'Conditioner Ends',
    cameraLabel: 'Medium Vanity',
    roomLabel: 'Home Bathroom',
    note: 'Smoothing diluted conditioner water gently through hair ends.',
  },
  'c6-s7b': {
    clipIndex: 5,
    label: 'Scent Lock Steps',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: '3 illustrated action steps: damp lotion, vanilla drop, hair ends!',
  },
  'c6-s8a': {
    clipIndex: 5,
    label: 'Habit 7: Closet Reset',
    cameraLabel: 'Bedroom Host Wide',
    roomLabel: 'Momo Bedroom',
    note: 'Ending 6:45 AM closet meltdowns — pulling clothes onto her bed.',
  },
  'c6-s8b': {
    clipIndex: 5,
    label: 'Clothes on Bed & Window',
    cameraLabel: 'Bedroom Wide Move',
    roomLabel: 'Momo Bedroom',
    note: 'Sorting tops on the bed beside her sunlit bedroom window (no shopping!).',
  },
  'c6-s9a': {
    clipIndex: 5,
    label: 'Washed-Out Top Test',
    cameraLabel: 'Window Medium CU',
    roomLabel: 'Momo Bedroom',
    note: 'Holding a dull gray-yellow top beside her face in natural daylight.',
  },
  'c6-s9b': {
    clipIndex: 5,
    label: 'Brightening Top Test',
    cameraLabel: 'Window Glow CU',
    roomLabel: 'Momo Bedroom',
    note: 'Holding a warm coral-pink top that brightens her face immediately!',
  },
  'c6-s9c': {
    clipIndex: 5,
    label: '5×3 Mini Capsule',
    cameraLabel: '2D Macro Demo',
    roomLabel: 'Scrapbook Card',
    note: 'Five tops × three bottoms hung in order for Monday through Friday.',
  },
  'c6-s10a1': {
    clipIndex: 5,
    label: 'Neat Loose Front Tuck',
    cameraLabel: 'Mid-Body 3/4 CU',
    roomLabel: 'Momo Bedroom',
    note: 'Both hands pinching and tucking the front shirt hem neatly at the waist!',
  },
  'c6-s10a2': {
    clipIndex: 5,
    label: 'Roll Sleeves Twice',
    cameraLabel: '3/4 Arms CU',
    roomLabel: 'Momo Bedroom',
    note: 'Rolling long sleeves neatly up twice so wrists show for an intentional look!',
  },
  'c6-s10b': {
    clipIndex: 5,
    label: 'Act 3 Finale!',
    cameraLabel: 'Dream Confetti CU',
    roomLabel: 'Confetti Stage',
    note: 'Celebrating all 7 free glow-up habits ready for Day 30!',
  },
};

// ── Lightweight Hand Props ───────────────────────────────────────────────────
function makeLipGlossProp(): THREE.Group {
  const g = new THREE.Group();
  const tube = mk(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10), toonMat('#e85a8c'), 0, 0, 0, 1.06);
  const cap = mk(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 10), toonMat('#f3c86b'), 0, 0.075, 0, 1.06);
  const shine = mk(new THREE.BoxGeometry(0.01, 0.07, 0.01), new THREE.MeshBasicMaterial({ color: '#ffd6e6' }), 0.015, -0.005, 0.02, 0, false);
  g.add(tube, cap, shine);
  g.position.set(0, -0.01, 0.012);
  g.rotation.set(0.28, 0, -0.2);
  return g;
}

function makeLunchBagProp(): THREE.Group {
  const g = new THREE.Group();
  const body = mk(new THREE.BoxGeometry(0.18, 0.2, 0.1), toonMat('#f5b8c9'), 0, -0.14, 0, 1.05);
  const flap = mk(new THREE.BoxGeometry(0.19, 0.06, 0.11), toonMat('#e588a8'), 0, -0.04, 0, 1.04);
  const handle = mk(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI), toonMat('#f9e4ea'), 0, -0.01, 0, 1.04);
  g.add(body, flap, handle);
  g.position.set(0, -0.02, 0.01);
  return g;
}

function makeMugProp(): THREE.Group {
  const g = new THREE.Group();
  const cup = mk(new THREE.CylinderGeometry(0.052, 0.046, 0.105, 12), toonMat('#fff5ee'), 0, 0, 0, 1.05);
  const handle = mk(new THREE.TorusGeometry(0.032, 0.009, 6, 10, Math.PI), toonMat('#f2b5cb'), 0.055, 0, 0, 1.04);
  handle.rotation.z = -Math.PI / 2;
  g.add(cup, handle);
  g.position.set(-0.02, 0, 0.02);
  g.rotation.set(0.2, 0, 0);
  return g;
}

function makeNotebookProp(): THREE.Group {
  const g = new THREE.Group();
  const cover = mk(new THREE.BoxGeometry(0.18, 0.24, 0.032), toonMat('#f59ab8'), 0, 0, 0, 1.05);
  const pages = mk(new THREE.BoxGeometry(0.17, 0.225, 0.024), toonMat('#fffaf2'), 0.012, 0, 0, 0);
  const sticker = mk(new THREE.OctahedronGeometry(0.028, 0), toonMat('#ffe082'), -0.02, 0.04, 0.022, 0);
  g.add(cover, pages, sticker);
  g.position.set(0.02, 0.02, 0.03);
  g.rotation.set(0.2, 0.3, -0.15);
  return g;
}

function makeSpoonProp(): THREE.Group {
  const g = new THREE.Group();
  const mat = toonMat('#d8e6f2');
  const handle = mk(new THREE.BoxGeometry(0.018, 0.16, 0.008), mat, 0, -0.04, 0, 1.06);
  const bowl = mk(new THREE.SphereGeometry(0.036, 10, 8), mat, 0, 0.055, 0.006, 1.06);
  bowl.scale.set(0.85, 1.15, 0.35);
  g.add(handle, bowl);
  g.position.set(0, 0.02, 0.016);
  g.rotation.set(0.18, 0, -0.14);
  return g;
}

function makeToothbrushProp(): THREE.Group {
  const g = new THREE.Group();
  const body = mk(new THREE.BoxGeometry(0.02, 0.19, 0.014), toonMat('#8fe3c4'), 0, -0.01, 0, 1.06);
  const head = mk(new THREE.BoxGeometry(0.024, 0.048, 0.028), toonMat('#ffffff'), 0, 0.072, 0.012, 1.06);
  g.add(body, head);
  g.position.set(0, 0.01, 0.016);
  g.rotation.set(0.18, 0, -0.24);
  return g;
}

function makeWashclothProp(): THREE.Group {
  const g = new THREE.Group();
  const cloth = mk(new THREE.BoxGeometry(0.14, 0.12, 0.042), toonMat('#ffdce8'), 0, 0, 0, 1.05);
  const trim = mk(new THREE.BoxGeometry(0.144, 0.024, 0.046), toonMat('#f49ab8'), 0, -0.038, 0, 0);
  g.add(cloth, trim);
  g.position.set(0, 0.01, 0.02);
  return g;
}

function makeBeetProp(): THREE.Group {
  const g = new THREE.Group();
  const root = mk(new THREE.SphereGeometry(0.068, 12, 10), toonMat('#c92a6a'), 0, 0, 0, 1.05);
  root.scale.set(1, 1.12, 1);
  const leaf1 = mk(new THREE.CapsuleGeometry(0.018, 0.08, 4, 6), toonMat('#52a866'), -0.025, 0.08, 0, 1.05);
  leaf1.rotation.z = 0.35;
  const leaf2 = mk(new THREE.CapsuleGeometry(0.018, 0.08, 4, 6), toonMat('#66bd78'), 0.025, 0.08, 0, 1.05);
  leaf2.rotation.z = -0.35;
  g.add(root, leaf1, leaf2);
  g.position.set(0, 0.01, 0.024);
  return g;
}

function makeIceCubeProp(): THREE.Group {
  const g = new THREE.Group();
  const cube = mk(
    new THREE.BoxGeometry(0.095, 0.095, 0.095),
    new THREE.MeshToonMaterial({ color: '#cbeeff', transparent: true, opacity: 0.88 }),
    0, 0, 0, 1.05
  );
  const glint = mk(new THREE.BoxGeometry(0.025, 0.06, 0.015), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.02, 0.015, 0.048, 0, false);
  const drop = mk(new THREE.SphereGeometry(0.016, 8, 8), new THREE.MeshBasicMaterial({ color: '#79d0ff' }), 0.032, -0.068, 0.02, 0, false);
  g.add(cube, glint, drop);
  g.position.set(0, 0.01, 0.028);
  g.rotation.set(0.28, 0.35, -0.15);
  return g;
}

function makeOatBowlProp(): THREE.Group {
  const g = new THREE.Group();
  const bowl = mk(new THREE.CylinderGeometry(0.115, 0.072, 0.095, 14), toonMat('#f6d7c1'), 0, 0, 0, 1.04);
  const cream = mk(new THREE.CylinderGeometry(0.102, 0.102, 0.02, 12), toonMat('#f5e6ca'), 0, 0.04, 0, 0);
  const honey = mk(new THREE.SphereGeometry(0.026, 8, 8), toonMat('#f0ae2d'), 0.02, 0.052, 0.01, 0);
  honey.scale.set(1.2, 0.45, 1.1);
  g.add(bowl, cream, honey);
  g.position.set(0.015, 0.01, 0.045);
  g.rotation.set(0.18, 0, 0.06);
  return g;
}

function makeVaselineProp(): THREE.Group {
  const g = new THREE.Group();
  const jar = mk(new THREE.BoxGeometry(0.09, 0.088, 0.074), toonMat('#fff5cc'), 0, 0, 0, 1.05);
  const label = mk(new THREE.BoxGeometry(0.074, 0.052, 0.008), toonMat('#2f6cc0'), 0, -0.004, 0.038, 0);
  const lid = mk(new THREE.BoxGeometry(0.094, 0.028, 0.078), toonMat('#2d64b8'), 0, 0.054, 0, 1.05);
  g.add(jar, label, lid);
  g.position.set(0, 0.01, 0.028);
  return g;
}

function makeTissueProp(): THREE.Group {
  const g = new THREE.Group();
  const sheet = mk(new THREE.BoxGeometry(0.14, 0.12, 0.014), toonMat('#fffdf9'), 0, 0, 0, 1.05);
  const fold = mk(new THREE.BoxGeometry(0.09, 0.08, 0.018), toonMat('#f2eef4'), 0.02, 0.015, 0.008, 0);
  fold.rotation.z = 0.25;
  g.add(sheet, fold);
  g.position.set(0, 0.01, 0.018);
  g.rotation.set(0.15, 0, -0.18);
  return g;
}

function makePencilProp(): THREE.Group {
  const g = new THREE.Group();
  const body = mk(new THREE.CylinderGeometry(0.01, 0.01, 0.19, 8), toonMat('#ffd447'), 0, 0, 0, 1.05);
  const eraser = mk(new THREE.CylinderGeometry(0.011, 0.011, 0.028, 8), toonMat('#f593b2'), 0, 0.105, 0, 1.04);
  const tip = mk(new THREE.ConeGeometry(0.01, 0.032, 8), toonMat('#3d322e'), 0, -0.11, 0, 0);
  tip.rotation.x = Math.PI;
  g.add(body, eraser, tip);
  g.position.set(0, 0, 0.016);
  g.rotation.set(0.45, 0, -0.22);
  return g;
}

function makePhoneProp(): THREE.Group {
  const g = new THREE.Group();
  const shell = mk(new THREE.BoxGeometry(0.084, 0.152, 0.014), toonMat('#95d8f5'), 0, 0, 0, 1.05);
  const screen = mk(new THREE.BoxGeometry(0.072, 0.132, 0.008), new THREE.MeshBasicMaterial({ color: '#e2f4ff' }), 0, 0, 0.007, 0, false);
  const cam = mk(new THREE.BoxGeometry(0.026, 0.026, 0.008), toonMat('#354054'), -0.02, 0.048, -0.008, 0);
  g.add(shell, screen, cam);
  g.position.set(0, 0.01, 0.018);
  g.rotation.set(0.22, -0.18, 0);
  return g;
}

function makeShoeProp(): THREE.Group {
  const g = new THREE.Group();
  const sole = mk(new THREE.BoxGeometry(0.088, 0.026, 0.21), toonMat('#ffffff'), 0, -0.01, 0, 1.04);
  const upper = mk(new THREE.BoxGeometry(0.082, 0.064, 0.15), toonMat('#f298b8'), 0, 0.028, -0.012, 1.04);
  const toe = mk(new THREE.SphereGeometry(0.042, 10, 8), toonMat('#ffffff'), 0, 0.02, 0.065, 1.03);
  toe.scale.set(0.95, 0.65, 1.15);
  g.add(sole, upper, toe);
  g.position.set(0, 0, 0.03);
  g.rotation.set(0.28, 0.22, -0.2);
  return g;
}

function makeScarfProp(): THREE.Group {
  // Silky flat folded satin scarf draped neatly beside palm (NO thick torus covering face!)
  const g = new THREE.Group();
  const fold1 = mk(new THREE.BoxGeometry(0.11, 0.022, 0.052), toonMat('#e2b8f5'), 0, 0.01, 0, 1.04);
  const drapeL = mk(new THREE.BoxGeometry(0.048, 0.125, 0.014), toonMat('#d3a2ec'), -0.03, -0.055, 0.012, 1.04);
  drapeL.rotation.z = -0.16;
  const drapeR = mk(new THREE.BoxGeometry(0.044, 0.095, 0.014), toonMat('#ecd0fa'), 0.03, -0.04, 0.018, 1.04);
  drapeR.rotation.z = 0.22;
  g.add(fold1, drapeL, drapeR);
  g.position.set(0, -0.01, 0.018);
  return g;
}

function makeHeadScarfProp(): THREE.Group {
  // Clean lilac satin crown wrap + bow perched on top/back of hair — eyes/nose/face 100% clear!
  const g = new THREE.Group();
  const bandMat = toonMat('#dfb4f4');
  const darkMat = toonMat('#c58ee0');
  const arc = mk(new THREE.TorusGeometry(0.275, 0.038, 10, 26, Math.PI * 1.12), bandMat, 0, 0.04, -0.01, 1.03);
  arc.rotation.z = -Math.PI * 0.06;
  arc.rotation.x = -0.34;
  arc.scale.set(1.06, 0.94, 1.25);
  // Flat back silk drape cap
  const backCap = mk(new THREE.SphereGeometry(0.265, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), darkMat, 0, 0.07, -0.06, 1.02);
  backCap.rotation.x = -0.45;
  // Pretty satin bow perched cleanly near top-left crown
  const knot = mk(new THREE.SphereGeometry(0.036, 10, 8), darkMat, 0, 0.295, 0.06, 1.04);
  const loopL = mk(new THREE.BoxGeometry(0.11, 0.056, 0.024), bandMat, -0.075, 0.305, 0.06, 1.04);
  loopL.rotation.z = 0.26;
  const loopR = mk(new THREE.BoxGeometry(0.11, 0.056, 0.024), bandMat, 0.075, 0.305, 0.06, 1.04);
  loopR.rotation.z = -0.26;
  const tailL = mk(new THREE.BoxGeometry(0.036, 0.11, 0.016), darkMat, -0.048, 0.235, 0.045, 1.03);
  tailL.rotation.z = 0.32;
  const tailR = mk(new THREE.BoxGeometry(0.036, 0.11, 0.016), darkMat, 0.048, 0.235, 0.045, 1.03);
  tailR.rotation.z = -0.32;
  g.add(backCap, arc, knot, loopL, loopR, tailL, tailR);
  g.position.set(0, 0.04, -0.02);
  return g;
}

function makeLotionProp(): THREE.Group {
  const g = new THREE.Group();
  const bottle = mk(new THREE.CylinderGeometry(0.044, 0.04, 0.145, 12), toonMat('#fff5f8'), 0, 0, 0, 1.04);
  const label = mk(new THREE.BoxGeometry(0.064, 0.068, 0.01), toonMat('#8fd4c4'), 0, -0.005, 0.042, 0);
  const neck = mk(new THREE.CylinderGeometry(0.014, 0.018, 0.032, 8), toonMat('#e88aa8'), 0, 0.088, 0, 1.04);
  const spout = mk(new THREE.BoxGeometry(0.046, 0.014, 0.014), toonMat('#e88aa8'), 0.018, 0.104, 0, 1.04);
  g.add(bottle, label, neck, spout);
  g.position.set(0, 0.01, 0.028);
  return g;
}

function makeHangerProp(shirtCol = '#ffd1dc', sleeveCol = '#ffc0d0'): THREE.Group {
  const g = new THREE.Group();
  // Hook sits right in the gripped palm (0,0,0), shirt hangs naturally below!
  const hook = mk(new THREE.TorusGeometry(0.024, 0.006, 6, 10, Math.PI * 1.25), toonMat('#b8c2d1'), 0, 0.01, 0, 1.04);
  hook.rotation.z = -0.3;
  const barL = mk(new THREE.BoxGeometry(0.14, 0.014, 0.014), toonMat('#e8b88a'), -0.065, -0.042, 0, 1.04);
  barL.rotation.z = 0.44;
  const barR = mk(new THREE.BoxGeometry(0.14, 0.014, 0.014), toonMat('#e8b88a'), 0.065, -0.042, 0, 1.04);
  barR.rotation.z = -0.44;
  const shirt = mk(new THREE.BoxGeometry(0.24, 0.28, 0.032), toonMat(shirtCol), 0, -0.2, 0, 1.04);
  const sleeveL = mk(new THREE.BoxGeometry(0.08, 0.12, 0.028), toonMat(sleeveCol), -0.14, -0.13, 0, 1.04);
  sleeveL.rotation.z = 0.45;
  const sleeveR = mk(new THREE.BoxGeometry(0.08, 0.12, 0.028), toonMat(sleeveCol), 0.14, -0.13, 0, 1.04);
  sleeveR.rotation.z = -0.45;
  g.add(hook, barL, barR, shirt, sleeveL, sleeveR);
  g.position.set(0, -0.01, 0.02);
  return g;
}

function makeBedClothesPile(): THREE.Group {
  // Colorful neatly tossed tops & denim stacked on Momo's bed duvet for Habit 7!
  const g = new THREE.Group();
  const jeans = mk(new THREE.BoxGeometry(0.46, 0.09, 0.34), toonMat('#7a9cc6'), -0.18, 0.045, 0.05, 1.03);
  jeans.rotation.y = 0.22;
  const coral = mk(new THREE.BoxGeometry(0.38, 0.075, 0.3), toonMat('#f6a0b4'), -0.15, 0.12, 0.02, 1.03);
  coral.rotation.y = -0.18;
  const cream = mk(new THREE.BoxGeometry(0.36, 0.07, 0.28), toonMat('#fff2dc'), 0.26, 0.035, 0.12, 1.03);
  cream.rotation.y = 0.42;
  const lavender = mk(new THREE.BoxGeometry(0.34, 0.068, 0.26), toonMat('#cbb4ea'), 0.22, 0.1, 0.08, 1.03);
  lavender.rotation.y = -0.35;
  const dull = mk(new THREE.BoxGeometry(0.3, 0.058, 0.25), toonMat('#b8b09c'), -0.52, 0.03, -0.16, 1.03);
  dull.rotation.y = 0.55;
  const mint = mk(new THREE.BoxGeometry(0.32, 0.062, 0.25), toonMat('#a7decb'), 0.04, 0.085, -0.22, 1.03);
  mint.rotation.y = -0.12;
  g.add(jeans, coral, cream, lavender, dull, mint);
  g.position.set(0.28, 0.76, -1.96);
  return g;
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function getTransitionDuration(tr: Shot['transition']): number {
  switch (tr) {
    case 'wave-wipe':
      return 0.54;
    case 'iris':
      return 0.48;
    case 'fade':
    case 'zoom':
      return 0.42;
    case 'diag-wipe':
    case 'wipe':
    case 'push-left':
      return 0.38;
    case 'flash':
      return 0.28;
    default:
      return 0;
  }
}

function drawWavePath(ctx: CanvasRenderingContext2D, baseY: number, phase: number, amp: number) {
  ctx.moveTo(0, LOGICAL_H + 10);
  ctx.lineTo(0, baseY);
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const x = (LOGICAL_W / steps) * i;
    const wy =
      baseY +
      Math.sin((x / LOGICAL_W) * Math.PI * 3.2 + phase) * amp +
      Math.cos((x / LOGICAL_W) * Math.PI * 6.0 - phase * 0.8) * (amp * 0.28);
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(LOGICAL_W, LOGICAL_H + 10);
  ctx.closePath();
}

export class Step5Director3D {
  public readonly isSoftwareGl: boolean;
  private readonly isMobile: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private rooms: Record<RoomId, RoomMeta>;
  private contextLost = false;
  private onContextChange?: (lost: boolean) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;
  private allRoomIds: RoomId[] = [
    'front-door',
    'classroom',
    'cafeteria',
    'hallway',
    'home-bathroom',
    'school-bathroom',
    'kitchen',
    'bedroom',
    'cast-stage',
  ];

  private momo: Character3D;
  private tori: Character3D;
  private mom: Character3D;

  // Reusable dreamy confetti 3D backdrop group for c2-s3a ("Challenge accepted!")
  private confettiGroup: THREE.Group;

  // Hand props
  private momoGloss: THREE.Group;
  private momGloss: THREE.Group;
  private momoBag: THREE.Group;
  private momMug: THREE.Group;
  private momoBook: THREE.Group;
  private momoSpoonL: THREE.Group;
  private momoSpoonR: THREE.Group;
  private momoBrush: THREE.Group;
  private momoCloth: THREE.Group;
  private momoBeet: THREE.Group;
  private momoIce: THREE.Group;
  private momoOatBowl: THREE.Group;
  private momoVaseline: THREE.Group;
  private momoTissue: THREE.Group;
  private momoPencil: THREE.Group;
  private momoShoe: THREE.Group;
  private momoScarf: THREE.Group;
  private momoHeadScarf: THREE.Group;
  private momoLotion: THREE.Group;
  private momoHanger: THREE.Group;
  private momoDullHanger: THREE.Group;
  private bedClothesPile: THREE.Group;
  private toriPhone: THREE.Group;

  private currentMomoOutfit = 'hoodie';
  private currentMomoHair: FaceGlowState = 'day1';
  private currentToriOutfit = 'day1-vest';

  // Offscreen transition & bokeh snapshot buffers
  private prevCanvas: HTMLCanvasElement;
  private prevCtx: CanvasRenderingContext2D;
  private currCanvas: HTMLCanvasElement;
  private currCtx: CanvasRenderingContext2D;
  private blurCanvas: HTMLCanvasElement;
  private blurCtx: CanvasRenderingContext2D;

  private lastRoom: RoomId | 'dream' | null = null;
  private cachedPrevKey = '';

  constructor() {
    this.isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: 'default',
      preserveDrawingBuffer: true,
    });

    // Detect software GL directly from the live context (avoids wasting an extra WebGL context on mobile!)
    let software = false;
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      software = false;
    }
    this.isSoftwareGl = software;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor('#efe2ec', 1);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(OUT_W, OUT_H, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.onContextChange?.(true);
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
      this.lastRoom = null;
      this.cachedPrevKey = '';
      this.renderer.setSize(OUT_W, OUT_H, false);
      this.renderer.setClearColor('#efe2ec', 1);
      this.onContextChange?.(false);
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound, false);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#efe2ec');
    this.scene.add(createSkyDome());

    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
    this.camera.position.set(0, 1.68, 4.6);

    this.hemi = new THREE.HemisphereLight('#fff6ee', '#e8c8d4', 1.34);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff3da', 0.95);
    this.sun.position.set(0, 10, 8);
    this.sun.castShadow = !this.isSoftwareGl && !this.isMobile;
    this.sun.shadow.mapSize.set(512, 512);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.camera.left = -8;
    this.sun.shadow.camera.right = 8;
    this.sun.shadow.camera.top = 8;
    this.sun.shadow.camera.bottom = -8;
    this.scene.add(this.sun);

    this.rooms = buildAllRooms();
    this.allRoomIds.forEach((id) => {
      this.rooms[id].group.visible = false;
      this.scene.add(this.rooms[id].group);
    });

    // Dream confetti 3D stage (for c2-s3a "Challenge accepted!")
    this.confettiGroup = new THREE.Group();
    const dreamBack = mk(
      new THREE.PlaneGeometry(16, 10),
      new THREE.MeshBasicMaterial({ color: '#ffdbe9' }),
      0, 2.2, -3.5, 0, false
    );
    this.confettiGroup.add(dreamBack);
    const confettiColors = ['#ff8db8', '#ffe17d', '#8de0d0', '#b7a0f5', '#ffffff', '#ffa87a'];
    for (let i = 0; i < 36; i++) {
      const col = confettiColors[i % confettiColors.length];
      const angle = (i / 36) * Math.PI * 2;
      const rad = 1.0 + (i % 5) * 0.48;
      const shape =
        i % 3 === 0
          ? new THREE.OctahedronGeometry(0.11, 0)
          : new THREE.BoxGeometry(0.14, 0.08, 0.02);
      const piece = mk(
        shape,
        new THREE.MeshBasicMaterial({ color: col }),
        Math.cos(angle) * rad * 1.35,
        1.55 + Math.sin(angle) * rad * 0.65,
        -1.9 - (i % 4) * 0.25,
        0,
        false
      );
      piece.userData = { baseY: piece.position.y, phase: i * 0.55 };
      this.confettiGroup.add(piece);
    }
    this.confettiGroup.visible = false;
    this.scene.add(this.confettiGroup);

    // Build all 3 heroes for Act 1!
    this.momo = buildMomo3D('hoodie');
    this.momo.setHairState?.('day1');
    this.tori = buildTori3D('day1-vest');
    this.mom = buildMom3D('sage-cardi');

    // Hand props — all mounted cleanly to each hero's articulated palm propSocket!
    this.momoGloss = makeLipGlossProp();
    this.momoGloss.position.set(0, 0, 0);
    this.scene.add(this.momoGloss);

    this.momGloss = makeLipGlossProp();
    this.momGloss.visible = false;
    this.mom.rightArm.propSocket.add(this.momGloss);

    this.momoBag = makeLunchBagProp();
    this.momo.leftArm.propSocket.add(this.momoBag);
    this.momMug = makeMugProp();
    this.mom.leftArm.propSocket.add(this.momMug);

    this.momoBook = makeNotebookProp();
    this.momo.leftArm.propSocket.add(this.momoBook);
    this.momoSpoonL = makeSpoonProp();
    this.momo.leftArm.propSocket.add(this.momoSpoonL);
    this.momoSpoonR = makeSpoonProp();
    this.momo.rightArm.propSocket.add(this.momoSpoonR);
    this.momoBrush = makeToothbrushProp();
    this.momo.rightArm.propSocket.add(this.momoBrush);
    this.momoCloth = makeWashclothProp();
    this.momo.rightArm.propSocket.add(this.momoCloth);
    this.momoBeet = makeBeetProp();
    this.momo.rightArm.propSocket.add(this.momoBeet);
    this.momoIce = makeIceCubeProp();
    this.momo.rightArm.propSocket.add(this.momoIce);
    this.momoOatBowl = makeOatBowlProp();
    this.momo.leftArm.propSocket.add(this.momoOatBowl);
    this.momoVaseline = makeVaselineProp();
    this.momo.rightArm.propSocket.add(this.momoVaseline);
    this.momoTissue = makeTissueProp();
    this.momo.rightArm.propSocket.add(this.momoTissue);
    this.momoPencil = makePencilProp();
    this.momo.rightArm.propSocket.add(this.momoPencil);
    this.momoShoe = makeShoeProp();
    this.momo.leftArm.propSocket.add(this.momoShoe);
    this.momoScarf = makeScarfProp();
    this.momo.leftArm.propSocket.add(this.momoScarf);
    this.momoHeadScarf = makeHeadScarfProp();
    this.momo.head.add(this.momoHeadScarf);
    this.momoLotion = makeLotionProp();
    this.momo.rightArm.propSocket.add(this.momoLotion);
    this.momoHanger = makeHangerProp('#ff9ab6', '#ff82a5');
    this.momo.rightArm.propSocket.add(this.momoHanger);
    this.momoDullHanger = makeHangerProp('#b8b09c', '#a8a08c');
    this.momo.rightArm.propSocket.add(this.momoDullHanger);
    this.bedClothesPile = makeBedClothesPile();
    this.rooms.bedroom.group.add(this.bedClothesPile);
    this.toriPhone = makePhoneProp();
    this.tori.leftArm.propSocket.add(this.toriPhone);

    this.scene.add(this.momo.root, this.tori.root, this.mom.root);

    this.prevCanvas = document.createElement('canvas');
    this.prevCanvas.width = OUT_W;
    this.prevCanvas.height = OUT_H;
    this.prevCtx = this.prevCanvas.getContext('2d')!;

    this.currCanvas = document.createElement('canvas');
    this.currCanvas.width = OUT_W;
    this.currCanvas.height = OUT_H;
    this.currCtx = this.currCanvas.getContext('2d')!;

    // Tiny bokeh buffer for smooth, fast, driver-safe blurred room backdrops (replaces ctx.filter blur)
    this.blurCanvas = document.createElement('canvas');
    this.blurCanvas.width = 240;
    this.blurCanvas.height = 135;
    this.blurCtx = this.blurCanvas.getContext('2d')!;
    this.blurCtx.imageSmoothingEnabled = true;
    this.blurCtx.imageSmoothingQuality = 'high';
  }

  public isContextLost(): boolean {
    try {
      return this.contextLost || (this.renderer.getContext()?.isContextLost?.() ?? false);
    } catch {
      return true;
    }
  }

  public setContextListener(cb?: (lost: boolean) => void) {
    this.onContextChange = cb;
  }

  private drawWarmRoomFallback(targetCtx: CanvasRenderingContext2D, roomId: RoomId | 'dream') {
    const pal: Record<RoomId | 'dream', [string, string]> = {
      'front-door': ['#d8cbe8', '#f2d9cb'],
      classroom: ['#f7ecd4', '#dfc29e'],
      cafeteria: ['#d6eff1', '#f6e7ee'],
      hallway: ['#f2c2d0', '#e6e8f2'],
      'home-bathroom': ['#d7e8f8', '#f3f7fc'],
      'school-bathroom': ['#f4d6e2', '#f7eef2'],
      kitchen: ['#f7e3ee', '#d8f1ec'],
      bedroom: ['#dfd2f0', '#f7dce5'],
      'cast-stage': ['#f7d9e8', '#fdeed6'],
      dream: ['#ffdbe9', '#fff3da'],
    };
    const [topCol, botCol] = pal[roomId] || ['#efe2ec', '#f8ecf0'];
    const g = targetCtx.createLinearGradient(0, 0, 0, OUT_H);
    g.addColorStop(0, topCol);
    g.addColorStop(1, botCol);
    targetCtx.fillStyle = g;
    targetCtx.fillRect(0, 0, OUT_W, OUT_H);
  }

  public getBeatMeta(clipIndex: number, offsetSec: number): Step5BeatMeta {
    const clip = CLIPS[Math.max(0, Math.min(CLIPS.length - 1, clipIndex))];
    let shot = clip.shots[0];
    for (let i = clip.shots.length - 1; i >= 0; i--) {
      if (offsetSec >= clip.shots[i].start) {
        shot = clip.shots[i];
        break;
      }
    }
    const meta = BEAT_META[shot.id] || BEAT_META['c1-s1a'];
    return { id: shot.id, ...meta };
  }

  private setHeroOutfits(momoOutfit: string, momoHair: FaceGlowState, toriOutfit = 'day1-vest') {
    if (this.currentMomoOutfit !== momoOutfit) {
      this.momo.setOutfit?.(momoOutfit);
      this.currentMomoOutfit = momoOutfit;
    }
    if (this.currentMomoHair !== momoHair) {
      this.momo.setHairState?.(momoHair);
      this.currentMomoHair = momoHair;
    }
    if (this.currentToriOutfit !== toriOutfit) {
      this.tori.setOutfit?.(toriOutfit);
      this.currentToriOutfit = toriOutfit;
    }
  }

  private setActiveRoom(roomId: RoomId | 'dream') {
    if (this.lastRoom === roomId) return;
    this.allRoomIds.forEach((id) => {
      this.rooms[id].group.visible = id === roomId;
    });
    this.confettiGroup.visible = roomId === 'dream';

    if (roomId === 'dream') {
      this.hemi.color.set('#fff5fa');
      this.hemi.groundColor.set('#f5bed4');
      this.hemi.intensity = 1.48;
      this.sun.color.set('#fff6dc');
      this.sun.intensity = 0.85;
      this.sun.position.set(0, 8, 9);
    } else {
      const meta = this.rooms[roomId];
      this.hemi.color.set(meta.ambientColor);
      this.hemi.groundColor.set(meta.ambientGround);
      this.hemi.intensity = meta.ambientIntensity;
      this.sun.color.set(meta.sunColor);
      this.sun.intensity = meta.sunIntensity;
      this.sun.position.set(...meta.sunPos);
    }
    this.lastRoom = roomId;
  }

  private hideAllProps() {
    this.momoGloss.visible = false;
    this.momGloss.visible = false;
    this.momoBag.visible = false;
    this.momMug.visible = false;
    this.momoBook.visible = false;
    this.momoSpoonL.visible = false;
    this.momoSpoonR.visible = false;
    this.momoBrush.visible = false;
    this.momoCloth.visible = false;
    this.momoBeet.visible = false;
    this.momoIce.visible = false;
    this.momoOatBowl.visible = false;
    this.momoVaseline.visible = false;
    this.momoTissue.visible = false;
    this.momoPencil.visible = false;
    this.momoShoe.visible = false;
    this.momoScarf.visible = false;
    this.momoHeadScarf.visible = false;
    this.momoLotion.visible = false;
    this.momoHanger.visible = false;
    this.momoDullHanger.visible = false;
    this.bedClothesPile.visible = false;
    this.toriPhone.visible = false;
  }

  private renderShotToCanvas(
    targetCtx: CanvasRenderingContext2D,
    clipIndex: number,
    shot: Shot,
    sub: SubtitleCue | null,
    shotElapsed: number,
    shotDuration: number,
    offsetSec: number,
    voiceAmp: number,
    skipFadeOut = false
  ) {
    const p = Math.max(0, Math.min(1, shotElapsed / Math.max(0.1, shotDuration)));

    // ── Educational 2D card shots float INSIDE the matching soft-blurred 3D room (ZERO 2D backgrounds & NEVER fades empty!) ──
    const isFull2DCard =
      shot.overlay &&
      (shot.overlay.type === 'macro-demo' ||
        shot.overlay.type === 'hair-diversity' ||
        shot.overlay.type === 'cheat-sheet' ||
        shot.overlay.type === 'three-reasons-strip' ||
        shot.overlay.type === 'poll-card');

    if (isFull2DCard) {
      let cardRoom: RoomId | 'dream' = 'dream';
      if (shot.id === 'c5-s7b') cardRoom = 'school-bathroom';
      else if (shot.bg.startsWith('kitchen')) cardRoom = 'kitchen';
      else if (shot.bg.startsWith('classroom')) cardRoom = 'classroom';
      else if (shot.bg.startsWith('hallway')) cardRoom = 'hallway';
      else if (shot.bg === 'bathroom-vanity') cardRoom = 'home-bathroom';
      else if (shot.bg === 'bedroom-desk' || shot.bg === 'bedroom-closet') cardRoom = 'bedroom';
      else if (shot.bg === 'front-door') cardRoom = 'front-door';

      this.setActiveRoom(cardRoom);
      this.hideAllProps();
      this.momo.root.visible = false;
      this.tori.root.visible = false;
      this.mom.root.visible = false;
      if (cardRoom === 'dream') {
        for (const ch of this.confettiGroup.children) {
          if (ch.userData.phase !== undefined) {
            ch.position.y = ch.userData.baseY + Math.sin(offsetSec * 2.2 + ch.userData.phase) * 0.1;
            ch.rotation.z = offsetSec * 0.9 + ch.userData.phase;
          }
        }
        this.camera.fov = 42;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(0, 1.85, 3.6);
        this.camera.lookAt(0, 1.65, -2.0);
      } else {
        if (this.rooms[cardRoom].bgActors.length > 0) {
          animateRoomActors(this.rooms[cardRoom], offsetSec, shot.id === 'c5-s9' ? 3 : cardRoom === 'hallway' ? 1 : 0);
        }
        this.camera.fov = 42;
        this.camera.updateProjectionMatrix();
        if (shot.id === 'c5-s9') {
          // Softly blurred Hallway Section B trophy gallery behind viewer poll!
          this.camera.position.set(0.35, 1.72, -6.2);
          this.camera.lookAt(-0.15, 1.48, -11.4);
        } else {
          // Slight 3/4 depth angle so the softly blurred backdrop reads unmistakably as real 3D space!
          this.camera.position.set(0.85, 1.92, 3.35);
          this.camera.lookAt(-0.25, 1.42, -2.35);
        }
      }
      targetCtx.save();
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.globalAlpha = 1;
      if (this.isContextLost()) {
        this.drawWarmRoomFallback(targetCtx, cardRoom);
      } else {
        this.renderer.render(this.scene, this.camera);
        this.blurCtx.imageSmoothingEnabled = true;
        this.blurCtx.imageSmoothingQuality = 'high';
        this.blurCtx.drawImage(this.renderer.domElement, 0, 0, this.blurCanvas.width, this.blurCanvas.height);
        targetCtx.imageSmoothingEnabled = true;
        targetCtx.imageSmoothingQuality = 'high';
        targetCtx.drawImage(this.blurCanvas, -18, -10, OUT_W + 36, OUT_H + 20);
      }
      // Soft translucent bokeh tint so floating educational cards pop cleanly with 3D depth behind them
      targetCtx.fillStyle = cardRoom === 'dream' ? 'rgba(255, 240, 246, 0.48)' : 'rgba(255, 246, 242, 0.50)';
      targetCtx.fillRect(0, 0, OUT_W, OUT_H);
      targetCtx.scale(OUT_W / LOGICAL_W, OUT_H / LOGICAL_H);
      drawOverlay(targetCtx, shot.overlay, shotElapsed, shotDuration, offsetSec, true);
      drawPopups(targetCtx, shot.popups, shotElapsed);
      if (shot.timeTag) drawTimeTag(targetCtx, shot.timeTag, shotElapsed);
      targetCtx.restore();
      return;
    }

    // ── Choose active 3D room matching storyboard background ──
    let roomId: RoomId | 'dream' = 'front-door';
    if (shot.id === 'c5-s7') roomId = 'school-bathroom';
    else if (shot.bg.startsWith('classroom')) roomId = 'classroom';
    else if (shot.bg.startsWith('kitchen')) roomId = 'kitchen';
    else if (shot.bg === 'lunch-table') roomId = 'cafeteria';
    else if (shot.bg.startsWith('hallway')) roomId = 'hallway';
    else if (shot.bg === 'bathroom-vanity') roomId = 'home-bathroom';
    else if (shot.bg === 'bedroom-desk' || shot.bg === 'bedroom-closet') roomId = 'bedroom';
    else if (shot.bg === 'dream-confetti' || shot.bg === 'starburst-pink') roomId = 'dream';
    this.setActiveRoom(roomId);
    this.hideAllProps();

    // ── Strict Voiceover vs. On-Screen Dialogue Rule ──
    // Only animate mouths when the character is speaking ALOUD inside the scene OR hosting from her bedroom!
    const momoOnScreenSpeak =
      shot.id === 'c2-s3a' ||
      shot.id === 'c2-s5a' ||
      shot.id === 'c2-s7c' ||
      shot.id === 'c3-s1b' ||
      shot.id === 'c3-s6a' ||
      shot.id === 'c4-s4a' ||
      shot.id === 'c4-s8h' ||
      shot.id === 'c5-s1' ||
      shot.id === 'c5-s6a' ||
      shot.id === 'c5-s8a' ||
      shot.id === 'c5-s8b' ||
      shot.id === 'c6-s1a' ||
      shot.id === 'c6-s1b' ||
      shot.id === 'c6-s5' ||
      shot.id === 'c6-s8a' ||
      shot.id === 'c6-s10b';
    const toriOnScreenSpeak =
      shot.id === 'c2-s2a' ||
      shot.id === 'c2-s2b' ||
      shot.id === 'c2-s4a' ||
      shot.id === 'c4-s5b' ||
      shot.id === 'c4-s7b' ||
      shot.id === 'c5-s5a' ||
      shot.id === 'c5-s6b';
    const momOnScreenSpeak =
      shot.id === 'c1-s3a' ||
      shot.id === 'c1-s3c' ||
      shot.id === 'c3-s5' ||
      shot.id === 'c3-s6b';

    const momoTalk = momoOnScreenSpeak && sub?.speaker === 'momo';
    const toriTalk = toriOnScreenSpeak && sub?.speaker === 'tori';
    const momTalk = momOnScreenSpeak && sub?.speaker === 'mom';

    const momoMouth = momoTalk ? Math.min(1, Math.max(0.16, voiceAmp * 1.35)) : 0;
    const toriMouth = toriTalk ? Math.min(1, Math.max(0.16, voiceAmp * 1.35)) : 0;
    const momMouth = momTalk ? Math.min(1, Math.max(0.16, voiceAmp * 1.35)) : 0;

    const momoBlink = ((offsetSec + 0.4) % 3.5) > 3.36;
    const toriBlink = ((offsetSec + 1.2) % 3.8) > 3.66;
    const momBlink = ((offsetSec + 1.9) % 4.1) > 3.96;

    // ── Default Stage State ──
    let momoOutfit = clipIndex === 0 ? 'hoodie' : 'hoodie';
    let momoGlow: FaceGlowState = 'day1';
    let momoMask: FaceMaskState = 'none';
    let toriOutfit = 'day1-vest';

    let momoPos: [number, number, number] = [-0.62, 0, -1.45];
    let momoRotY = 0.22;
    let momoPose: Pose3D = 'idle';
    let momoWalk = 0;
    let momoSeated = false;
    let momoExpr: FaceEmotion = 'tired';
    let momoVis = true;

    let toriPos: [number, number, number] = [0.58, 0, -0.05];
    let toriRotY = -0.22;
    let toriPose: Pose3D = 'idle';
    let toriWalk = 0;
    let toriSeated = false;
    let toriExpr: FaceEmotion = 'sweet';
    let toriVis = false;

    let momPos: [number, number, number] = [0.56, 0, -1.45];
    let momRotY = -0.28;
    let momPose: Pose3D = 'idle';
    let momWalk = 0;
    let momExpr: FaceEmotion = 'sweet';
    let momVis = false;

    let glossMode: 'momo' | 'handoff' | 'mom' | 'none' = 'none';
    let handoffT = 0;

    let camStart: [number, number, number] = [0, 1.66, 4.45];
    let camEnd: [number, number, number] = [0, 1.66, 4.18];
    let tgtStart: [number, number, number] = [0, 1.42, -2.1];
    let tgtEnd: [number, number, number] = [0, 1.42, -2.1];
    let fov = 40;
    let camShake = 0;

    switch (shot.id) {
      // ════════════════════════ CLIP 1 ════════════════════════
      case 'c1-s1a':
        momoPos = [lerp(-0.92, -0.32, p), 0, lerp(-2.2, -1.35, p)];
        momoRotY = lerp(0.32, 0.14, p);
        momoPose = 'rubEyes';
        momoWalk = p < 0.9 ? 1 : lerp(1, 0, (p - 0.9) / 0.1);
        momoExpr = 'tired';
        glossMode = 'momo';
        camStart = [0, 1.68, 4.55];
        camEnd = [0, 1.64, 3.85];
        tgtStart = [0, 1.42, -2.2];
        tgtEnd = [-0.25, 1.44, -1.5];
        fov = 40;
        break;

      case 'c1-s1b':
        momoPos = [-0.22, 0, -1.35];
        momoRotY = 0.08;
        momoPose = 'rubEyes';
        momoExpr = 'tired';
        glossMode = 'momo';
        camStart = [-0.14, 1.61, 0.25];
        camEnd = [-0.14, 1.6, 0.02];
        tgtStart = [-0.22, 1.56, -1.35];
        tgtEnd = [-0.22, 1.56, -1.35];
        fov = 34;
        break;

      case 'c1-s2a':
        momoPos = [-0.52, 0, -1.42];
        momoRotY = p < 0.35 ? 0.34 : 0.44;
        momoPose = p < 0.7 ? 'holdUp' : 'idle';
        momoExpr = p < 0.62 ? 'tired' : 'shock';

        momVis = true;
        {
          const walkP = Math.min(1, p / 0.46);
          momPos = [lerp(1.42, 0.48, easeOutCubic(walkP)), 0, -1.4];
          momRotY = lerp(-1.12, -0.58, easeOutCubic(walkP));
          momWalk = p < 0.42 ? 1 : p < 0.5 ? lerp(1, 0, (p - 0.42) / 0.08) : 0;
          momPose = p < 0.42 ? 'walk' : p < 0.72 ? 'reachOut' : 'holdUp';
          momExpr = 'sweet';
        }
        if (p < 0.64) {
          glossMode = 'momo';
        } else {
          glossMode = 'handoff';
          handoffT = Math.min(1, (p - 0.64) / 0.24);
        }
        camStart = [0, 1.64, 3.35];
        camEnd = [0, 1.6, 2.75];
        tgtStart = [0.04, 1.42, -1.42];
        tgtEnd = [-0.02, 1.44, -1.42];
        fov = 39;
        break;

      case 'c1-s2b':
        momoPos = [-0.54, 0, -1.45];
        momoRotY = 0.36;
        momoPose = 'panic';
        momoExpr = 'shock';
        momVis = true;
        momPos = [0.54, 0, -1.45];
        momRotY = -0.36;
        momPose = 'holdUp';
        momExpr = 'sweet';
        glossMode = 'mom';
        camStart = [0, 1.62, 2.18];
        camEnd = [0, 1.6, 1.98];
        tgtStart = [0, 1.48, -1.45];
        tgtEnd = [0, 1.48, -1.45];
        fov = 37;
        break;

      case 'c1-s3a':
        // Reverse CU Mom — MOMO STAYS RIGHT WHERE SHE WAS (true cinema OTS/reverse shot!)
        momoPos = [-0.54, 0, -1.45];
        momoRotY = 0.42;
        momoPose = 'idle';
        momoExpr = 'shock';
        momVis = true;
        momPos = [0.54, 0, -1.45];
        momRotY = -0.32;
        momPose = 'holdUp';
        momExpr = 'sweet';
        glossMode = 'mom';
        camStart = [-0.08, 1.72, 0.56];
        camEnd = [-0.04, 1.72, 0.38];
        tgtStart = [0.54, 1.66, -1.45];
        tgtEnd = [0.54, 1.66, -1.45];
        fov = 32;
        break;

      case 'c1-s3b':
        // $30 SERUM 2D cutaway — BOTH Momo & Mom remain physically present in Entryway B!
        momoPos = [-0.58, 0, -1.42];
        momoRotY = 0.25;
        momoPose = 'shrug';
        momoExpr = 'shock';
        momVis = true;
        momPos = [0.56, 0, -1.42];
        momRotY = -0.34;
        momPose = 'holdUp';
        momExpr = 'sweet';
        glossMode = 'mom';
        camStart = [-0.05, 1.62, 2.18];
        camEnd = [-0.05, 1.6, 2.0];
        tgtStart = [-0.05, 1.46, -1.42];
        tgtEnd = [-0.05, 1.46, -1.42];
        fov = 38;
        break;

      case 'c1-s3c':
        momoPos = [-0.58, 0, -1.42];
        momoRotY = 0.28;
        momoPose = 'idle';
        momoExpr = offsetSec < 16.3 ? 'tired' : offsetSec < 17.35 ? 'sad' : 'sweet';
        this.momoBag.visible = true;
        momVis = true;
        momPos = [0.58, 0, -1.42];
        momRotY = -0.32;
        momPose = 'point';
        momExpr = 'sweet';
        this.momMug.visible = true;
        camStart = [0, 1.64, 2.35];
        camEnd = [0, 1.62, 2.15];
        tgtStart = [0, 1.46, -1.42];
        tgtEnd = [0, 1.46, -1.42];
        fov = 38;
        break;

      case 'c1-s4':
        // Intimate CU Momo — MOM STAYS AT HER EXACT SPOT (naturally off-edge in tight CU!)
        momoPos = [-0.58, 0, -1.42];
        momoRotY = 0.22;
        momoPose = 'idle';
        momoExpr = offsetSec < 20.8 ? 'sad' : 'sweet';
        this.momoBag.visible = true;
        momVis = true;
        momPos = [0.58, 0, -1.42];
        momRotY = -0.35;
        momPose = 'idle';
        momExpr = 'sweet';
        this.momMug.visible = true;
        camStart = [-0.08, 1.6, 0.56];
        camEnd = [-0.14, 1.6, 0.34];
        tgtStart = [-0.54, 1.52, -1.42];
        tgtEnd = [-0.56, 1.52, -1.42];
        fov = 32;
        break;

      case 'c1-s5a':
        momoPos = [0.0, 0, -0.35];
        momoRotY = 0;
        momoPose = 'chinRest';
        momoSeated = true;
        momoExpr = 'tired';
        camStart = [0, 1.72, 3.35];
        camEnd = [0, 1.62, 2.75];
        tgtStart = [0, 1.24, -1.5];
        tgtEnd = [0, 1.22, -0.9];
        fov = 40;
        break;

      case 'c1-s5b':
        momoPos = [0.0, 0, -0.35];
        momoRotY = 0;
        momoPose = 'chinRest';
        momoSeated = true;
        momoExpr = 'sad';
        camStart = [0, 1.62, 2.75];
        camEnd = [0, 1.92, 3.95];
        tgtStart = [0, 1.22, -0.9];
        tgtEnd = [0, 1.32, -2.2];
        fov = 42;
        break;

      // ════════════════════════ CLIP 2 ════════════════════════
      case 'c2-s1a':
        // Wide SEATED Cafeteria — Momo & Tori seated solidly side-by-side!
        momoOutfit = 'hoodie'; momoGlow = 'day1'; toriOutfit = 'day1-vest';
        momoPos = [-0.58, 0, -0.05]; momoRotY = 0.24; momoPose = 'chinRest'; momoSeated = true; momoExpr = 'tired';
        toriVis = true; toriPos = [0.58, 0, -0.05]; toriRotY = -0.26; toriPose = 'sit'; toriSeated = true; toriExpr = 'sweet';
        camStart = [0, 1.88, 4.4];
        camEnd = [0, 1.62, 3.25];
        tgtStart = [0, 1.22, -0.6];
        tgtEnd = [0, 1.18, -0.05];
        fov = 40;
        break;

      case 'c2-s2a':
        // Reverse CU Tori — BOTH stay SOLIDLY SEATED on the lunch bench! (No vanishing Momo, no standing in table!)
        momoOutfit = 'hoodie'; momoGlow = 'day1'; toriOutfit = 'day1-vest';
        momoPos = [-0.58, 0, -0.05]; momoRotY = 0.34; momoPose = 'chinRest'; momoSeated = true; momoExpr = 'tired';
        toriVis = true; toriPos = [0.58, 0, -0.05]; toriRotY = -0.3; toriPose = 'shrug'; toriSeated = true; toriExpr = 'shock';
        camStart = [0.05, 1.38, 2.05];
        camEnd = [0.1, 1.36, 1.82];
        tgtStart = [0.46, 1.24, -0.05];
        tgtEnd = [0.48, 1.24, -0.05];
        fov = 34;
        break;

      case 'c2-s2b':
        // Tori pitches 30-day bet — HUGE excited best-friend energy! Both stay SEATED solidly!
        momoOutfit = 'hoodie'; momoGlow = 'day1'; toriOutfit = 'day1-vest';
        momoPos = [-0.58, 0, -0.05]; momoRotY = 0.46; momoPose = 'sit'; momoSeated = true;
        momoExpr = p < 0.45 ? 'shock' : 'sweet';
        toriVis = true;
        toriPos = [0.58, Math.abs(Math.sin(offsetSec * 7.5)) * 0.045, -0.05];
        toriRotY = -0.44;
        toriPose = p < 0.36 ? 'point' : 'celebrate';
        toriSeated = true;
        toriExpr = p < 0.32 ? 'happy' : 'laugh';
        camStart = [-0.08, 1.48, 2.95];
        camEnd = [-0.04, 1.42, 2.55];
        tgtStart = [0.1, 1.24, -0.05];
        tgtEnd = [0.14, 1.25, -0.05];
        fov = 39;
        break;

      case 'c2-s3a':
        // Dream confetti burst: "Challenge accepted!" (HUGE joyful hype + bouncy jump!)
        momoOutfit = 'hoodie'; momoGlow = 'day1';
        momoPos = [0, Math.abs(Math.sin(offsetSec * 8.2)) * 0.09, -0.3];
        momoRotY = Math.sin(offsetSec * 4.5) * 0.1;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        this.momoBook.visible = true;
        camStart = [0, 1.58, 1.78];
        camEnd = [0, 1.52, 1.32];
        tgtStart = [0, 1.5, -0.3];
        tgtEnd = [0, 1.52, -0.3];
        fov = 36;
        break;

      case 'c2-s3b':
        // DAY 30 Perspective Hallway — wave-wipe time jump! Both ACTUALLY WALK!
        momoOutfit = 'cardigan'; momoGlow = 'day30'; toriOutfit = 'day30-peach';
        momoPos = [lerp(-0.98, -0.44, p), 0, lerp(-2.35, -0.85, p)];
        momoRotY = lerp(0.28, 0.22, p);
        momoPose = 'idle';
        momoWalk = p < 0.85 ? 1 : lerp(1, 0, (p - 0.85) / 0.15);
        momoExpr = 'sweet';
        this.momoBook.visible = true;

        toriVis = true;
        {
          const wp = Math.min(1, p / 0.72);
          toriPos = [lerp(1.45, 0.42, easeOutCubic(wp)), 0, lerp(-1.55, -0.85, easeOutCubic(wp))];
          toriRotY = lerp(-1.05, -0.45, easeOutCubic(wp));
          toriWalk = p < 0.68 ? 1 : p < 0.78 ? lerp(1, 0, (p - 0.68) / 0.1) : 0;
          toriPose = p < 0.68 ? 'walk' : 'reachOut';
          toriExpr = 'shock';
        }
        camStart = [0, 1.66, 3.6];
        camEnd = [0, 1.58, 2.35];
        tgtStart = [0, 1.36, -1.8];
        tgtEnd = [0, 1.4, -0.85];
        fov = 40;
        break;

      case 'c2-s4a':
        // CU Tori stunned — MOMO STAYS AT HER EXACT HALLWAY SPOT!
        momoOutfit = 'cardigan'; momoGlow = 'day30'; toriOutfit = 'day30-peach';
        momoPos = [-0.44, 0, -0.85]; momoRotY = 0.26; momoPose = 'idle'; momoExpr = 'sweet';
        this.momoBook.visible = true;
        toriVis = true; toriPos = [0.42, 0, -0.85]; toriRotY = -0.32;
        toriPose = 'reachOut'; toriExpr = 'shock';
        camStart = [-0.08, 1.58, 1.48];
        camEnd = [-0.06, 1.56, 1.24];
        tgtStart = [0.34, 1.48, -0.85];
        tgtEnd = [0.36, 1.48, -0.85];
        fov = 35;
        break;

      case 'c2-s4b':
        // Reverse CU Day 30 Momo — TORI STAYS AT HER EXACT HALLWAY SPOT (naturally off-edge on tight OTS angle!)
        momoOutfit = 'cardigan'; momoGlow = 'day30'; toriOutfit = 'day30-peach';
        momoPos = [-0.44, 0, -0.85]; momoRotY = 0.28; momoPose = 'idle'; momoExpr = 'sweet';
        this.momoBook.visible = true;
        toriVis = true; toriPos = [0.42, 0, -0.85]; toriRotY = -0.4; toriPose = 'reachOut'; toriExpr = 'shock';
        camStart = [0.06, 1.56, 1.12];
        camEnd = [0.1, 1.55, 0.88];
        tgtStart = [-0.44, 1.52, -0.85];
        tgtEnd = [-0.44, 1.52, -0.85];
        fov = 32;
        break;

      case 'c2-s5a':
        // Extreme CU Day 30 Momo — TORI STAYS RIGHT THERE in world space!
        momoOutfit = 'cardigan'; momoGlow = 'day30'; toriOutfit = 'day30-peach';
        momoPos = [-0.44, 0, -0.85]; momoRotY = 0.14; momoPose = 'shrug'; momoExpr = 'sweet';
        toriVis = true; toriPos = [0.42, 0, -0.85]; toriRotY = -0.45; toriPose = 'idle'; toriExpr = 'sweet';
        camStart = [0.02, 1.56, 0.65];
        camEnd = [0.04, 1.56, 0.45];
        tgtStart = [-0.44, 1.54, -0.85];
        tgtEnd = [-0.44, 1.54, -0.85];
        fov = 32;
        break;

      // Fast 7-hack montage 3D character cuts (solo Momo at home vanity)
      case 'c2-m1':
        momoOutfit = 'pajamas'; momoGlow = 'day1';
        momoPos = [-0.4, 0, -0.75]; momoRotY = 0.18; momoPose = 'mirrorFix'; momoExpr = 'sweet';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        camStart = [-0.22, 1.56, 0.75];
        camEnd = [-0.22, 1.56, 0.52];
        tgtStart = [-0.4, 1.52, -0.75];
        tgtEnd = [-0.4, 1.52, -0.75];
        fov = 34;
        break;

      case 'c2-m3':
        momoOutfit = 'pajamas'; momoGlow = 'day30';
        momoPos = [-0.4, 0, -0.75]; momoRotY = 0.15; momoPose = 'holdUp'; momoExpr = 'sweet';
        this.momoBrush.visible = true;
        camStart = [-0.22, 1.56, 0.75];
        camEnd = [-0.22, 1.56, 0.52];
        tgtStart = [-0.4, 1.52, -0.75];
        tgtEnd = [-0.4, 1.52, -0.75];
        fov = 34;
        break;

      case 'c2-m4':
        momoOutfit = 'pajamas'; momoGlow = 'day30';
        momoPos = [-0.4, 0, -0.75]; momoRotY = 0.15; momoPose = 'rubEyes'; momoExpr = 'sweet';
        this.momoCloth.visible = true;
        camStart = [-0.22, 1.56, 0.75];
        camEnd = [-0.22, 1.56, 0.52];
        tgtStart = [-0.4, 1.52, -0.75];
        tgtEnd = [-0.4, 1.52, -0.75];
        fov = 34;
        break;

      case 'c2-s6b':
        // DAY 5 BLUSH DISASTER TEASER — Hallway Section C (past water fountain, vending machine & pink restroom door!)
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; toriOutfit = 'day5-coral';
        momoPos = [lerp(0.88, -0.32, p), 0, lerp(-16.1, -15.3, p)];
        momoRotY = -1.08;
        momoPose = 'walk';
        momoWalk = 1.0;
        momoExpr = 'beet';
        this.momoBeet.visible = true;

        toriVis = true;
        toriPos = [lerp(0.28, -0.92, p), 0, lerp(-16.1, -15.3, p)];
        toriRotY = -1.16;
        toriPose = 'walk';
        toriWalk = 1.0;
        toriExpr = 'shock';

        camStart = [0.22, 1.62, -11.9];
        camEnd = [-0.25, 1.56, -12.5];
        tgtStart = [0.55, 1.36, -16.1];
        tgtEnd = [-0.6, 1.38, -15.35];
        fov = 38;
        camShake = 0.032;
        break;

      case 'c2-s7c':
        // Warm sunlit CU Day 30 Momo hosting straight to us in her bedroom! (Mouth MOVES!)
        momoOutfit = 'cardigan'; momoGlow = 'day30';
        momoPos = [0, 0, -0.45]; momoRotY = 0.06; momoPose = 'wave'; momoExpr = 'sweet';
        this.momoBook.visible = true;
        camStart = [0, 1.58, 1.55];
        camEnd = [0, 1.56, 1.15];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      // ════════════════════════ CLIP 3: HABIT 1/7 SPOONS ════════════════════════
      case 'c3-s1a':
        // 6:30 AM kitchen wide walk — empty hands rubbing sleepy eyes (no spoons before opening drawer!)
        momoOutfit = 'pajamas'; momoGlow = 'day1';
        momoPos = [lerp(-0.95, -0.25, p), 0, -1.95];
        momoRotY = lerp(0.55, 0.25, p);
        momoPose = 'rubEyes';
        momoWalk = p < 0.88 ? 1 : lerp(1, 0, (p - 0.88) / 0.12);
        momoExpr = 'tired';
        camStart = [0.15, 1.66, 2.8];
        camEnd = [-0.05, 1.62, 2.15];
        tgtStart = [-0.25, 1.46, -2.0];
        tgtEnd = [-0.25, 1.48, -1.95];
        fov = 41;
        break;

      case 'c3-s1b':
        // Cozy bedroom host cutaway talking straight to us about needing a 60-second eye fix!
        momoOutfit = 'pajamas'; momoGlow = 'day1';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'shrug';
        momoExpr = 'tired';
        camStart = [0, 1.58, 1.48];
        camEnd = [0, 1.56, 1.15];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c3-s2a':
        // Dramatic CU warning against bare ice cube!
        momoOutfit = 'pajamas'; momoGlow = 'day1';
        momoPos = [-0.15, 0, -1.95];
        momoRotY = 0.04;
        momoPose = 'holdUp';
        momoExpr = 'shock';
        this.momoIce.visible = true;
        camStart = [-0.1, 1.58, -0.02];
        camEnd = [-0.1, 1.58, -0.28];
        tgtStart = [-0.15, 1.54, -1.95];
        tgtEnd = [-0.15, 1.54, -1.95];
        fov = 34;
        camShake = p < 0.2 ? 0.015 : 0;
        break;

      case 'c3-s3a':
        // Walking back to mint retro fridge carrying two clean spoons
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [lerp(0.5, -1.15, p), 0, -1.95];
        momoRotY = lerp(-0.92, -0.52, p);
        momoPose = 'walk';
        momoWalk = p < 0.88 ? 1 : lerp(1, 0, (p - 0.88) / 0.12);
        momoExpr = 'sweet';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        camStart = [0.25, 1.66, 2.5];
        camEnd = [-0.15, 1.62, 1.85];
        tgtStart = [-0.55, 1.44, -2.2];
        tgtEnd = [-1.05, 1.46, -2.15];
        fov = 40;
        break;

      case 'c3-s3b':
        // Bathroom CU ACTUALLY brushing teeth with minty toothpaste foam!
        momoOutfit = 'pajamas'; momoGlow = 'normal'; momoMask = 'tooth-foam';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.14;
        momoPose = 'brushTeeth';
        momoExpr = 'sweet';
        this.momoBrush.visible = true;
        camStart = [-0.18, 1.56, 0.86];
        camEnd = [-0.18, 1.56, 0.62];
        tgtStart = [-0.35, 1.51, -0.85];
        tgtEnd = [-0.35, 1.51, -0.85];
        fov = 34;
        break;

      case 'c3-s4r':
        // Bathroom CU ACTUALLY rinsing face with empty bare hands — NO spoons while washing face!
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.1;
        momoPose = 'splashWater';
        momoExpr = 'sweet';
        camStart = [-0.18, 1.58, 0.94];
        camEnd = [-0.18, 1.56, 0.72];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 34;
        break;

      case 'c3-s4b':
        // Bathroom extreme CU holding cool smooth spoons under eyes
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'spoonEyes';
        momoExpr = 'sweet';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        camStart = [-0.2, 1.56, 0.56];
        camEnd = [-0.22, 1.56, 0.36];
        tgtStart = [-0.35, 1.54, -0.85];
        tgtEnd = [-0.35, 1.54, -0.85];
        fov = 32;
        break;

      case 'c3-s4c':
        // Kitchen medium sparkle: eyes bright & wide awake!
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [-0.85, 0, -2.0];
        momoRotY = 0.15;
        momoPose = 'spoonEyes';
        momoExpr = 'wink';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        camStart = [-0.35, 1.58, 0.25];
        camEnd = [-0.38, 1.58, -0.05];
        tgtStart = [-0.85, 1.52, -2.0];
        tgtEnd = [-0.85, 1.52, -2.0];
        fov = 36;
        break;

      case 'c3-s5':
        // Wide comedic kitchen two-shot: Mom walks in with mug and spots Momo! (Mom speaks!)
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [-0.85, 0, -2.0];
        momoRotY = 0.38;
        momoPose = 'spoonEyes';
        momoExpr = 'shock';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        momVis = true;
        {
          const wp = Math.min(1, p / 0.58);
          momPos = [lerp(1.55, 0.35, easeOutCubic(wp)), 0, -1.95];
          momRotY = lerp(-1.1, -0.58, easeOutCubic(wp));
          momWalk = p < 0.54 ? 1 : p < 0.62 ? lerp(1, 0, (p - 0.54) / 0.08) : 0;
          momPose = p < 0.54 ? 'walk' : 'shrug';
          momExpr = 'shock';
          this.momMug.visible = true;
        }
        camStart = [-0.05, 1.66, 2.2];
        camEnd = [-0.15, 1.62, 1.65];
        tgtStart = [-0.12, 1.48, -2.0];
        tgtEnd = [-0.25, 1.5, -1.98];
        fov = 40;
        break;

      case 'c3-s6a':
        // Reverse CU Momo happily defending her free hack (Mom stays right there in kitchen!)
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [-0.85, 0, -2.0];
        momoRotY = 0.45;
        momoPose = 'wave';
        momoExpr = 'happy';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        momVis = true;
        momPos = [0.35, 0, -1.95];
        momRotY = -0.55;
        momPose = 'idle';
        momExpr = 'sweet';
        this.momMug.visible = true;
        camStart = [-0.18, 1.58, -0.15];
        camEnd = [-0.22, 1.58, -0.35];
        tgtStart = [-0.78, 1.52, -2.0];
        tgtEnd = [-0.8, 1.52, -2.0];
        fov = 33;
        break;

      case 'c3-s6b':
        // Reverse CU Mom warming up with coffee mug (Momo stays right there in kitchen!)
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [-0.85, 0, -2.0];
        momoRotY = 0.48;
        momoPose = 'idle';
        momoExpr = 'sweet';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        momVis = true;
        momPos = [0.35, 0, -1.95];
        momRotY = -0.46;
        momPose = 'shrug';
        momExpr = 'sweet';
        this.momMug.visible = true;
        camStart = [-0.18, 1.72, -0.05];
        camEnd = [-0.12, 1.72, -0.25];
        tgtStart = [0.35, 1.66, -1.95];
        tgtEnd = [0.35, 1.66, -1.95];
        fov = 32;
        break;

      case 'c3-s7':
        // Dream confetti celebration: Habit 1 win!
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [0, Math.abs(Math.sin(offsetSec * 7.8)) * 0.08, -0.32];
        momoRotY = Math.sin(offsetSec * 3.8) * 0.09;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        this.momoSpoonL.visible = true;
        this.momoSpoonR.visible = true;
        camStart = [0, 1.58, 1.75];
        camEnd = [0, 1.54, 1.38];
        tgtStart = [0, 1.5, -0.32];
        tgtEnd = [0, 1.52, -0.32];
        fov = 36;
        break;

      // ════════════════════════ CLIP 4: HABITS 2 & 3 OATS + LASHES ════════════════════════
      case 'c4-s1a':
        // Day 3 bathroom extreme CU (brighter eyes, tiny fading chin/cheek bumps)
        momoOutfit = 'plaid'; momoGlow = 'day3';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'rubEyes';
        momoExpr = 'sweet';
        camStart = [-0.22, 1.56, 0.56];
        camEnd = [-0.22, 1.56, 0.34];
        tgtStart = [-0.35, 1.53, -0.85];
        tgtEnd = [-0.35, 1.53, -0.85];
        fov = 32;
        break;

      case 'c4-s1b':
        // Kitchen wide walk carrying oat bowl in Day 3 plaid outfit
        momoOutfit = 'plaid'; momoGlow = 'day3';
        momoPos = [lerp(-0.6, 0.45, p), 0, -1.95];
        momoRotY = lerp(0.82, 0.25, p);
        momoPose = 'walk';
        momoWalk = p < 0.88 ? 1 : lerp(1, 0, (p - 0.88) / 0.12);
        momoExpr = 'sweet';
        this.momoOatBowl.visible = true;
        camStart = [0.05, 1.66, 2.55];
        camEnd = [0.15, 1.62, 1.95];
        tgtStart = [-0.15, 1.46, -2.0];
        tgtEnd = [0.22, 1.48, -1.95];
        fov = 40;
        break;

      case 'c4-s2a':
        // Kitchen dramatic CU warning against lemon, baking soda & toothpaste!
        momoOutfit = 'plaid'; momoGlow = 'day3';
        momoPos = [0.35, 0, -1.95];
        momoRotY = 0.04;
        momoPose = 'holdUp';
        momoExpr = 'shock';
        camStart = [0.28, 1.58, 0.02];
        camEnd = [0.28, 1.58, -0.24];
        tgtStart = [0.35, 1.54, -1.95];
        tgtEnd = [0.35, 1.54, -1.95];
        fov = 34;
        camShake = p < 0.14 ? 0.014 : 0;
        break;

      case 'c4-s2b':
        // Kitchen medium sparkle mixing oat & honey bowl!
        momoOutfit = 'plaid'; momoGlow = 'day3';
        momoPos = [0.35, 0, -1.95];
        momoRotY = 0.12;
        momoPose = 'mixOat';
        momoExpr = 'wink';
        this.momoOatBowl.visible = true;
        this.momoSpoonR.visible = true;
        camStart = [0.25, 1.58, 0.45];
        camEnd = [0.25, 1.56, 0.15];
        tgtStart = [0.35, 1.46, -1.95];
        tgtEnd = [0.35, 1.46, -1.95];
        fov = 37;
        break;

      case 'c4-s3c':
        // Home bathroom CU smoothing creamy OAT & HONEY MASK onto clean damp cheeks!
        momoOutfit = 'plaid'; momoGlow = 'day3'; momoMask = 'oat-honey';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'rubMask';
        momoExpr = 'sweet';
        camStart = [-0.18, 1.58, 0.94];
        camEnd = [-0.18, 1.56, 0.68];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 34;
        break;

      case 'c4-s3d':
        // Bedroom DESK: Momo ACTUALLY sits writing math homework with the creamy oat mask ON her cheeks!
        momoOutfit = 'plaid'; momoGlow = 'day3'; momoMask = 'oat-honey';
        momoPos = [2.55, 0, -2.52];
        momoRotY = Math.PI; // facing pink desk & open math notebook (-Z)
        momoPose = 'sitWrite';
        momoSeated = true;
        momoExpr = 'sweet';
        this.momoPencil.visible = true;
        // Front-left 3/4 desk corner angle showing her oat-mask face, moving pencil & open math notebook!
        camStart = [1.55, 1.44, -3.52];
        camEnd = [1.72, 1.4, -3.44];
        tgtStart = [2.52, 1.18, -2.62];
        tgtEnd = [2.55, 1.22, -2.62];
        fov = 42;
        break;

      case 'c4-s3e':
        // Home bathroom CU ACTUALLY rinsing oat mask away with splashing lukewarm water!
        momoOutfit = 'plaid'; momoGlow = 'normal'; momoMask = p < 0.65 ? 'oat-rinse' : 'none';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'splashWater';
        momoExpr = 'sweet';
        camStart = [-0.18, 1.58, 0.92];
        camEnd = [-0.18, 1.56, 0.65];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 34;
        break;

      case 'c4-s4a':
        // Cozy bedroom host speaking warmly about why oats calm redness & honey locks moisture!
        momoOutfit = 'plaid'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'wave';
        momoExpr = 'happy';
        camStart = [0, 1.58, 1.48];
        camEnd = [0, 1.56, 1.12];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c4-s4b':
        // Dream confetti CU celebrating Habit 2 smooth dewy skin!
        momoOutfit = 'plaid'; momoGlow = 'normal';
        momoPos = [0, Math.abs(Math.sin(offsetSec * 7.6)) * 0.08, -0.32];
        momoRotY = Math.sin(offsetSec * 3.5) * 0.08;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        camStart = [0, 1.58, 1.75];
        camEnd = [0, 1.54, 1.38];
        tgtStart = [0, 1.5, -0.32];
        tgtEnd = [0, 1.52, -0.32];
        fov = 36;
        break;

      case 'c4-s5a':
        // Day 4 Classroom: Momo ACTUALLY rests chin in palm at desk, Tori walks right beside her & knocks her elbow off!
        momoOutfit = 'coral-tee'; momoGlow = 'day3'; toriOutfit = 'day4-yellow';
        momoPos = [0, 0, -0.35];
        momoRotY = p < 0.63 ? 0.08 : 0.44;
        momoPose = p < 0.62 ? 'chinRest' : 'elbowDropped';
        momoSeated = true;
        momoExpr = p < 0.62 ? 'tired' : 'shock';
        this.momoPencil.visible = true;

        toriVis = true;
        {
          const wp = Math.min(1, p / 0.56);
          toriPos = [lerp(1.28, 0.62, easeOutCubic(wp)), 0, lerp(0.45, -0.25, easeOutCubic(wp))];
          toriRotY = lerp(-0.98, -0.78, easeOutCubic(wp));
          toriWalk = p < 0.52 ? 1 : p < 0.58 ? lerp(1, 0, (p - 0.52) / 0.06) : 0;
          toriPose = p < 0.54 ? 'walk' : p < 0.72 ? 'tapElbow' : 'point';
          toriSeated = false;
          toriExpr = 'sweet';
        }
        camStart = [0.22, 1.62, 2.55];
        camEnd = [0.22, 1.5, 1.92];
        tgtStart = [0.24, 1.24, -0.35];
        tgtEnd = [0.26, 1.26, -0.35];
        fov = 38;
        camShake = p >= 0.62 && p < 0.69 ? 0.022 : 0;
        break;

      case 'c4-s5b':
        // Reverse CU Tori scolding aloud about germs with phone — Momo stays seated at her desk!
        momoOutfit = 'coral-tee'; momoGlow = 'day3'; toriOutfit = 'day4-yellow';
        momoPos = [0, 0, -0.35];
        momoRotY = 0.42;
        momoPose = 'sit';
        momoSeated = true;
        momoExpr = 'shock';
        this.momoPencil.visible = true;

        toriVis = true;
        toriPos = [0.86, 0, -0.25];
        toriRotY = -0.58;
        toriPose = 'point';
        toriSeated = false;
        toriExpr = 'shock';
        this.toriPhone.visible = true;

        camStart = [0.22, 1.56, 1.75];
        camEnd = [0.28, 1.56, 1.48];
        tgtStart = [0.76, 1.48, -0.25];
        tgtEnd = [0.78, 1.48, -0.25];
        fov = 34;
        break;

      case 'c4-s6':
        // Reverse CU Momo smiling weeks later as bumps calm down! (Tori stays standing beside desk!)
        momoOutfit = 'coral-tee'; momoGlow = 'normal'; toriOutfit = 'day4-yellow';
        momoPos = [0, 0, -0.35];
        momoRotY = 0.34;
        momoPose = 'celebrate';
        momoSeated = true;
        momoExpr = 'wink';
        this.momoBook.visible = true;

        toriVis = true;
        toriPos = [0.86, 0, -0.25];
        toriRotY = -0.62;
        toriPose = 'idle';
        toriSeated = false;
        toriExpr = 'sweet';

        camStart = [0.35, 1.46, 1.7];
        camEnd = [0.28, 1.44, 1.35];
        tgtStart = [0.04, 1.24, -0.35];
        tgtEnd = [0.02, 1.24, -0.35];
        fov = 34;
        break;

      case 'c4-s7a':
        // Week 2 Hallway SECTION B — sunlit courtyard windows, trophy display case & cork bulletin board!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal'; toriOutfit = 'week2-mint';
        momoPos = [lerp(-0.92, -0.45, p), 0, lerp(-10.55, -9.65, p)];
        momoRotY = lerp(0.35, 0.32, p);
        momoPose = 'walk';
        momoWalk = p < 0.85 ? 1 : lerp(1, 0, (p - 0.85) / 0.15);
        momoExpr = 'sweet';

        toriVis = true;
        toriPos = [lerp(0.82, 0.45, p), 0, lerp(-10.25, -9.65, p)];
        toriRotY = -0.45;
        toriPose = p < 0.72 ? 'walk' : 'shrug';
        toriWalk = p < 0.72 ? 1 : lerp(1, 0, (p - 0.72) / 0.28);
        toriExpr = 'sweet';

        camStart = [0, 1.66, -5.6];
        camEnd = [0, 1.6, -6.5];
        tgtStart = [0, 1.42, -10.2];
        tgtEnd = [0, 1.46, -9.65];
        fov = 40;
        break;

      case 'c4-s7b':
        // Reverse CU Tori teasing beside trophy gallery — Momo stays right there!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal'; toriOutfit = 'week2-mint';
        momoPos = [-0.45, 0, -9.65];
        momoRotY = 0.42;
        momoPose = 'idle';
        momoExpr = 'sweet';

        toriVis = true;
        toriPos = [0.45, 0, -9.65];
        toriRotY = -0.45;
        toriPose = 'point';
        toriExpr = 'laugh';

        camStart = [-0.12, 1.58, -7.52];
        camEnd = [-0.08, 1.56, -7.78];
        tgtStart = [0.38, 1.5, -9.65];
        tgtEnd = [0.4, 1.5, -9.65];
        fov = 33;
        break;

      case 'c4-s8h':
        // Cozy bedroom host introducing Habit 3 before the dramatic bathroom Vaseline reveal!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'wave';
        momoExpr = 'sweet';
        camStart = [0, 1.58, 1.52];
        camEnd = [0, 1.56, 1.15];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c4-s8a':
        // Home bathroom HERO REVEAL right as she says "plain Vaseline!" (at ~0.75s)
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'holdUp';
        momoExpr = shotElapsed >= 0.65 ? 'wink' : 'sweet';
        this.momoVaseline.visible = true;
        {
          const revealT = Math.max(0, Math.min(1, (shotElapsed - 0.5) / 0.65));
          const revE = easeOutCubic(revealT);
          this.momoVaseline.scale.setScalar(1.0 + revE * 0.95);
          camStart = [-0.18, 1.58, 1.38];
          camEnd = [-0.12, 1.52, 0.88];
          tgtStart = [-0.35, 1.48, -0.85];
          tgtEnd = [-0.26, 1.46, -0.85];
        }
        fov = 35;
        break;

      case 'c4-s9w':
        // Home bathroom CU ACTUALLY washing her face right on "right after washing your face"!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'splashWater';
        momoExpr = 'sweet';
        camStart = [-0.18, 1.58, 0.92];
        camEnd = [-0.18, 1.56, 0.66];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 34;
        break;

      case 'c4-s9a':
        // Home bathroom CU pressing clean dry tissue over brows
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'holdUp';
        momoExpr = 'sweet';
        this.momoTissue.visible = true;
        camStart = [-0.2, 1.58, 0.92];
        camEnd = [-0.2, 1.58, 0.65];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 34;
        break;

      case 'c4-s9c':
        // Home bathroom glow CU brushing brows upward with clean dry toothbrush!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'brushBrows';
        momoExpr = 'wink';
        this.momoBrush.visible = true;
        camStart = [-0.2, 1.58, 0.88];
        camEnd = [-0.22, 1.58, 0.58];
        tgtStart = [-0.35, 1.54, -0.85];
        tgtEnd = [-0.35, 1.54, -0.85];
        fov = 33;
        break;

      case 'c4-s10a':
        // Show jar on "pinpoint of Vaseline", then bare warm fingertip press upward on lashes!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.06;
        momoPose = shotElapsed < 3.2 ? 'holdUp' : 'pressLashes';
        momoExpr = 'sweet';
        this.momoVaseline.visible = shotElapsed < 3.2;
        camStart = [-0.18, 1.58, 1.24];
        camEnd = [-0.18, 1.56, 0.88];
        tgtStart = [-0.35, 1.5, -0.85];
        tgtEnd = [-0.35, 1.5, -0.85];
        fov = 35;
        break;

      case 'c4-s11':
        // Home bathroom CU separating any stuck lashes cleanly with toothbrush
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'brushBrows';
        momoExpr = 'sweet';
        this.momoBrush.visible = true;
        camStart = [-0.2, 1.58, 0.88];
        camEnd = [-0.2, 1.58, 0.62];
        tgtStart = [-0.35, 1.53, -0.85];
        tgtEnd = [-0.35, 1.53, -0.85];
        fov = 33;
        break;

      case 'c4-s12b':
        // Sunlit classroom glow CU Act 2 finale: lifted glossy lashes smiling!
        momoOutfit = 'sage-sweat'; momoGlow = 'normal';
        momoPos = [0.86, Math.abs(Math.sin(offsetSec * 7.2)) * 0.055, -0.25];
        momoRotY = Math.sin(offsetSec * 3.4) * 0.08;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        camStart = [0.68, 1.58, 1.48];
        camEnd = [0.72, 1.56, 1.15];
        tgtStart = [0.86, 1.52, -0.25];
        tgtEnd = [0.86, 1.52, -0.25];
        fov = 35;
        break;

      // ════════════════════════ CLIP 5: HABIT 4 BEET BLUSH DISASTER ════════════════════════
      case 'c5-s1':
        // Cozy sunlit bedroom host holding a beet introducing Habit 4 & Day 5 fail!
        momoOutfit = 'butter-knit'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'holdUp';
        momoExpr = 'sweet';
        this.momoBeet.visible = true;
        camStart = [0, 1.58, 1.5];
        camEnd = [0, 1.56, 1.14];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c5-s2a':
        // Dramatic vanity CU warning against scrubbing raw lips with sugar!
        momoOutfit = 'butter-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.06;
        momoPose = 'holdUp';
        momoExpr = 'shock';
        camStart = [-0.2, 1.58, 0.92];
        camEnd = [-0.2, 1.58, 0.65];
        tgtStart = [-0.35, 1.53, -0.85];
        tgtEnd = [-0.35, 1.53, -0.85];
        fov = 34;
        camShake = p < 0.14 ? 0.015 : 0;
        break;

      case 'c5-s2b':
        // Vanity extreme CU gently pressing warm damp washcloth over lips!
        momoOutfit = 'butter-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'rubEyes';
        momoExpr = 'sweet';
        this.momoCloth.visible = true;
        camStart = [-0.2, 1.56, 0.64];
        camEnd = [-0.2, 1.56, 0.42];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 32;
        break;

      case 'c5-s3a':
        // Kitchen wide walk carrying fresh beet slice from the fridge!
        momoOutfit = 'butter-knit'; momoGlow = 'normal';
        momoPos = [lerp(-0.9, 0.35, p), 0, -1.95];
        momoRotY = lerp(0.85, 0.25, p);
        momoPose = 'walk';
        momoWalk = p < 0.88 ? 1 : lerp(1, 0, (p - 0.88) / 0.12);
        momoExpr = 'laugh';
        this.momoBeet.visible = true;
        camStart = [0.05, 1.66, 2.55];
        camEnd = [0.15, 1.62, 1.92];
        tgtStart = [-0.2, 1.46, -2.0];
        tgtEnd = [0.15, 1.48, -1.95];
        fov = 40;
        break;

      case 'c5-s3b2':
        // Home bathroom CU gently dabbing & blending berry tint onto lips and cheeks!
        momoOutfit = 'butter-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.06;
        momoPose = 'dabLips';
        momoExpr = 'sweet';
        camStart = [-0.2, 1.58, 0.86];
        camEnd = [-0.2, 1.58, 0.58];
        tgtStart = [-0.35, 1.53, -0.85];
        tgtEnd = [-0.35, 1.53, -0.85];
        fov = 33;
        break;

      case 'c5-s4a':
        // Dramatic starburst freeze: "Emphasis on within 3 seconds."
        momoOutfit = 'butter-knit'; momoGlow = 'normal';
        momoPos = [0, 0, -0.35];
        momoRotY = 0.04;
        momoPose = 'holdUp';
        momoExpr = 'shock';
        this.momoBeet.visible = true;
        camStart = [0, 1.56, 1.42];
        camEnd = [0, 1.56, 0.98];
        tgtStart = [0, 1.52, -0.35];
        tgtEnd = [0, 1.52, -0.35];
        fov = 35;
        camShake = p < 0.2 ? 0.022 : 0;
        break;

      case 'c5-s4b2':
        // Flashback Day 5 bedroom sprint hunting for left shoe with neon beet circles!
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = 'beet-circles';
        momoPos = [lerp(-1.25, 1.15, p), 0, -0.45];
        momoRotY = 1.05;
        momoPose = 'walk';
        momoWalk = 1.0;
        momoExpr = 'beet';
        this.momoShoe.visible = true;
        camStart = [0, 1.66, 2.85];
        camEnd = [0.2, 1.62, 2.35];
        tgtStart = [-0.2, 1.4, -0.45];
        tgtEnd = [0.55, 1.42, -0.45];
        fov = 41;
        camShake = 0.026;
        break;

      case 'c5-s4c':
        // Sprinting into Hallway Section A with unblended neon-pink beet circles (NO raw beet, NO loose shoe!)
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = 'beet-circles';
        momoPos = [lerp(-0.45, -0.42, p), 0, lerp(-2.6, -1.35, p)];
        momoRotY = 0.14;
        momoPose = 'walk';
        momoWalk = 1.0;
        momoExpr = 'beet';
        camStart = [-0.15, 1.62, 2.25];
        camEnd = [-0.15, 1.58, 1.65];
        tgtStart = [-0.42, 1.44, -2.0];
        tgtEnd = [-0.42, 1.44, -1.35];
        fov = 39;
        camShake = 0.026;
        break;

      case 'c5-s5a':
        // Reverse CU Tori in Day 5 coral shocked — Momo with beet circles stays right in Section A!
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = 'beet-circles'; toriOutfit = 'day5-coral';
        momoPos = [-0.45, 0, -1.35];
        momoRotY = 0.42;
        momoPose = 'panic';
        momoExpr = 'beet';
        toriVis = true;
        toriPos = [0.45, 0, -1.35];
        toriRotY = -0.42;
        toriPose = 'point';
        toriExpr = 'shock';
        camStart = [-0.1, 1.58, 0.92];
        camEnd = [-0.06, 1.58, 0.65];
        tgtStart = [0.36, 1.5, -1.35];
        tgtEnd = [0.38, 1.5, -1.35];
        fov = 34;
        camShake = p < 0.18 ? 0.018 : 0;
        break;

      case 'c5-s5b':
        // Extreme reverse CU Momo with neon pink beet circles! Tori stays right beside her!
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = 'beet-circles'; toriOutfit = 'day5-coral';
        momoPos = [-0.45, 0, -1.35];
        momoRotY = 0.25;
        momoPose = 'panic';
        momoExpr = 'beet';
        toriVis = true;
        toriPos = [0.45, 0, -1.35];
        toriRotY = -0.46;
        toriPose = 'point';
        toriExpr = 'shock';
        camStart = [0.05, 1.56, 0.46];
        camEnd = [0.05, 1.56, 0.25];
        tgtStart = [-0.45, 1.54, -1.35];
        tgtEnd = [-0.45, 1.54, -1.35];
        fov = 32;
        camShake = p < 0.2 ? 0.018 : 0;
        break;

      case 'c5-s6a':
        // Reverse CU Momo speaking aloud in panic: "Oh no, I forgot to blend..." (ZERO beetroot in school!)
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = 'beet-circles'; toriOutfit = 'day5-coral';
        momoPos = [-0.45, 0, -1.35];
        momoRotY = 0.36;
        momoPose = 'panic';
        momoExpr = 'beet';
        toriVis = true;
        toriPos = [0.45, 0, -1.35];
        toriRotY = -0.45;
        toriPose = 'shrug';
        toriExpr = 'shock';
        camStart = [0.04, 1.58, 0.85];
        camEnd = [0.02, 1.58, 0.62];
        tgtStart = [-0.42, 1.52, -1.35];
        tgtEnd = [-0.42, 1.52, -1.35];
        fov = 34;
        break;

      case 'c5-s6b':
        // Day 5 drag sprint through Hallway Section C past fountain, vending machine & pink restroom door!
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = 'beet-circles'; toriOutfit = 'day5-coral';
        momoPos = [lerp(0.88, -0.32, p), 0, lerp(-16.1, -15.3, p)];
        momoRotY = -1.08;
        momoPose = 'walk';
        momoWalk = 1.0;
        momoExpr = 'beet';
        toriVis = true;
        toriPos = [lerp(0.28, -0.92, p), 0, lerp(-16.1, -15.3, p)];
        toriRotY = -1.16;
        toriPose = 'walk';
        toriWalk = 1.0;
        toriExpr = 'shock';
        camStart = [0.22, 1.62, -11.9];
        camEnd = [-0.25, 1.56, -12.5];
        tgtStart = [0.55, 1.36, -16.1];
        tgtEnd = [-0.6, 1.38, -15.35];
        fov = 38;
        camShake = 0.03;
        break;

      case 'c5-s7':
        // SCHOOL BATHROOM (subway tiles + hot pink trim + pink-white checker floor)! Emergency cheek scrub!
        momoOutfit = 'butter-knit'; momoGlow = 'day5'; momoMask = p < 0.72 ? 'beet-fade' : 'none'; toriOutfit = 'day5-coral';
        momoPos = [-0.45, 0, -1.05];
        momoRotY = 0.25;
        momoPose = 'scrubCheeks';
        momoExpr = 'shock';
        this.momoCloth.visible = true;
        toriVis = true;
        toriPos = [0.62, 0, -0.95];
        toriRotY = -0.52;
        toriPose = 'idle';
        toriExpr = 'shock';
        camStart = [0.1, 1.58, 1.45];
        camEnd = [-0.08, 1.56, 0.96];
        tgtStart = [-0.1, 1.48, -1.05];
        tgtEnd = [-0.22, 1.5, -1.05];
        fov = 36;
        break;

      case 'c5-s8a':
        // Warm sunlit bedroom host with soft blended rosy flush!
        momoOutfit = 'butter-knit'; momoGlow = 'normal'; momoMask = 'rosy-flush';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'dabLips';
        momoExpr = 'sweet';
        camStart = [0, 1.58, 1.48];
        camEnd = [0, 1.56, 1.15];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c5-s8b':
        // Glowing bedroom payoff CU showing the prettiest natural rosy flush!
        momoOutfit = 'butter-knit'; momoGlow = 'normal'; momoMask = 'rosy-flush';
        momoPos = [0, Math.abs(Math.sin(offsetSec * 6.5)) * 0.045, -0.45];
        momoRotY = Math.sin(offsetSec * 3.0) * 0.06;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        camStart = [0, 1.58, 1.32];
        camEnd = [0, 1.56, 1.02];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 34;
        break;

      // ════════════════════════ CLIP 6: HABITS 5, 6 & 7 HAIR, SCENT & OUTFITS ════════════════════════
      case 'c6-s1a':
        // Week 3 bedroom wide host introducing Hair, Scent & Outfit upgrades!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.05;
        momoPose = 'wave';
        momoExpr = 'laugh';
        this.momoBrush.visible = true;
        camStart = [0, 1.62, 2.35];
        camEnd = [0, 1.58, 1.68];
        tgtStart = [0, 1.48, -0.45];
        tgtEnd = [0, 1.5, -0.45];
        fov = 39;
        break;

      case 'c6-s1b':
        // Cozy home bedroom host announcing 3 $0 upgrades (NO random school hallway!)
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [0, Math.abs(Math.sin(offsetSec * 6.0)) * 0.04, -0.45];
        momoRotY = 0.05;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        this.momoBrush.visible = true;
        camStart = [0, 1.58, 1.45];
        camEnd = [0, 1.56, 1.12];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c6-s2a':
        // Home bathroom medium shifting hair part slightly off-center!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'smoothHair';
        momoExpr = 'sweet';
        camStart = [-0.18, 1.58, 1.24];
        camEnd = [-0.18, 1.56, 0.92];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 35;
        break;

      case 'c6-s3a':
        // Home bathroom extreme CU taming flyaways with toothbrush!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'brushBrows';
        momoExpr = 'sweet';
        this.momoBrush.visible = true;
        camStart = [-0.2, 1.58, 0.82];
        camEnd = [-0.22, 1.58, 0.56];
        tgtStart = [-0.35, 1.55, -0.85];
        tgtEnd = [-0.35, 1.55, -0.85];
        fov = 33;
        break;

      case 'c6-s4a':
        // Bedroom medium wearing pajamas wrapping hair gently in a satin crown scarf (face 100% clear!)
        momoOutfit = 'pajamas'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'wrapHair';
        momoExpr = 'sweet';
        this.momoHeadScarf.visible = true;
        camStart = [0, 1.62, 1.68];
        camEnd = [0.06, 1.6, 1.32];
        tgtStart = [0, 1.56, -0.45];
        tgtEnd = [0, 1.56, -0.45];
        fov = 36;
        break;

      case 'c6-s5':
        // Home bedroom host introducing Habit 6 fresh scent (NO school hallway trophy gallery!)
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.06;
        momoPose = 'holdUp';
        momoExpr = 'sweet';
        camStart = [0, 1.58, 1.48];
        camEnd = [0, 1.56, 1.15];
        tgtStart = [0, 1.52, -0.45];
        tgtEnd = [0, 1.52, -0.45];
        fov = 35;
        break;

      case 'c6-s6a':
        // Home bathroom medium showing regular family lotion!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'holdUp';
        momoExpr = 'laugh';
        this.momoLotion.visible = true;
        camStart = [-0.18, 1.58, 1.25];
        camEnd = [-0.18, 1.56, 0.94];
        tgtStart = [-0.35, 1.5, -0.85];
        tgtEnd = [-0.35, 1.5, -0.85];
        fov = 35;
        break;

      case 'c6-s6b':
        // Home bathroom CU smoothing lotion onto damp neck & wrists!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'applyLotion';
        momoExpr = 'sweet';
        this.momoLotion.visible = true;
        camStart = [-0.18, 1.58, 0.92];
        camEnd = [-0.18, 1.56, 0.65];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 34;
        break;

      case 'c6-s6c':
        // Kitchen CU mixing 1 tiny drop of warm vanilla extract into lotion!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [0.25, 0, -1.95];
        momoRotY = 0.08;
        momoPose = 'applyLotion';
        momoExpr = 'laugh';
        this.momoLotion.visible = true;
        camStart = [0.18, 1.58, -0.15];
        camEnd = [0.18, 1.56, -0.45];
        tgtStart = [0.25, 1.52, -1.95];
        tgtEnd = [0.25, 1.52, -1.95];
        fov = 34;
        break;

      case 'c6-s7':
        // Home bathroom medium smoothing conditioner water through hair ends!
        momoOutfit = 'lavender-knit'; momoGlow = 'normal';
        momoPos = [-0.35, 0, -0.85];
        momoRotY = 0.08;
        momoPose = 'smoothHair';
        momoExpr = 'laugh';
        this.momoLotion.visible = true;
        camStart = [-0.18, 1.58, 1.24];
        camEnd = [-0.18, 1.56, 0.92];
        tgtStart = [-0.35, 1.52, -0.85];
        tgtEnd = [-0.35, 1.52, -0.85];
        fov = 35;
        break;

      case 'c6-s8a':
        // Habit 7 intro: bedroom host introducing Sunday closet reset with clothes piled behind her on bed!
        momoOutfit = 'coral-tee'; momoGlow = 'normal';
        momoPos = [-0.25, 0, -0.48];
        momoRotY = 0.08;
        momoPose = 'wave';
        momoExpr = 'laugh';
        this.bedClothesPile.visible = true;
        camStart = [0.15, 1.62, 1.98];
        camEnd = [-0.08, 1.58, 1.56];
        tgtStart = [-0.15, 1.48, -0.48];
        tgtEnd = [-0.22, 1.5, -0.48];
        fov = 38;
        break;

      case 'c6-s8b':
        // Sunday afternoon sunlit bedroom wide: clothes on bed behind her, walking over to window light with hanger!
        momoOutfit = 'coral-tee'; momoGlow = 'normal';
        momoPos = [lerp(-0.85, 0.05, p), 0, lerp(-0.35, -0.78, p)];
        momoRotY = lerp(0.72, 0.14, p);
        momoPose = 'walk';
        momoWalk = p < 0.78 ? 1 : lerp(1, 0, (p - 0.78) / 0.22);
        momoExpr = 'sweet';
        this.bedClothesPile.visible = true;
        this.momoHanger.visible = true;
        camStart = [-0.25, 1.72, 2.55];
        camEnd = [0.18, 1.62, 1.75];
        tgtStart = [-0.12, 1.38, -1.0];
        tgtEnd = [0.05, 1.45, -0.95];
        fov = 40;
        break;

      case 'c6-s9a':
        // Daylight color test #1: holding dull washed-out gray-yellow top beside face by window!
        momoOutfit = 'coral-tee'; momoGlow = 'normal';
        momoPos = [0, 0, -0.68];
        momoRotY = -0.14;
        momoPose = 'holdShirtSide';
        momoExpr = 'tired';
        this.bedClothesPile.visible = true;
        this.momoDullHanger.visible = true;
        camStart = [-0.32, 1.6, 1.48];
        camEnd = [-0.18, 1.58, 1.24];
        tgtStart = [0.1, 1.46, -0.68];
        tgtEnd = [0.1, 1.48, -0.68];
        fov = 36;
        break;

      case 'c6-s9b':
        // Daylight color test #2: holding bright coral-pink top beside face — instant glow!
        momoOutfit = 'coral-tee'; momoGlow = 'normal';
        momoPos = [0, 0, -0.68];
        momoRotY = 0.08;
        momoPose = 'holdShirtSide';
        momoExpr = 'laugh';
        this.bedClothesPile.visible = true;
        this.momoHanger.visible = true;
        camStart = [0.22, 1.6, 1.44];
        camEnd = [0.08, 1.58, 1.18];
        tgtStart = [0.08, 1.48, -0.68];
        tgtEnd = [0.08, 1.5, -0.68];
        fov = 35;
        break;

      case 'c6-s10a1':
        // Outfit tweak #1: REAL 3D mid-body shot showing both articulated hands pinching & front-tucking hem!
        momoOutfit = 'cardigan'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = 0.22;
        momoPose = 'frontTuck';
        momoExpr = 'sweet';
        this.bedClothesPile.visible = true;
        camStart = [0.42, 1.38, 1.58];
        camEnd = [0.24, 1.34, 1.28];
        tgtStart = [0, 1.18, -0.45];
        tgtEnd = [0, 1.16, -0.45];
        fov = 37;
        break;

      case 'c6-s10a2':
        // Outfit tweak #2: REAL 3D angled 3/4 shot showing right hand rolling left sleeve cuff up twice!
        momoOutfit = 'cardigan'; momoGlow = 'normal';
        momoPos = [0, 0, -0.45];
        momoRotY = -0.34;
        momoPose = 'rollSleeves';
        momoExpr = 'laugh';
        this.bedClothesPile.visible = true;
        camStart = [-0.55, 1.48, 1.42];
        camEnd = [-0.36, 1.45, 1.16];
        tgtStart = [0, 1.24, -0.45];
        tgtEnd = [0, 1.26, -0.45];
        fov = 36;
        break;

      case 'c6-s10b':
        // Dream confetti CU Act 3 finale: all 7 $0 habits complete!
        momoOutfit = 'cardigan'; momoGlow = 'day30';
        momoPos = [0, Math.abs(Math.sin(offsetSec * 7.8)) * 0.085, -0.32];
        momoRotY = Math.sin(offsetSec * 3.8) * 0.09;
        momoPose = 'celebrate';
        momoExpr = 'laugh';
        camStart = [0, 1.58, 1.78];
        camEnd = [0, 1.54, 1.32];
        tgtStart = [0, 1.5, -0.32];
        tgtEnd = [0, 1.52, -0.32];
        fov = 36;
        break;
    }

    // ── Natural Cinema Eye-Line & Head-Turn System ──
    // Characters physically face & look at the person they're talking/listening to
    // instead of staring flatly into the camera! (Momo only faces camera when hosting/solo.)
    let momoLookX = 0;
    let momoHeadY = 0;
    let momoHeadX = 0;
    let toriLookX = 0;
    let toriHeadY = 0;
    let momLookX = 0;
    let momHeadY = 0;
    let momHeadX = 0;

    if (momVis && momoVis) {
      // Entryway B two-person conversation: Momo (left) <-> Mom (right)
      momoRotY = Math.max(momoRotY, 0.56);
      momRotY = Math.min(momRotY, -0.56);
      momoHeadY = 0.42;
      momoHeadX = -0.07; // slight upward gaze toward taller Mom
      momoLookX = 0.82;
      momHeadY = -0.42;
      momHeadX = 0.09; // gentle downward gaze toward Momo
      momLookX = -0.82;
    } else if (shot.id === 'c4-s5a' && p < 0.62) {
      // Math class before elbow tap: Momo gazes drowsily at her desk while Tori approaches her!
      momoHeadY = 0;
      momoHeadX = 0.08;
      momoLookX = 0;
      toriRotY = Math.min(toriRotY, -0.58);
      toriHeadY = -0.32;
      toriLookX = -0.82;
    } else if (toriVis && momoVis && shot.id !== 'c2-s6b' && shot.id !== 'c5-s6b') {
      // Cafeteria, Classroom, School Bathroom & Hallway two-person conversation: Momo (left) <-> Tori (right)
      momoRotY = Math.max(momoRotY, 0.52);
      toriRotY = Math.min(toriRotY, -0.54);
      momoHeadY = 0.38;
      momoLookX = 0.8;
      toriHeadY = -0.4;
      toriLookX = -0.82;
    } else if (shot.id === 'c2-s6b' || shot.id === 'c5-s6b') {
      // Running rush: both glancing toward their hallway escape path
      momoLookX = -0.55;
      toriLookX = -0.45;
    }

    // Apply hero wardrobes cleanly
    this.setHeroOutfits(momoOutfit, momoGlow, toriOutfit);

    // Apply hero transforms, poses, head turns & expressions
    const animT = shot.id === 'c2-s6b' || shot.id === 'c5-s6b' ? offsetSec * 1.9 : offsetSec;

    this.momo.root.visible = momoVis;
    this.momo.root.position.set(...momoPos);
    this.momo.root.rotation.y = momoRotY;
    applyPose3D(this.momo, momoPose, animT, momoTalk, momoWalk, momoSeated);
    this.momo.head.rotation.y += momoHeadY;
    this.momo.head.rotation.x += momoHeadX;
    // Reset Vaseline scale cleanly for all non-reveal shots
    if (shot.id !== 'c4-s8a') {
      this.momoVaseline.scale.setScalar(1.0);
    }

    this.momo.faceCtrl.draw({
      blink: momoBlink,
      emotion: momoExpr,
      mouthOpen: momoMouth,
      lookX: momoLookX,
      glowState: momoGlow,
      maskState: momoMask,
    });

    this.tori.root.visible = toriVis;
    this.tori.root.position.set(...toriPos);
    this.tori.root.rotation.y = toriRotY;
    applyPose3D(this.tori, toriPose, animT + 0.35, toriTalk, toriWalk, toriSeated);
    this.tori.head.rotation.y += toriHeadY;
    this.tori.faceCtrl.draw({
      blink: toriBlink,
      emotion: toriExpr,
      mouthOpen: toriMouth,
      lookX: toriLookX,
      glowState: 'normal',
    });

    this.mom.root.visible = momVis;
    this.mom.root.position.set(...momPos);
    this.mom.root.rotation.y = momRotY;
    applyPose3D(this.mom, momPose, offsetSec + 0.5, momTalk, momWalk, false);
    this.mom.head.rotation.y += momHeadY;
    this.mom.head.rotation.x += momHeadX;
    this.mom.faceCtrl.draw({
      blink: momBlink,
      emotion: momExpr,
      mouthOpen: momMouth,
      lookX: momLookX,
      glowState: 'normal',
    });

    // Exact world-space kinematics for Clip 1 physical lip gloss handoff!
    if (shot.id === 'c1-s2a' && p >= 0.44 && p < 0.72) {
      const reach = p < 0.64 ? easeOutCubic((p - 0.44) / 0.2) : 1;
      this.mom.rightArm.shoulder.rotation.set(-1.35 * reach, -0.32 * reach, -0.14);
      this.mom.rightArm.elbow.rotation.set(-0.32 * reach, 0, 0);
      this.momo.rightArm.shoulder.rotation.set(-1.35, -0.25, -0.18);
      this.momo.rightArm.elbow.rotation.set(-0.48, 0, 0);
    } else if (shot.id === 'c1-s2a' && p >= 0.72) {
      const back = easeOutCubic(Math.min(1, (p - 0.72) / 0.25));
      this.momo.rightArm.shoulder.rotation.set(lerp(-1.35, -0.92, back), -0.18, -0.24);
      this.momo.rightArm.elbow.rotation.set(lerp(-0.48, -0.32, back), 0, 0);
      this.mom.rightArm.shoulder.rotation.set(lerp(-1.35, -1.55, back), -0.15, -0.2);
      this.mom.rightArm.elbow.rotation.set(lerp(-0.32, -0.75, back), 0, 0);
    }

    // Real physical wrist-grab drag contact in Act 1 & Act 3 Day 5 hallway rush (c2-s6b & c5-s6b)!
    if (shot.id === 'c2-s6b' || shot.id === 'c5-s6b') {
      // Tori's trailing left arm reaches firmly backward to grip Momo's leading right wrist!
      this.tori.leftArm.shoulder.rotation.set(0.95, -0.22, 0.14);
      this.tori.leftArm.elbow.rotation.set(-0.18, 0, 0);
      this.momo.rightArm.shoulder.rotation.set(-1.25, -0.14, -0.16);
      this.momo.rightArm.elbow.rotation.set(-0.22, 0, 0);
    }

    // Real physical elbow-tap knock-off contact in Act 2 Day 4 math class (c4-s5a)!
    if (shot.id === 'c4-s5a' && p >= 0.56 && p < 0.7) {
      const strike = Math.sin(((p - 0.56) / 0.14) * Math.PI);
      this.tori.rightArm.shoulder.rotation.set(-1.32 - strike * 0.12, -0.36, -0.22);
      this.tori.rightArm.elbow.rotation.set(-0.18, 0, 0);
      if (p >= 0.62) {
        this.momo.leftArm.shoulder.rotation.x += strike * 0.32;
      }
    }

    this.momo.root.updateMatrixWorld(true);
    this.mom.root.updateMatrixWorld(true);

    if (glossMode === 'momo') {
      const handWorld = new THREE.Vector3(0, 0, 0.012);
      this.momo.rightArm.propSocket.localToWorld(handWorld);
      this.momoGloss.position.copy(handWorld);
      this.momoGloss.rotation.set(0.3, momoRotY, -0.25);
      this.momoGloss.visible = true;
      this.momGloss.visible = false;
    } else if (glossMode === 'handoff') {
      const a = new THREE.Vector3(0, 0, 0.012);
      const b = new THREE.Vector3(0, 0, 0.012);
      this.momo.rightArm.propSocket.localToWorld(a);
      this.mom.rightArm.propSocket.localToWorld(b);
      this.momoGloss.position.lerpVectors(a, b, easeOutCubic(handoffT));
      this.momoGloss.position.y += Math.sin(handoffT * Math.PI) * 0.04;
      this.momoGloss.rotation.set(0.3, lerp(momoRotY, momRotY, handoffT), -0.2);
      this.momoGloss.visible = true;
      this.momGloss.visible = false;
    } else if (glossMode === 'mom') {
      this.momoGloss.visible = false;
      this.momGloss.visible = true;
    }

    // Animate living background cast with unique hallway crowd variants per shot!
    if (roomId !== 'dream' && this.rooms[roomId].bgActors.length > 0) {
      const hwVar =
        shot.id === 'c2-s3b' || shot.id === 'c5-s4c' || shot.id === 'c5-s5a' || shot.id === 'c5-s5b' || shot.id === 'c5-s6a' ? 0 :
        shot.id === 'c2-s4a' || shot.id === 'c2-s4b' || shot.id === 'c2-s5a' ? 1 :
        shot.id === 'c2-s6b' || shot.id === 'c5-s6b' ? 2 : 3;
      animateRoomActors(this.rooms[roomId], offsetSec, hwVar);
    }
    if (roomId === 'dream') {
      for (const ch of this.confettiGroup.children) {
        if (ch.userData.phase !== undefined) {
          ch.position.y = ch.userData.baseY + Math.sin(offsetSec * 3.2 + ch.userData.phase) * 0.14;
          ch.rotation.z = offsetSec * 1.4 + ch.userData.phase;
          ch.rotation.x = offsetSec * 1.1;
        }
      }
    }

    // Camera tween + subtle shake on Day 5 disaster rush
    const pos = lerpVec3(camStart, camEnd, p);
    const tgt = lerpVec3(tgtStart, tgtEnd, p);
    if (camShake > 0) {
      pos[0] += Math.sin(offsetSec * 38) * camShake;
      pos[1] += Math.cos(offsetSec * 44) * camShake * 0.6;
    }
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(...pos);
    this.camera.lookAt(...tgt);

    // 1. Draw crisp 3D frame onto target canvas (full 720p HD 1:1) with context-loss guard
    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.globalAlpha = 1;
    if (this.isContextLost()) {
      this.drawWarmRoomFallback(targetCtx, roomId);
    } else {
      this.renderer.render(this.scene, this.camera);
      targetCtx.drawImage(this.renderer.domElement, 0, 0, OUT_W, OUT_H);
    }

    // 2. Scale into logical 1280x720 for 2D overlays, sparkles, vignettes & captions
    targetCtx.scale(OUT_W / LOGICAL_W, OUT_H / LOGICAL_H);

    if (shot.overlay?.type === 'serum-no') {
      targetCtx.fillStyle = 'rgba(28, 16, 26, 0.28)';
      targetCtx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    if (shot.moodSparkles) {
      drawAmbientSparkles(targetCtx, offsetSec, true);
    }

    drawVignette(targetCtx, shot.vignette ?? 'soft');
    if (shot.filmstrip) {
      drawFilmstripBorder(targetCtx);
    }

    // Sparkling water droplets on EVERY actual face-wash / rinse / emergency scrub beat!
    if (shot.id === 'c4-s3e' || shot.id === 'c3-s4r' || shot.id === 'c4-s9w' || shot.id === 'c5-s7') {
      targetCtx.save();
      for (let i = 0; i < 14; i++) {
        const phase = (offsetSec * 2.8 + i * 0.45) % 1;
        const dx = 640 + Math.sin(i * 2.1 + 0.5) * (60 + phase * 190);
        const dy = 390 - Math.sin(phase * Math.PI) * 145 + phase * 70;
        const dr = (1 - phase) * 9 + 3;
        targetCtx.fillStyle = `rgba(145, 222, 255, ${(1 - phase) * 0.85})`;
        targetCtx.beginPath();
        targetCtx.ellipse(dx, dy, dr * 0.72, dr * 1.15, (dx - 640) * 0.003, 0, Math.PI * 2);
        targetCtx.fill();
      }
      targetCtx.restore();
    }

    // Soft golden hero glow halo behind the sparkling Vaseline reveal!
    if (shot.id === 'c4-s8a' && shotElapsed >= 0.55) {
      const a = Math.min(1, (shotElapsed - 0.55) / 0.45) * 0.55;
      targetCtx.save();
      const g = targetCtx.createRadialGradient(960, 235, 16, 960, 235, 195);
      g.addColorStop(0, `rgba(255, 244, 175, ${a})`);
      g.addColorStop(1, 'rgba(255, 244, 175, 0)');
      targetCtx.fillStyle = g;
      targetCtx.fillRect(740, 20, 440, 440);
      targetCtx.restore();
    }

    // Delay highlighter thought bubble until Tori literally says "Did you sneak highlighter"
    const hideEarlyOverlay = shot.id === 'c2-s4a' && shotElapsed < 1.25;
    if (!hideEarlyOverlay) {
      drawOverlay(targetCtx, shot.overlay, shotElapsed, shotDuration, offsetSec, skipFadeOut);
    }
    drawPopups(targetCtx, shot.popups, shotElapsed);

    if (shot.timeTag) {
      drawTimeTag(targetCtx, shot.timeTag, shotElapsed);
    }

    targetCtx.restore();
  }

  public renderFrame(
    outCtx: CanvasRenderingContext2D,
    clipIndex: number,
    offsetSec: number,
    voiceAmp: number,
    showCaptions: boolean
  ) {
    const safeIdx = Math.max(0, Math.min(CLIPS.length - 1, clipIndex));
    const clip = CLIPS[safeIdx];
    let shotIdx = 0;
    for (let i = clip.shots.length - 1; i >= 0; i--) {
      if (offsetSec >= clip.shots[i].start) {
        shotIdx = i;
        break;
      }
    }
    const shot = clip.shots[shotIdx];
    const sub = findActiveSubtitle(clip, offsetSec);
    const shotElapsed = Math.max(0, offsetSec - shot.start);
    const shotDuration = Math.max(0.1, shot.end - shot.start);

    const tr = shot.transition ?? 'cut';
    const trDur = getTransitionDuration(tr);
    const hasPrev = tr !== 'cut' && trDur > 0 && shotElapsed < trDur && shotIdx > 0;

    outCtx.save();
    outCtx.setTransform(1, 0, 0, 1, 0, 0);
    outCtx.globalAlpha = 1;
    outCtx.clearRect(0, 0, OUT_W, OUT_H);

    if (hasPrev) {
      const prevShot = clip.shots[shotIdx - 1];
      const prevKey = `${safeIdx}:${prevShot.id}`;
      // Cache static end-frame of previous shot so transitions render 3D ONLY ONCE per frame!
      if (this.cachedPrevKey !== prevKey) {
        const prevDur = Math.max(0.1, prevShot.end - prevShot.start);
        const prevSub = findActiveSubtitle(clip, Math.max(0, prevShot.end - 0.05));
        this.renderShotToCanvas(this.prevCtx, safeIdx, prevShot, prevSub, prevDur, prevDur, prevShot.end, 0, true);
        this.cachedPrevKey = prevKey;
      }
      this.renderShotToCanvas(this.currCtx, safeIdx, shot, sub, shotElapsed, shotDuration, offsetSec, voiceAmp);

      const t = Math.min(1, shotElapsed / trDur);
      const e = easeOutCubic(t);

      if (tr === 'wave-wipe') {
        outCtx.drawImage(this.prevCanvas, 0, 0);
        outCtx.save();
        outCtx.scale(OUT_W / LOGICAL_W, OUT_H / LOGICAL_H);
        const baseY = LOGICAL_H + 40 - (LOGICAL_H + 100) * e;
        const amp = Math.sin(t * Math.PI) * 26 + 8;
        outCtx.beginPath();
        drawWavePath(outCtx, baseY, t * 7.5, amp);
        outCtx.clip();
        outCtx.setTransform(1, 0, 0, 1, 0, 0);
        outCtx.drawImage(this.currCanvas, 0, 0);
        outCtx.restore();

        outCtx.save();
        outCtx.scale(OUT_W / LOGICAL_W, OUT_H / LOGICAL_H);
        outCtx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const x = (LOGICAL_W / 32) * i;
          const wy =
            baseY +
            Math.sin((x / LOGICAL_W) * Math.PI * 3.2 + t * 7.5) * amp +
            Math.cos((x / LOGICAL_W) * Math.PI * 6.0 - t * 6.0) * (amp * 0.28);
          if (i === 0) outCtx.moveTo(x, wy);
          else outCtx.lineTo(x, wy);
        }
        outCtx.strokeStyle = 'rgba(255,255,255,0.92)';
        outCtx.lineWidth = 8;
        outCtx.stroke();
        outCtx.restore();
      } else if (tr === 'diag-wipe' || tr === 'wipe') {
        outCtx.drawImage(this.prevCanvas, 0, 0);
        outCtx.save();
        outCtx.scale(OUT_W / LOGICAL_W, OUT_H / LOGICAL_H);
        const slant = tr === 'diag-wipe' ? 210 : 0;
        const edgeX = -slant + (LOGICAL_W + slant * 2) * e;
        outCtx.beginPath();
        outCtx.moveTo(0, 0);
        outCtx.lineTo(edgeX + slant, 0);
        outCtx.lineTo(edgeX, LOGICAL_H);
        outCtx.lineTo(0, LOGICAL_H);
        outCtx.closePath();
        outCtx.clip();
        outCtx.setTransform(1, 0, 0, 1, 0, 0);
        outCtx.drawImage(this.currCanvas, 0, 0);
        outCtx.restore();
      } else if (tr === 'push-left') {
        outCtx.drawImage(this.prevCanvas, -OUT_W * e, 0);
        outCtx.drawImage(this.currCanvas, OUT_W * (1 - e), 0);
      } else if (tr === 'iris') {
        outCtx.drawImage(this.prevCanvas, 0, 0);
        outCtx.save();
        const maxR = Math.hypot(OUT_W, OUT_H) * 0.56;
        outCtx.beginPath();
        outCtx.arc(OUT_W / 2, OUT_H / 2, maxR * e, 0, Math.PI * 2);
        outCtx.clip();
        outCtx.drawImage(this.currCanvas, 0, 0);
        outCtx.restore();
      } else if (tr === 'flash') {
        outCtx.drawImage(t < 0.35 ? this.prevCanvas : this.currCanvas, 0, 0);
        const alpha = Math.sin(t * Math.PI) * 0.9;
        outCtx.fillStyle = `rgba(255, 250, 244, ${alpha})`;
        outCtx.fillRect(0, 0, OUT_W, OUT_H);
      } else if (tr === 'zoom') {
        outCtx.drawImage(this.prevCanvas, 0, 0);
        outCtx.save();
        const sc = 0.88 + e * 0.12;
        outCtx.globalAlpha = e;
        outCtx.translate(OUT_W / 2, OUT_H / 2);
        outCtx.scale(sc, sc);
        outCtx.drawImage(this.currCanvas, -OUT_W / 2, -OUT_H / 2);
        outCtx.restore();
      } else {
        outCtx.drawImage(this.prevCanvas, 0, 0);
        outCtx.save();
        outCtx.globalAlpha = e;
        outCtx.drawImage(this.currCanvas, 0, 0);
        outCtx.restore();
      }
    } else {
      this.renderShotToCanvas(outCtx, safeIdx, shot, sub, shotElapsed, shotDuration, offsetSec, voiceAmp);
      if (tr === 'fade' && shotIdx === 0 && shotElapsed < trDur) {
        outCtx.fillStyle = `rgba(255, 248, 242, ${(1 - shotElapsed / trDur) * 0.78})`;
        outCtx.fillRect(0, 0, OUT_W, OUT_H);
      }
    }

    // Crisp borderless white pill captions (logical 1280x720 scaled cleanly)
    if (showCaptions && sub) {
      outCtx.save();
      outCtx.globalAlpha = 1;
      outCtx.scale(OUT_W / LOGICAL_W, OUT_H / LOGICAL_H);
      drawCleanCaption(outCtx, sub, offsetSec);
      outCtx.restore();
    }

    outCtx.restore();
  }

  public dispose() {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound, false);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound, false);
    try {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
    } catch {
      // ignore disposal errors on already-lost contexts
    }
  }
}

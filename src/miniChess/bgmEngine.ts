export type MiniChessBgmScene =
  | 'lobby_sanctuary'
  | 'lobby_commander'
  | 'lobby_ready'
  | 'arena_prep'
  | 'arena_prep_tense'
  | 'arena_aether'
  | 'arena_battle'
  | 'arena_boss'
  | 'arena_result_win'
  | 'arena_result_loss'
  | 'arena_victory'
  | 'arena_defeat';

// MIDI note helper -> Hz for clean, in-tune progressions
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI constants (C4 = 60)
const N = {
  A1: 33, B1: 35,
  C2: 36, D2: 38, E2: 40, F2: 41, Fs2: 42, G2: 43, A2: 45, Bb2: 46, B2: 47,
  C3: 48, Cs3: 49, D3: 50, Eb3: 51, E3: 52, F3: 53, Fs3: 54, G3: 55, Gs3: 56, A3: 57, Bb3: 58, B3: 59,
  C4: 60, Cs4: 61, D4: 62, Eb4: 63, E4: 64, F4: 65, Fs4: 66, G4: 67, Gs4: 68, A4: 69, Bb4: 70, B4: 71,
  C5: 72, Cs5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, Fs5: 78, G5: 79, Gs5: 80, A5: 81, B5: 83,
} as const;

interface BgmScenePattern {
  /** BPM in 8th-note steps (stepMs = 60000 / bpm / 2) */
  bpm: number;
  steps: number;
  filterCutoff: number;
  masterGain: number;
  /** Chords triggered on specific steps (e.g. step 0, 8, 16, 24) */
  pads: Record<number, readonly number[]>;
  padDurationSec: number;
  padGain: number;
  /** Bass notes per step (0 = rest) */
  bass: readonly number[];
  bassGain: number;
  bassWave: OscillatorType;
  /** Plucked harp/marimba/ostinato arpeggio per step (0 = rest) */
  arp: readonly number[];
  arpGain: number;
  arpWave: OscillatorType;
  /** Lead melody per step (0 = rest) */
  lead: readonly number[];
  leadGain: number;
  leadWave: OscillatorType;
  /** Percussion grid per step: k=kick, s=snare/wood, h=hat, .=rest */
  drums: string;
  softDrums?: boolean;
}

const SCENE_PATTERNS: Record<MiniChessBgmScene, BgmScenePattern> = {
  // 1. Main Lobby: Warm emerald sanctuary (D major / Lydian, tranquil & welcoming)
  lobby_sanctuary: {
    bpm: 84,
    steps: 32,
    filterCutoff: 2500,
    masterGain: 0.68,
    pads: {
      0: [N.D4, N.Fs4, N.A4],
      8: [N.G3, N.B3, N.D4],
      16: [N.B3, N.D4, N.Fs4],
      24: [N.A3, N.Cs4, N.E4],
    },
    padDurationSec: 2.6,
    padGain: 0.042,
    bass: [
      N.D3, 0, 0, 0, N.A2, 0, 0, 0,
      N.G2, 0, 0, 0, N.D3, 0, 0, 0,
      N.B2, 0, 0, 0, N.Fs3, 0, 0, 0,
      N.A2, 0, 0, 0, N.E3, 0, 0, 0,
    ],
    bassGain: 0.055,
    bassWave: 'sine',
    arp: [
      N.D4, N.Fs4, N.A4, N.D5, N.A4, N.Fs4, N.E4, N.Fs4,
      N.G4, N.B4, N.D5, N.B4, N.G4, N.D4, N.B3, N.D4,
      N.Fs4, N.B4, N.D5, N.Fs5, N.D5, N.B4, N.A4, N.Fs4,
      N.E4, N.A4, N.Cs5, N.A4, N.E4, N.A4, N.B4, N.Cs5,
    ],
    arpGain: 0.032,
    arpWave: 'triangle',
    lead: [
      0, 0, N.A4, 0, 0, N.Fs4, 0, 0,
      N.G4, 0, 0, 0, N.D4, 0, 0, 0,
      0, 0, N.D5, 0, N.Cs5, 0, N.B4, 0,
      N.A4, 0, 0, 0, 0, 0, 0, 0,
    ],
    leadGain: 0.034,
    leadWave: 'sine',
    drums: '....h.......h.......h.......h...',
    softDrums: true,
  },

  // 2. Commander Select: Noble war-council anticipation (A Dorian)
  lobby_commander: {
    bpm: 98,
    steps: 32,
    filterCutoff: 2800,
    masterGain: 0.68,
    pads: {
      0: [N.A3, N.E4, N.A4],
      8: [N.G3, N.D4, N.G4],
      16: [N.F3, N.C4, N.F4],
      24: [N.E3, N.B3, N.E4],
    },
    padDurationSec: 2.1,
    padGain: 0.038,
    bass: [
      N.A2, 0, N.E3, 0, N.A2, 0, N.E3, 0,
      N.G2, 0, N.D3, 0, N.G2, 0, N.D3, 0,
      N.F2, 0, N.C3, 0, N.F2, 0, N.C3, 0,
      N.E2, 0, N.B2, 0, N.E2, 0, N.G2, 0,
    ],
    bassGain: 0.06,
    bassWave: 'triangle',
    arp: [
      N.A4, N.C5, N.E5, N.C5, N.A4, N.E4, N.A4, N.B4,
      N.G4, N.B4, N.D5, N.B4, N.G4, N.D4, N.G4, N.A4,
      N.F4, N.A4, N.C5, N.A4, N.F4, N.C4, N.F4, N.G4,
      N.E4, N.Gs4, N.B4, N.E5, N.B4, N.Gs4, N.E4, N.G4,
    ],
    arpGain: 0.034,
    arpWave: 'triangle',
    lead: [
      N.E5, 0, 0, N.D5, N.C5, 0, N.B4, 0,
      N.D5, 0, 0, N.C5, N.B4, 0, N.A4, 0,
      N.C5, 0, N.A4, 0, N.G4, 0, N.A4, 0,
      N.B4, 0, 0, 0, N.E4, 0, 0, 0,
    ],
    leadGain: 0.038,
    leadWave: 'triangle',
    drums: 'k...h...s...h...k...h...s...h.k.',
    softDrums: true,
  },

  // 3. Waiting Room / Entering Countdown: Expectant forward momentum (E minor)
  lobby_ready: {
    bpm: 114,
    steps: 16,
    filterCutoff: 3000,
    masterGain: 0.7,
    pads: {
      0: [N.E3, N.B3, N.G4],
      8: [N.C4, N.G4, N.B4],
    },
    padDurationSec: 1.8,
    padGain: 0.036,
    bass: [
      N.E2, 0, N.E3, 0, N.E2, 0, N.E3, 0,
      N.C3, 0, N.G2, 0, N.D3, 0, N.B2, 0,
    ],
    bassGain: 0.064,
    bassWave: 'triangle',
    arp: [
      N.E4, N.B4, N.G4, N.B4, N.Fs4, N.B4, N.G4, N.B4,
      N.C5, N.G4, N.E4, N.G4, N.D5, N.A4, N.Fs4, N.A4,
    ],
    arpGain: 0.036,
    arpWave: 'sine',
    lead: [
      N.B4, 0, 0, N.G4, N.A4, 0, N.B4, 0,
      N.E5, 0, 0, N.D5, N.B4, 0, N.A4, 0,
    ],
    leadGain: 0.04,
    leadWave: 'triangle',
    drums: 'k.h.s.h.k.h.s.hk',
    softDrums: true,
  },

  // 4. Arena PREP (Normal): Cozy-tactical planning groove (C major / A minor)
  arena_prep: {
    bpm: 100,
    steps: 32,
    filterCutoff: 2650,
    masterGain: 0.66,
    pads: {
      0: [N.C4, N.E4, N.G4],
      8: [N.A3, N.C4, N.E4],
      16: [N.F3, N.A3, N.C4],
      24: [N.G3, N.B3, N.D4],
    },
    padDurationSec: 2.1,
    padGain: 0.034,
    bass: [
      N.C3, 0, 0, N.G2, N.C3, 0, N.G2, 0,
      N.A2, 0, 0, N.E2, N.A2, 0, N.E2, 0,
      N.F2, 0, 0, N.C3, N.F2, 0, N.C3, 0,
      N.G2, 0, 0, N.D3, N.G2, 0, N.B2, 0,
    ],
    bassGain: 0.052,
    bassWave: 'sine',
    arp: [
      N.E4, 0, N.G4, N.C5, 0, N.G4, N.E4, 0,
      N.C4, 0, N.E4, N.A4, 0, N.E4, N.C4, 0,
      N.A4, 0, N.C5, N.F4, 0, N.A4, N.C5, 0,
      N.B4, 0, N.D5, N.G4, 0, N.D4, N.G4, N.B4,
    ],
    arpGain: 0.03,
    arpWave: 'triangle',
    lead: [
      0, 0, N.G4, 0, N.E4, 0, 0, 0,
      0, 0, N.A4, 0, N.E4, 0, 0, 0,
      0, 0, N.C5, 0, N.A4, 0, N.F4, 0,
      N.G4, 0, 0, 0, N.D4, 0, 0, 0,
    ],
    leadGain: 0.03,
    leadWave: 'sine',
    drums: '..h...s...h...s...h...s...h.s.h.',
    softDrums: true,
  },

  // 5. Arena PREP Tense (Before Boss / Low HP / Top-2 Clash): Suspenseful D minor
  arena_prep_tense: {
    bpm: 108,
    steps: 32,
    filterCutoff: 2400,
    masterGain: 0.7,
    pads: {
      0: [N.D3, N.A3, N.F4],
      8: [N.Bb3, N.D4, N.F4],
      16: [N.G3, N.Bb3, N.D4],
      24: [N.A3, N.Cs4, N.E4],
    },
    padDurationSec: 2.0,
    padGain: 0.04,
    bass: [
      N.D2, 0, N.D2, 0, N.A2, 0, N.D2, 0,
      N.Bb2, 0, N.Bb2, 0, N.F2, 0, N.Bb2, 0,
      N.G2, 0, N.G2, 0, N.D3, 0, N.G2, 0,
      N.A2, 0, N.A2, 0, N.E3, 0, N.A2, 0,
    ],
    bassGain: 0.068,
    bassWave: 'triangle',
    arp: [
      N.D4, N.F4, N.A4, N.F4, N.D4, N.A3, N.D4, N.F4,
      N.D4, N.F4, N.Bb4, N.F4, N.D4, N.Bb3, N.D4, N.F4,
      N.D4, N.G4, N.Bb4, N.G4, N.D4, N.Bb3, N.D4, N.G4,
      N.Cs4, N.E4, N.A4, N.E4, N.Cs4, N.A3, N.E4, N.A4,
    ],
    arpGain: 0.032,
    arpWave: 'triangle',
    lead: [
      N.A4, 0, 0, 0, N.F4, 0, N.G4, 0,
      N.F4, 0, 0, 0, N.D4, 0, 0, 0,
      N.Bb4, 0, 0, N.A4, N.G4, 0, N.F4, 0,
      N.E4, 0, 0, 0, N.Cs4, 0, 0, 0,
    ],
    leadGain: 0.034,
    leadWave: 'sine',
    drums: 'k...h...k.h.s...k...h...k.h.s.h.',
    softDrums: true,
  },

  // 6. GO_GO_CARD (Aether Card Selection): Ethereal shimmering F Lydian
  arena_aether: {
    bpm: 88,
    steps: 16,
    filterCutoff: 3200,
    masterGain: 0.68,
    pads: {
      0: [N.F3, N.C4, N.A4],
      8: [N.G3, N.D4, N.B4],
    },
    padDurationSec: 2.4,
    padGain: 0.044,
    bass: [
      N.F2, 0, 0, 0, N.C3, 0, 0, 0,
      N.G2, 0, 0, 0, N.D3, 0, 0, 0,
    ],
    bassGain: 0.052,
    bassWave: 'sine',
    arp: [
      N.F4, N.A4, N.C5, N.E5, N.C5, N.A4, N.G4, N.E5,
      N.G4, N.B4, N.D5, N.Fs5, N.D5, N.B4, N.A4, N.D5,
    ],
    arpGain: 0.036,
    arpWave: 'sine',
    lead: [
      N.C5, 0, 0, N.B4, N.A4, 0, 0, 0,
      N.D5, 0, 0, N.B4, N.G4, 0, 0, 0,
    ],
    leadGain: 0.032,
    leadWave: 'sine',
    drums: '....h.......h...',
    softDrums: true,
  },

  // 7. Arena BATTLE (Standard Clash): Energetic heroic auto-chess combat (A minor)
  arena_battle: {
    bpm: 132,
    steps: 32,
    filterCutoff: 3800,
    masterGain: 0.74,
    pads: {
      0: [N.A3, N.C4, N.E4],
      8: [N.F3, N.A3, N.C4],
      16: [N.C4, N.E4, N.G4],
      24: [N.G3, N.B3, N.D4],
    },
    padDurationSec: 1.4,
    padGain: 0.032,
    bass: [
      N.A2, 0, N.A2, N.A2, N.E3, 0, N.A2, 0,
      N.F2, 0, N.F2, N.F2, N.C3, 0, N.F2, 0,
      N.C3, 0, N.C3, N.C3, N.G2, 0, N.C3, 0,
      N.G2, 0, N.G2, N.G2, N.D3, 0, N.E3, 0,
    ],
    bassGain: 0.078,
    bassWave: 'triangle',
    arp: [
      N.A4, N.E4, N.C5, N.E4, N.A4, N.E4, N.B4, N.E4,
      N.F4, N.C4, N.A4, N.C4, N.F4, N.C4, N.G4, N.C4,
      N.C5, N.G4, N.E5, N.G4, N.C5, N.G4, N.D5, N.G4,
      N.G4, N.D4, N.B4, N.D4, N.G4, N.D4, N.E5, N.B4,
    ],
    arpGain: 0.028,
    arpWave: 'triangle',
    lead: [
      N.A4, 0, N.C5, 0, N.E5, 0, N.D5, N.C5,
      N.A4, 0, N.C5, 0, N.F5, 0, N.E5, 0,
      N.G5, 0, N.E5, 0, N.C5, 0, N.D5, N.E5,
      N.D5, 0, N.B4, 0, N.G4, 0, N.E4, 0,
    ],
    leadGain: 0.044,
    leadWave: 'sawtooth',
    drums: 'k.h.s.h.k.khs.h.k.h.s.h.k.khs.hs',
  },

  // 8. Arena BOSS / Finale Climax: Epic fast E minor battle theme
  arena_boss: {
    bpm: 144,
    steps: 32,
    filterCutoff: 4200,
    masterGain: 0.78,
    pads: {
      0: [N.E3, N.G3, N.B3],
      8: [N.C4, N.E4, N.G4],
      16: [N.D4, N.Fs4, N.A4],
      24: [N.B3, N.Eb4, N.Fs4],
    },
    padDurationSec: 1.25,
    padGain: 0.036,
    bass: [
      N.E2, N.E2, N.E3, N.E2, N.E2, N.E2, N.B2, N.D3,
      N.C3, N.C3, N.G2, N.C3, N.C3, N.C3, N.G2, N.B2,
      N.D3, N.D3, N.A2, N.D3, N.D3, N.D3, N.A2, N.C3,
      N.B2, N.B2, N.Fs2, N.B2, N.B2, N.Fs3, N.Eb3, N.B2,
    ],
    bassGain: 0.084,
    bassWave: 'sawtooth',
    arp: [
      N.E4, N.B4, N.G4, N.B4, N.E5, N.B4, N.G4, N.B4,
      N.C5, N.G4, N.E4, N.G4, N.E5, N.C5, N.G4, N.E4,
      N.D5, N.A4, N.Fs4, N.A4, N.Fs5, N.D5, N.A4, N.Fs4,
      N.Eb5, N.B4, N.Fs4, N.B4, N.Fs5, N.Eb5, N.B4, N.Fs4,
    ],
    arpGain: 0.03,
    arpWave: 'triangle',
    lead: [
      N.E5, 0, N.E5, N.Fs5, N.G5, 0, N.Fs5, N.E5,
      N.C5, 0, N.D5, N.E5, N.G5, 0, N.E5, 0,
      N.Fs5, 0, N.A5, 0, N.G5, 0, N.Fs5, N.D5,
      N.Eb5, 0, N.B4, 0, N.Fs5, 0, N.Eb5, 0,
    ],
    leadGain: 0.048,
    leadWave: 'sawtooth',
    drums: 'khs.khs.k.khs.hs khs.khs.k.khs.ss'.replace(' ', ''),
  },

  // 9. Round Result Win: Uplifting bright exhale (G major)
  arena_result_win: {
    bpm: 86,
    steps: 16,
    filterCutoff: 2800,
    masterGain: 0.64,
    pads: {
      0: [N.G3, N.B3, N.D4],
      8: [N.D4, N.Fs4, N.A4],
    },
    padDurationSec: 2.2,
    padGain: 0.04,
    bass: [N.G2, 0, 0, 0, N.D3, 0, 0, 0, N.D2, 0, 0, 0, N.A2, 0, 0, 0],
    bassGain: 0.045,
    bassWave: 'sine',
    arp: [
      N.G4, N.B4, N.D5, N.G5, N.D5, N.B4, N.G4, 0,
      N.Fs4, N.A4, N.D5, N.Fs5, N.D5, N.A4, N.Fs4, 0,
    ],
    arpGain: 0.032,
    arpWave: 'triangle',
    lead: [N.D5, 0, 0, N.B4, N.G4, 0, 0, 0, N.A4, 0, 0, N.Fs4, N.D4, 0, 0, 0],
    leadGain: 0.028,
    leadWave: 'sine',
    drums: '....h.......h...',
    softDrums: true,
  },

  // 10. Round Result Loss: Mellow tactical regroup (D minor)
  arena_result_loss: {
    bpm: 80,
    steps: 16,
    filterCutoff: 2100,
    masterGain: 0.6,
    pads: {
      0: [N.D3, N.F3, N.A3],
      8: [N.A3, N.C4, N.E4],
    },
    padDurationSec: 2.3,
    padGain: 0.04,
    bass: [N.D2, 0, 0, 0, 0, 0, 0, 0, N.A2, 0, 0, 0, 0, 0, 0, 0],
    bassGain: 0.045,
    bassWave: 'sine',
    arp: [N.D4, 0, N.F4, 0, N.A4, 0, N.F4, 0, N.C4, 0, N.E4, 0, N.A4, 0, N.E4, 0],
    arpGain: 0.024,
    arpWave: 'sine',
    lead: [N.F4, 0, 0, 0, N.E4, 0, 0, 0, N.E4, 0, 0, 0, N.C4, 0, 0, 0],
    leadGain: 0.024,
    leadWave: 'sine',
    drums: '................',
    softDrums: true,
  },

  // 11. Victory / Top 2 Finish: Triumphant warm sanctuary fanfare (C major)
  arena_victory: {
    bpm: 96,
    steps: 16,
    filterCutoff: 3400,
    masterGain: 0.7,
    pads: {
      0: [N.C4, N.E4, N.G4],
      8: [N.G3, N.B3, N.D4],
    },
    padDurationSec: 2.4,
    padGain: 0.044,
    bass: [N.C3, 0, 0, 0, N.G2, 0, 0, 0, N.G2, 0, N.D3, 0, N.G2, 0, 0, 0],
    bassGain: 0.055,
    bassWave: 'triangle',
    arp: [
      N.C5, N.E5, N.G5, N.E5, N.C5, N.G4, N.E4, N.G4,
      N.D5, N.G5, N.B5, N.G5, N.D5, N.B4, N.G4, N.B4,
    ],
    arpGain: 0.036,
    arpWave: 'triangle',
    lead: [N.C5, 0, N.E5, 0, N.G5, 0, 0, N.E5, N.D5, 0, 0, N.B4, N.G4, 0, 0, 0],
    leadGain: 0.042,
    leadWave: 'triangle',
    drums: 'k...h...s...h...',
    softDrums: true,
  },

  // 12. Defeat / Eliminated: Gentle heroic epitaph (A minor)
  arena_defeat: {
    bpm: 76,
    steps: 16,
    filterCutoff: 2000,
    masterGain: 0.6,
    pads: {
      0: [N.A3, N.C4, N.E4],
      8: [N.F3, N.A3, N.C4],
    },
    padDurationSec: 2.8,
    padGain: 0.042,
    bass: [N.A2, 0, 0, 0, 0, 0, 0, 0, N.F2, 0, 0, 0, 0, 0, 0, 0],
    bassGain: 0.042,
    bassWave: 'sine',
    arp: [N.E4, 0, N.A4, 0, N.C5, 0, N.A4, 0, N.C4, 0, N.F4, 0, N.A4, 0, N.F4, 0],
    arpGain: 0.025,
    arpWave: 'sine',
    lead: [N.A4, 0, 0, 0, N.G4, 0, 0, 0, N.F4, 0, 0, 0, N.E4, 0, 0, 0],
    leadGain: 0.026,
    leadWave: 'sine',
    drums: '................',
    softDrums: true,
  },
};

class MiniChessBgmSequencer {
  private getCtx: () => AudioContext | null;
  private busGain: GainNode | null = null;
  private busFilter: BiquadFilterNode | null = null;
  private busCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private intervalId: number | null = null;
  private step = 0;
  private desiredEnabled = false;
  private desiredScene: MiniChessBgmScene = 'lobby_sanctuary';
  private activeScene: MiniChessBgmScene | null = null;
  private userVolume = 0.85;
  private visibilityBound = false;

  constructor(getCtx: () => AudioContext | null) {
    this.getCtx = getCtx;
  }

  private getEffectiveGain(pattern: BgmScenePattern): number {
    return Math.max(0.0001, pattern.masterGain * this.userVolume * 1.65);
  }

  private ensureBus(ctx: AudioContext): { gain: GainNode; filter: BiquadFilterNode } | null {
    try {
      if (this.busCtx !== ctx || !this.busGain || !this.busFilter) {
        this.busFilter = ctx.createBiquadFilter();
        this.busFilter.type = 'lowpass';
        this.busFilter.frequency.setValueAtTime(2800, ctx.currentTime);
        this.busFilter.Q.setValueAtTime(0.6, ctx.currentTime);

        this.busGain = ctx.createGain();
        this.busGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-10, ctx.currentTime);
        compressor.knee.setValueAtTime(12, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.005, ctx.currentTime);
        compressor.release.setValueAtTime(0.12, ctx.currentTime);

        this.busFilter.connect(this.busGain);
        this.busGain.connect(compressor);
        compressor.connect(ctx.destination);
        this.busCtx = ctx;
        this.noiseBuffer = null;
      }
      return { gain: this.busGain, filter: this.busFilter };
    } catch {
      return null;
    }
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer && this.busCtx === ctx) return this.noiseBuffer;
    try {
      const length = Math.floor(ctx.sampleRate * 0.12);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  private bindVisibilityListener() {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseLoopOnly();
      } else if (this.desiredEnabled) {
        this.startOrResumeLoop();
      }
    });
  }

  private playVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    when: number,
    duration: number,
    wave: OscillatorType,
    peakGain: number,
    attack = 0.015
  ) {
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, when);

      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peakGain, when + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(attack + 0.02, duration));

      osc.connect(g);
      g.connect(dest);
      osc.start(when);
      osc.stop(when + duration + 0.03);
    } catch {
      // Ignore Web Audio transient failures
    }
  }

  private playDrum(
    ctx: AudioContext,
    dest: AudioNode,
    kind: 'k' | 's' | 'h',
    when: number,
    soft: boolean
  ) {
    const volScale = soft ? 0.45 : 1.0;
    try {
      if (kind === 'k') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(128, when);
        osc.frequency.exponentialRampToValueAtTime(42, when + 0.09);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(0.095 * volScale, when + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
        osc.connect(g);
        g.connect(dest);
        osc.start(when);
        osc.stop(when + 0.16);
        return;
      }

      const noise = this.ensureNoiseBuffer(ctx);
      if (!noise) return;

      const src = ctx.createBufferSource();
      src.buffer = noise;

      const bp = ctx.createBiquadFilter();
      bp.type = kind === 's' ? 'bandpass' : 'highpass';
      bp.frequency.setValueAtTime(kind === 's' ? 1600 : 5600, when);
      bp.Q.setValueAtTime(kind === 's' ? 1.1 : 0.7, when);

      const g = ctx.createGain();
      const dur = kind === 's' ? 0.09 : 0.038;
      const peak = (kind === 's' ? 0.05 : 0.028) * volScale;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(when);
      src.stop(when + dur + 0.01);
    } catch {
      // Ignore drum errors
    }
  }

  private scheduleStep(pattern: BgmScenePattern) {
    const ctx = this.getCtx();
    if (!ctx || ctx.state !== 'running') return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const bus = this.ensureBus(ctx);
    if (!bus) return;

    const stepIdx = this.step % pattern.steps;
    this.step += 1;

    const stepSec = 60 / pattern.bpm / 2;
    const when = ctx.currentTime + 0.025;

    // Pad chord on chord-change steps
    const chord = pattern.pads[stepIdx];
    if (chord) {
      const perVoice = pattern.padGain / Math.max(1, chord.length * 0.65);
      for (let i = 0; i < chord.length; i++) {
        this.playVoice(
          ctx,
          bus.filter,
          midiToHz(chord[i]),
          when,
          pattern.padDurationSec,
          'sine',
          perVoice,
          0.14
        );
      }
    }

    // Bass voice
    const bassMidi = pattern.bass[stepIdx % pattern.bass.length] ?? 0;
    if (bassMidi > 0) {
      this.playVoice(
        ctx,
        bus.filter,
        midiToHz(bassMidi),
        when,
        stepSec * 1.45,
        pattern.bassWave,
        pattern.bassGain,
        0.012
      );
    }

    // Arpeggio / Pluck voice
    const arpMidi = pattern.arp[stepIdx % pattern.arp.length] ?? 0;
    if (arpMidi > 0) {
      this.playVoice(
        ctx,
        bus.filter,
        midiToHz(arpMidi),
        when,
        stepSec * 1.2,
        pattern.arpWave,
        pattern.arpGain,
        0.01
      );
    }

    // Lead melody voice
    const leadMidi = pattern.lead[stepIdx % pattern.lead.length] ?? 0;
    if (leadMidi > 0) {
      this.playVoice(
        ctx,
        bus.filter,
        midiToHz(leadMidi),
        when,
        stepSec * 1.85,
        pattern.leadWave,
        pattern.leadGain,
        0.024
      );
    }

    // Percussion
    const drumChar = pattern.drums[stepIdx % pattern.drums.length] ?? '.';
    if (drumChar === 'k' || drumChar === 's' || drumChar === 'h') {
      this.playDrum(ctx, bus.filter, drumChar, when, Boolean(pattern.softDrums));
    }
  }

  private pauseLoopOnly() {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    const ctx = this.getCtx();
    if (ctx && this.busGain && this.busCtx === ctx) {
      try {
        const now = ctx.currentTime;
        this.busGain.gain.cancelScheduledValues(now);
        this.busGain.gain.setTargetAtTime(0.0001, now, 0.08);
      } catch {
        // Ignore ramp errors
      }
    }
  }

  private startOrResumeLoop() {
    if (typeof window === 'undefined') return;
    if (!this.desiredEnabled) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    this.bindVisibilityListener();

    const scene = this.desiredScene;
    const pattern = SCENE_PATTERNS[scene];

    // Skip restart if exact same scene is already actively ticking
    if (this.intervalId !== null && this.activeScene === scene) {
      return;
    }

    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.activeScene = scene;
    this.step = 0;

    const ctx = this.getCtx();
    const targetGain = this.getEffectiveGain(pattern);
    if (ctx && ctx.state === 'running') {
      const bus = this.ensureBus(ctx);
      if (bus) {
        const now = ctx.currentTime;
        bus.filter.frequency.cancelScheduledValues(now);
        bus.filter.frequency.setTargetAtTime(pattern.filterCutoff, now, 0.12);
        bus.gain.gain.cancelScheduledValues(now);
        bus.gain.gain.setValueAtTime(0.0001, now);
        bus.gain.gain.linearRampToValueAtTime(targetGain, now + 0.35);
      }
      this.scheduleStep(pattern);
    }

    const stepMs = Math.max(150, Math.round((60000 / pattern.bpm) / 2));
    this.intervalId = window.setInterval(() => {
      const curCtx = this.getCtx();
      if (!curCtx || curCtx.state !== 'running') return;
      const desiredGain = this.getEffectiveGain(pattern);
      const bus = this.ensureBus(curCtx);
      if (bus && Math.abs(bus.gain.gain.value - desiredGain) > 0.04) {
        const now = curCtx.currentTime;
        bus.filter.frequency.setTargetAtTime(pattern.filterCutoff, now, 0.12);
        bus.gain.gain.cancelScheduledValues(now);
        bus.gain.gain.linearRampToValueAtTime(desiredGain, now + 0.25);
      }
      this.scheduleStep(pattern);
    }, stepMs);
  }

  public setVolume(vol: number) {
    this.userVolume = Math.max(0, Math.min(1, vol));
    if (!this.desiredEnabled) return;
    const ctx = this.getCtx();
    const pattern = SCENE_PATTERNS[this.activeScene ?? this.desiredScene];
    if (ctx && ctx.state === 'running' && this.busGain && this.busCtx === ctx) {
      try {
        const now = ctx.currentTime;
        this.busGain.gain.cancelScheduledValues(now);
        this.busGain.gain.setTargetAtTime(this.getEffectiveGain(pattern), now, 0.05);
      } catch {
        // Ignore ramp errors
      }
    }
  }

  public getVolume(): number {
    return this.userVolume;
  }

  public setScene(enabled: boolean, scene: MiniChessBgmScene) {
    if (
      enabled === this.desiredEnabled &&
      scene === this.desiredScene &&
      (!enabled || this.intervalId !== null)
    ) {
      return;
    }

    this.desiredEnabled = enabled;
    this.desiredScene = scene;

    if (!enabled) {
      this.stop();
      return;
    }

    this.startOrResumeLoop();
  }

  public notifyUnlocked() {
    if (this.desiredEnabled && this.intervalId === null) {
      this.startOrResumeLoop();
    } else if (this.desiredEnabled) {
      const ctx = this.getCtx();
      const pattern = SCENE_PATTERNS[this.desiredScene];
      if (ctx && ctx.state === 'running') {
        const bus = this.ensureBus(ctx);
        if (bus) {
          const now = ctx.currentTime;
          bus.filter.frequency.setTargetAtTime(pattern.filterCutoff, now, 0.1);
          bus.gain.gain.cancelScheduledValues(now);
          bus.gain.gain.linearRampToValueAtTime(this.getEffectiveGain(pattern), now + 0.3);
        }
      }
    }
  }

  public stop() {
    this.desiredEnabled = false;
    this.activeScene = null;
    this.pauseLoopOnly();
  }
}

let sharedSequencer: MiniChessBgmSequencer | null = null;

export function getMiniChessBgmSequencer(
  getCtx: () => AudioContext | null
): MiniChessBgmSequencer {
  if (!sharedSequencer) {
    sharedSequencer = new MiniChessBgmSequencer(getCtx);
  }
  return sharedSequencer;
}

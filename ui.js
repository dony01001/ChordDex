// ChordDex — tool module for Schwung / Ableton Move
// Real-time chord & note recognizer. Lights pads by scale, detects
// played chords (triads, 7ths, 9ths, sus, add, slash), shows name on screen.

var NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

// Interval names by semitone count (simple + compound up to M13).
// Index = number of semitones from lower to upper note.
var INTERVAL_NAMES = [
  'P1',  // 0  — unison
  'm2',  // 1
  'M2',  // 2
  'm3',  // 3
  'M3',  // 4
  'P4',  // 5
  'TT',  // 6  — tritone (A4 / d5)
  'P5',  // 7
  'm6',  // 8
  'M6',  // 9
  'm7',  // 10
  'M7',  // 11
  'P8',  // 12 — octave
  'm9',  // 13
  'M9',  // 14
  'm10', // 15
  'M10', // 16
  'P11', // 17
  'A11', // 18 — augmented 11th / tritone + octave
  'P12', // 19
  'm13', // 20
  'M13', // 21
];

// All intervals mod 12. Patterns are pitch-class sets, not voicings.
// Order matters only for tie-breaking when multiple patterns match.
var CHORD_PATTERNS = [
  // 7-note diatonic 13th chords (full modal stacks)
  { i: [0,2,4,5,7,9,11], n: 'maj13'     },  // Ionian — Cmaj13
  { i: [0,2,3,5,7,9,10], n: 'm13'       },  // Dorian — Dm13
  { i: [0,1,3,5,7,8,10], n: 'm13b9'     },  // Phrygian
  { i: [0,2,4,6,7,9,11], n: 'maj13#11'  },  // Lydian
  { i: [0,2,4,5,7,9,10], n: '13'        },  // Mixolydian — G13 full
  { i: [0,2,3,5,7,8,10], n: 'm11b13'    },  // Aeolian
  { i: [0,1,3,5,6,8,10], n: 'm11b5b13'  },  // Locrian
  // 6-note extensions
  { i: [0,2,4,5,7,11], n: 'maj11'    },
  { i: [0,2,4,5,11],   n: 'maj11'    },  // no 5th
  { i: [0,2,3,5,7,10], n: 'm11'      },  // full m11 with 9th
  { i: [0,2,4,5,7,10], n: '11'       },  // full dom 11 with 3rd
  { i: [0,2,4,6,7,11], n: 'maj9#11'  },  // Lydian maj9
  { i: [0,2,4,6,11],   n: 'maj9#11'  },  // no 5th
  { i: [0,1,3,5,7,10], n: 'm11b9'    },  // Phrygian m11
  { i: [0,2,4,5,9,11], n: 'maj13'    },  // maj13 no 5th, with 9 and 11
  // 5-note (9ths/11ths/13ths)
  { i: [0,2,4,7,10], n: '9'     },
  { i: [0,2,4,10],   n: '9'     },  // no 5th
  { i: [0,2,4,7,11], n: 'maj9'  },
  { i: [0,2,4,11],   n: 'maj9'  },  // no 5th
  { i: [0,2,3,7,10], n: 'm9'    },
  { i: [0,2,3,10],   n: 'm9'    },  // no 5th
  { i: [0,1,4,7,10], n: '7b9'   },
  { i: [0,1,4,10],   n: '7b9'   },  // no 5th
  { i: [0,1,3,7,10], n: 'm7b9'  },
  { i: [0,1,3,10],   n: 'm7b9'  },  // no 5th
  { i: [0,1,3,6,10], n: 'm7b5b9' },
  { i: [0,3,4,7,10], n: '7#9'   },
  { i: [0,3,4,10],   n: '7#9'   },  // no 5th
  { i: [0,2,4,6,10], n: '9b5'   },
  { i: [0,2,4,8,10], n: '9#5'   },
  { i: [0,2,4,7,9],  n: '6/9'   },
  { i: [0,2,4,9],    n: '6/9'   },  // no 5th
  { i: [0,2,5,7,10], n: '11'    },
  { i: [0,2,5,10],   n: '11'    },  // no 5th
  { i: [0,3,5,7,10], n: 'm11'   },
  { i: [0,2,3,5,10], n: 'm11'   },  // no 5th
  { i: [0,4,7,9,10], n: '13'      },
  { i: [0,4,9,10],   n: '13'      },  // no 5th
  { i: [0,5,7,9,10], n: '13sus4'  },  // dominant 13 suspended
  { i: [0,3,7,9,10], n: 'm13'     },
  { i: [0,3,9,10],   n: 'm13'     },  // no 5th
  { i: [0,4,7,9,11], n: 'maj13'   },
  { i: [0,4,9,11],   n: 'maj13'   },  // no 5th
  // 4-note sixths and sevenths
  { i: [0,4,7,11],   n: 'maj7'    },
  { i: [0,4,6,7,11], n: 'maj7#11' },  // Lydian
  { i: [0,4,6,11],   n: 'maj7#11' },  // Lydian no 5th
  { i: [0,4,7,10],   n: '7'       },
  { i: [0,2,7,10],   n: '7sus2'   },  // modern jazz dominant
  { i: [0,3,7,10],   n: 'm7'      },
  { i: [0,3,7,11],   n: 'mM7'     },
  { i: [0,4,6,10],   n: '7b5'     },
  { i: [0,3,6,10],   n: 'm7b5'    },
  { i: [0,3,6,9],    n: 'dim7'    },
  { i: [0,4,8,10],   n: '7#5'     },
  { i: [0,5,7,10],   n: '7sus4'   },
  { i: [0,4,7,9],    n: '6'       },
  { i: [0,4,9],      n: '6'       },  // no 5th
  { i: [0,3,7,9],    n: 'm6'      },
  { i: [0,3,9],      n: 'm6'      },  // no 5th
  { i: [0,2,4,7],    n: 'add9'    },
  { i: [0,2,3,7],    n: 'madd9'   },
  // Triads
  { i: [0,4,7],      n: ''        },
  { i: [0,3,7],      n: 'm'       },
  { i: [0,3,6],      n: 'dim'     },
  { i: [0,4,8],      n: 'aug'     },
  { i: [0,4,6],      n: 'maj(b5)' },  // major triad with flattened 5th
  { i: [0,2,7],      n: 'sus2'    },
  { i: [0,5,7],      n: 'sus4'    },
  // Shell voicings (no 5th) — jazz common, pianist left hand
  { i: [0,4,11],     n: 'maj7'    },
  { i: [0,4,10],     n: '7'       },
  { i: [0,3,10],     n: 'm7'      },
  { i: [0,3,11],     n: 'mM7'     },
  // Dyads — only matched when octave-doubled (else fall through to interval name).
  { i: [0,7],        n: '5'         },  // power chord (P5)
  { i: [0,3],        n: 'm(no5)'    },  // minor 3rd dyad
  { i: [0,4],        n: '(no5)'     },  // major 3rd dyad
  { i: [0,10],       n: '7(no3,5)'  },  // dom7 shell, no 3rd no 5th
  { i: [0,11],       n: 'maj7(no3,5)' }, // maj7 shell
  { i: [0,5],        n: 'sus4(no5)' },
  { i: [0,2],        n: 'sus2(no5)' },
  { i: [0,6],        n: 'b5'        },  // tritone dyad
];

var activeNotes   = {};
var externalNotes = {};   // { midiNote: vel } — notes arriving via USB-A MIDI in
var externalPadLeds = {}; // { extMidiNote: [padNum,...] } — pads currently lit by ext note
var extChordPersist = null; // last chord detected from external MIDI (ghost when silent)
var extBuildingMax  = 0;   // peak ext note count in current burst (mirrors buildingMaxCount)
var extPeakPcs      = null; // pc set at peak ext count — for ghost keyboard dither
var lastVelocity  = 0;
var lastRawNote   = -1;
var dirty         = true;
var _needsInitPaint  = true;   // paint LEDs on first tick (init() padLed sends may be dropped)
var nativeSnapshot   = null;   // Move's native pad colors captured before we paint (for exit restore)

// ── MIDI-monitor DSP bridge ─────────────────────────────────────────────────
// A tiny companion dsp.so (dsp/monitor.c) rides in the shim's overtake-DSP
// slot and receives the notes Move actually PLAYS (MIDI_OUT cable 2: sequencer
// clip playback + pad-triggered synth notes) — a feed the JS callbacks never
// see (they only get MIDI_IN). The UI polls it via host_module_get_param.
//
// Load protocol mirrors Movy: `load` via the overtake_dsp: param channel is
// fire-and-forget on a single-slot SHM, so we probe `ping` and re-issue the
// load until it answers, then poll `notes` at a fixed cadence.
var DSP_PATH = '/data/UserData/schwung/modules/tools/chorddex/dsp.so';
var DSP_VERSION = '1';               // must match ENGINE_VERSION in dsp/monitor.c
var monitorNotes   = {};             // { midiPitch: vel } — what Move is sounding now
var monChordPersist = null;          // last monitor chord (ghost between seq steps)
// Echo guard: ChordDex's own injected notes bounce back on MIDI_OUT and land
// in monitorNotes until the next poll (~40-80ms). Suppress SEQ display/paint
// briefly after any local pad activity so releases don't flash green.
var lastLocalPadMs = 0;
var SEQ_ECHO_GUARD_MS = 500;
var monitorPlaying = false;          // Move transport running (from DSP realtime feed)
var monitorGen     = -1;             // last seen DSP change counter
var dspBoot        = 'probe';        // 'probe' | 'ok' | 'absent'
var dspProbeCountdown = 1;
var dspProbeFailures  = 0;
var dspLoadAttempts   = 0;
var dspPollCountdown  = 1;
var dspStatusFailures = 0;
var DSP_PROBE_TICKS = 30, DSP_PROBES_PER_LOAD = 10, DSP_MAX_LOADS = 3;
var DSP_POLL_TICKS = 8, DSP_MAX_STATUS_FAILURES = 16;

function dspSet(key, value) {
  if (typeof host_module_set_param_blocking === 'function') {
    host_module_set_param_blocking(key, value, 50);
  } else if (typeof host_module_set_param === 'function') {
    host_module_set_param(key, value);
  }
}

function dspAvailable() {
  return typeof host_module_get_param === 'function'
      && typeof host_module_set_param === 'function';
}

// Parse "g<gen> p<0|1>;60:100,64:90,..." into monitorNotes. Returns true when
// the note set changed (gen advanced).
function dspParseNotes(s) {
  var semi = s.indexOf(';');
  if (semi < 0) return false;
  var head = s.substring(0, semi);
  var hm = /^g(\d+) p([01])$/.exec(head);
  if (!hm) return false;
  monitorPlaying = hm[2] === '1';
  var gen = +hm[1];
  if (gen === monitorGen) return false;
  monitorGen = gen;
  monitorNotes = {};
  var list = s.substring(semi + 1);
  if (list.length > 0) {
    var parts = list.split(',');
    for (var i = 0; i < parts.length; i++) {
      var cv = parts[i].split(':');
      var p = +cv[0], v = +cv[1];
      if (p >= 0 && p <= 127 && v > 0) monitorNotes[p] = v;
    }
  }
  return true;
}

function dspTick() {
  if (!dspAvailable() || dspBoot === 'absent') return;
  if (dspBoot === 'probe') {
    if (--dspProbeCountdown > 0) return;
    dspProbeCountdown = DSP_PROBE_TICKS;
    var pong = host_module_get_param('ping');
    if (pong === 'pong ' + DSP_VERSION) {
      dspBoot = 'ok';
      dspStatusFailures = 0;
      dspPollCountdown = 1;
      return;
    }
    dspProbeFailures++;
    var stale = pong !== null && pong !== undefined;
    if (stale || dspProbeFailures >= DSP_PROBES_PER_LOAD) {
      dspProbeFailures = 0;
      if (dspLoadAttempts >= DSP_MAX_LOADS) {
        dspBoot = 'absent';   // no DSP — ChordDex works exactly as before
        return;
      }
      dspLoadAttempts++;
      dspSet('load', DSP_PATH);
    }
    return;
  }
  // Steady state: poll active notes.
  if (--dspPollCountdown > 0) return;
  dspPollCountdown = DSP_POLL_TICKS;
  var s = host_module_get_param('notes');
  if (s === null || s === undefined) {
    if (++dspStatusFailures >= DSP_MAX_STATUS_FAILURES) {
      // Engine vanished (another tool clobbered the slot) — reprobe.
      dspBoot = 'probe';
      dspProbeCountdown = 1;
      dspProbeFailures = 0;
      monitorNotes = {};
      monitorPlaying = false;
      monitorGen = -1;
    }
    return;
  }
  dspStatusFailures = 0;
  if (dspParseNotes(s)) dirty = true;
}

// Progressive LED paint state (avoid flooding internal MIDI queue at init).
var paintIndex    = 0;  // next pad to paint (0..31), 32 = done
var PAINT_PER_TICK = 4;

// LED palette
var LED_ROOT    = 120; // White — C (root)
var LED_SCALE   = 1;   // BrightRed — in-scale notes
var LED_OUT     = 0;   // Black — out-of-scale, off
var LED_PRESSED = 8;   // BrightYellow — pressed pad
var LED_GHOST   = 7;   // DimYellow — ghost pads (dimmer than pressed)
var LED_SEQ     = 126; // Green — notes Move is playing (SEQ monitor). Same green
                       // as the firmware's async auto-light, so its stray flashes
                       // blend into our steady color instead of fighting it.

// C major scale pitch classes: C D E F G A B
var SCALE_MAJOR = { 0:1, 2:1, 4:1, 5:1, 7:1, 9:1, 11:1 };

function padLed(note, vel) {
  if (note < 68 || note > 99) return;
  // Tool modules use 0x09 prefix (see shared/input_filter.mjs setLED).
  move_midi_internal_send([0x09, 0x90, note, vel]);
}

// ChordDex is a non-overtake tool, so firmware's auto LED-restore-on-exit
// (schwung v0.9.16) does NOT apply — that path only fires for overtake modules.
// We snapshot Move's native pad colors at open (before painting) and replay them
// on exit so the pads return to their pre-ChordDex state instead of going dark.
function captureNativeSnapshot() {
  if (typeof shadow_get_pad_led_snapshot !== 'function') return;
  nativeSnapshot = shadow_get_pad_led_snapshot();  // { "68": color, ... } notes 68-99
}

function restoreNativePads() {
  // shadow_get_move_ui_mode() (schwung v0.9.16): 0=unknown 1=session 2=note 3=set_overview.
  // Only note mode has a scale-based pad layout that matches ChordDex's, so the
  // snapshot restore (in-scale native color, out-of-scale off) reproduces the
  // native look. In session / set_overview Move fills the pads with a uniform
  // transition color when the tool opens (confirmed via debug: ~123 on all pads),
  // so the snapshot can't recover the real clip grid — blank instead and let Move
  // repaint when the user touches the grid or re-selects the view.
  var mode = (typeof shadow_get_move_ui_mode === 'function') ? shadow_get_move_ui_mode() : 2;
  var noteView = (mode === 2 || mode === 0);
  for (var n = 68; n <= 99; n++) {
    if (!noteView) { padLed(n, 0); continue; }
    if (!SCALE_MAJOR[pc(n)]) { padLed(n, 0); continue; }
    var c = nativeSnapshot ? nativeSnapshot[n] : null;
    padLed(n, (typeof c === 'number') ? c : 0);
  }
}

// Linear semitone shift: find pad whose absSemi == absSemi(origPad) - shiftDelta.
// No pc wrap — if target absSemi falls outside grid range (9..31), return -1
// so the ghost slides off-edge like a shift register. Same-row first, then
// nearest rows, to keep the ghost visually close to the original press.
function findShiftedPad(origPad, shiftDelta) {
  var origRow = Math.floor((origPad - 68) / 8);
  var targetAbs = absSemi(origPad) - shiftDelta;
  if (targetAbs < 9 || targetAbs > 31) return -1;
  for (var c = 0; c < 8; c++) {
    var n = 68 + origRow * 8 + c;
    if (absSemi(n) === targetAbs) return n;
  }
  for (var dr = 1; dr <= 3; dr++) {
    for (var sgn = 1; sgn >= -1; sgn -= 2) {
      var r = origRow + sgn * dr;
      if (r < 0 || r > 3) continue;
      for (var c2 = 0; c2 < 8; c2++) {
        var n2 = 68 + r * 8 + c2;
        if (absSemi(n2) === targetAbs) return n2;
      }
    }
  }
  return -1;
}

// All grid pads sharing the given physical absSemi (twins included).
function findPadsByAbsSemi(target) {
  var out = [];
  if (target < 9 || target > 31) return out;
  for (var n = 68; n <= 99; n++) {
    if (absSemi(n) === target) out.push(n);
  }
  return out;
}

// Map an external MIDI note to one or more pads (the inverse of padPitch).
// padPitch = absSemi + transposeOffset + MIDI_BASE_NOTE, so the matching
// pads have absSemi == extNote - MIDI_BASE_NOTE - transposeOffset.
function lightExternalPad(extNote, vel) {
  var pads = findPadsByAbsSemi(extNote - MIDI_BASE_NOTE - transposeOffset);
  externalPadLeds[extNote] = pads;
  for (var i = 0; i < pads.length; i++) {
    var p = pads[i];
    activeNotes[p] = vel || 100;
    chordSnapshot[p] = transposeOffset;
    peakPads[p] = 1;
    paintTwins(p, true);
    padLed(p, LED_PRESSED);
  }
}

function clearExternalPad(extNote) {
  var pads = externalPadLeds[extNote] || [];
  delete externalPadLeds[extNote];
  for (var i = 0; i < pads.length; i++) {
    var p = pads[i];
    delete activeNotes[p];
    paintTwins(p, false);
    if (semiHasActive(soundingSemi(p))) padLed(p, LED_PRESSED);
    else padLed(p, baseColor(p));
  }
}

// Re-resolve all ext-note→pad mappings (needed after transposeOffset changes).
function refreshExternalPads() {
  for (var en in externalPadLeds) {
    var oldPads = externalPadLeds[en];
    for (var i = 0; i < oldPads.length; i++) {
      var p = oldPads[i];
      delete activeNotes[p];
      if (!activeNotes[p]) padLed(p, baseColor(p));
    }
  }
  externalPadLeds = {};
  for (var en2 in externalNotes) lightExternalPad(+en2, externalNotes[en2]);
}

function baseColor(note) {
  // Multi-pad ghost: each peak pad tracked with its transposeOffset snapshot.
  // After release + encoder rotate, ghost slides to the pad now holding the
  // original sounding pitch. Twins (pads sharing absSemi) lit dim only while
  // user is actively pressing pads, to avoid clutter after release.
  if (!activeNotes[note] && chordPersist) {
    var anyActive = false;
    for (var ack in activeNotes) { anyActive = true; break; }
    var nAbs = absSemi(note);
    for (var snap in chordSnapshot) {
      var delta = transposeOffset - chordSnapshot[snap];
      var ghost = findShiftedPad(+snap, delta);
      if (ghost < 0) continue;
      if (ghost === note) return LED_GHOST;
      if (anyActive && absSemi(ghost) === nAbs) return LED_GHOST;
    }
  }
  var p = pc(note);
  if (p === 0) return LED_ROOT;
  if (SCALE_MAJOR[p]) return LED_SCALE;
  return LED_OUT;
}

function paintBase() {
  for (var n = 68; n <= 99; n++) padLed(n, baseColor(n));
}

// Immediate full repaint respecting activeNotes — used to crush firmware
// auto-light (green flashes) right after ext-MIDI bursts. Costlier than
// the progressive paintTick, but deterministic.
// Also paints SEQ pads: pads whose sounding pitch is in monitorNotes light
// green (exact-pitch match, all isomorphic twins). Monitor pitches that fall
// outside the grid's current range fall back to pitch-class matching so a
// low/high clip still shows its chord shape on the pads. Recomputed each call
// (runs every tick) so transpose/octave shifts stay in sync automatically.
function paintAllNow() {
  var seqExact = null, seqPcs = null;
  var seqOk = (Date.now() - lastLocalPadMs) > SEQ_ECHO_GUARD_MS;
  if (seqOk) for (var _q in monitorNotes) {
    seqExact = {}; seqPcs = {};
    for (var mp in monitorNotes) {
      var pitch = +mp, found = false;
      for (var sn = 68; sn <= 99; sn++) {
        if (padPitch(sn) === pitch) { seqExact[sn] = 1; found = true; }
      }
      if (!found) seqPcs[((pitch % 12) + 12) % 12] = 1;
    }
    break;
  }
  for (var n = 68; n <= 99; n++) {
    if (activeNotes[n]) padLed(n, LED_PRESSED);
    else if (semiHasActive(soundingSemi(n))) padLed(n, LED_PRESSED);
    else if (seqExact && seqExact[n]) padLed(n, LED_SEQ);
    else if (seqPcs && seqPcs[((soundingSemi(n) % 12) + 12) % 12]) padLed(n, LED_SEQ);
    else padLed(n, baseColor(n));
  }
}

// ── Mini chromatic keyboard ───────────────────────────────────────────────
// One octave (C..B) rendered at the bottom of the 128×64 screen.
// White keys: 7 × 18 px wide, 18 px tall. Black keys: 11 × 12 px, on top.
// Active pitch class → filled white. Ghost (persist) → dithered. Normal → outline.

var KB_X  = 1;   // left margin
var KB_Y  = 46;  // top of keyboard
var KB_WW = 18;  // white key width (7 × 18 = 126 + 1px margin = 127)
var KB_WH = 18;  // white key height
var KB_BW = 11;  // black key width
var KB_BH = 12;  // black key height

// Pitch classes of white keys in order C D E F G A B.
var WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];

// Black keys: pitch class + x position (centered at white-key boundary).
var BLACK_KEYS = [
  { pc: 1,  x: 14  },  // C# — C|D boundary at x=19, shifted left 5
  { pc: 3,  x: 32  },  // D# — D|E boundary at x=37
  { pc: 6,  x: 68  },  // F# — F|G boundary at x=73
  { pc: 8,  x: 86  },  // G# — G|A boundary at x=91
  { pc: 10, x: 104 },  // A# — A|B boundary at x=109
];

function drawKeyboard(activePcs, persistPcs) {
  // 1. White keys.
  for (var wi = 0; wi < 7; wi++) {
    var wpc = WHITE_PCS[wi];
    var kx  = KB_X + wi * KB_WW;
    if (activePcs[wpc]) {
      fill_rect(kx, KB_Y, KB_WW - 1, KB_WH, 1);
    } else if (persistPcs && persistPcs[wpc]) {
      // Ghost: outline + dither fill (every other pixel).
      draw_rect(kx, KB_Y, KB_WW - 1, KB_WH, 1);
      for (var dy = 1; dy < KB_WH - 1; dy++) {
        for (var dx = 1; dx < KB_WW - 2; dx++) {
          if ((dx + dy) % 2 === 0) fill_rect(kx + dx, KB_Y + dy, 1, 1, 1);
        }
      }
    } else {
      draw_rect(kx, KB_Y, KB_WW - 1, KB_WH, 1);
    }
  }

  // 2. Black keys (drawn on top; erase underlying white pixels first).
  for (var bi = 0; bi < 5; bi++) {
    var bk  = BLACK_KEYS[bi];
    var bx  = bk.x;
    // Clear the area so black key sits on dark background.
    fill_rect(bx, KB_Y, KB_BW, KB_BH, 0);
    if (activePcs[bk.pc]) {
      fill_rect(bx, KB_Y, KB_BW, KB_BH, 1);   // pressed = white/bright
    } else if (persistPcs && persistPcs[bk.pc]) {
      // Ghost: dithered bright.
      for (var dy2 = 0; dy2 < KB_BH; dy2++) {
        for (var dx2 = 0; dx2 < KB_BW; dx2++) {
          if ((dx2 + dy2) % 2 === 0) fill_rect(bx + dx2, KB_Y + dy2, 1, 1, 1);
        }
      }
    } else {
      draw_rect(bx, KB_Y, KB_BW, KB_BH, 1);   // normal = dark with outline
    }
  }
}

function schedulePaintBase() {
  paintIndex = 0;
}

function paintTick() {
  if (paintIndex >= 32) return;
  var end = Math.min(paintIndex + PAINT_PER_TICK, 32);
  for (var i = paintIndex; i < end; i++) {
    var note = 68 + i;
    // Preserve held pads and their twin pads (same absolute pitch) with pressed color.
    if (activeNotes[note]) padLed(note, LED_PRESSED);
    else if (semiHasActive(soundingSemi(note))) padLed(note, LED_PRESSED);
    else padLed(note, baseColor(note));
  }
  paintIndex = end;
}

function padsAllOff() {
  for (var n = 68; n <= 99; n++) padLed(n, 0);
}

// --- MIDI output: play notes through a Move track's instrument --------------
// Uses move_midi_inject_to_move() — the same path that song-mode and davebox
// use. 4-byte USB-MIDI packet: [cin, status, d1, d2] where cin = high nibble
// of status (0x09 note on, 0x08 note off). Configure a Move track with the
// matching MIDI in channel and an instrument to hear sound.
var MIDI_BASE_NOTE     = 36;  // bottom-left pad (absSemi 9) → MIDI 45 (A2)
var MIDI_CHANNEL       = 0;   // 0-15. User-facing ch = MIDI_CHANNEL + 1 (= 1).
var pitchRefcount  = {};

var SETTINGS_PATH = '/data/UserData/schwung/modules/tools/chorddex/settings.json';

function saveSettings() {
  if (typeof host_write_file !== 'function') return;
  host_write_file(SETTINGS_PATH, JSON.stringify({
    midiCh:        MIDI_CHANNEL,
    bassRow:       bassRowMode,
    transpose:     transposeOffset
  }));
}

function loadSettings() {
  if (typeof host_read_file !== 'function') return;
  try {
    var raw = host_read_file(SETTINGS_PATH);
    if (!raw) return;
    var obj = JSON.parse(raw);
    if (typeof obj.midiCh  === 'number')  MIDI_CHANNEL = Math.max(0, Math.min(15, obj.midiCh));
    if (typeof obj.bassRow === 'boolean') bassRowMode  = obj.bassRow;
    if (typeof obj.transpose     === 'number')  transposeOffset = Math.max(TRANSPOSE_MIN, Math.min(TRANSPOSE_MAX, obj.transpose));
  } catch (e) {}
}

// Fretboard transpose (semitones). Shifted by jog wheel (±1/click) and
// octave +/− buttons (±12). Affects pad colours, chord detection, and
// MIDI pitch together so the whole fretboard slides in unison.
var shiftHeld = false;        // true while Shift (CC 49) is held
var settingsOpen = false;     // true while settings overlay is shown
var settingsCursor = 0;       // which setting row is highlighted (0-3)
var settingsEditing = false;  // true while editing a setting's value

// Bass row (TODO: add toggle UI in settings)
var bassRowMode = false;        // bottom row sounds -12 semitones

var transposeOffset = 0;
var TRANSPOSE_MIN = -48;
var TRANSPOSE_MAX = 48;

// Per-row semitone offsets for pedal-steel style tuning.
// Knobs 1-4 (CC 71-74) bend rows 0-3 (bottom to top) independently.
var rowOffset = [0, 0, 0, 0];
var ROW_OFFSET_MIN = -12;
var ROW_OFFSET_MAX = 12;

// Sounding pitch of a pad in semitones (physical position + all offsets).
// Use this everywhere pitch matters; keep absSemi() for physical-only logic.
function soundingSemi(note) {
  var base = note - 68;
  var r = Math.floor(base / 8);
  var c = base - r * 8;
  var bassOff = (bassRowMode && r === 0) ? -12 : 0;
  return 9 + r * 5 + c + transposeOffset + rowOffset[r] + bassOff;
}

function padPitch(note) {
  return soundingSemi(note) + MIDI_BASE_NOTE;
}

// Live-retune any sustained notes in row rowIdx by delta semitones.
// Sends MIDI note-off/on pairs so held chords glide without re-pressing.
function applyRowOffsetDelta(rowIdx, delta) {
  if (delta === 0) return;
  var newOff = Math.max(ROW_OFFSET_MIN, Math.min(ROW_OFFSET_MAX, rowOffset[rowIdx] + delta));
  if (newOff === rowOffset[rowIdx]) return;
  var ch = rowChannel(68 + rowIdx * 8); // representative pad for this row's channel
  for (var k in activeNotes) {
    var n = +k;
    var base = n - 68;
    var r = Math.floor(base / 8);
    if (r !== rowIdx) continue;
    var phy = 9 + (base - r * 8) + r * 5; // absSemi without offsets or bass
    var bassOff = (bassRowMode && r === 0) ? -12 : 0;
    var oldP = phy + rowOffset[rowIdx] + transposeOffset + MIDI_BASE_NOTE + bassOff;
    var newP = phy + newOff            + transposeOffset + MIDI_BASE_NOTE + bassOff;
    var oKey = getPitchKey(ch, oldP);
    var nKey = getPitchKey(ch, newP);
    if (oldP >= 0 && oldP <= 127) {
      var oRef = pitchRefcount[oKey] || 0;
      if (oRef <= 1) { delete pitchRefcount[oKey]; midiOut([0x80 | ch, oldP, 0]); }
      else pitchRefcount[oKey] = oRef - 1;
    }
    if (newP >= 0 && newP <= 127) {
      var nRef = pitchRefcount[nKey] || 0;
      pitchRefcount[nKey] = nRef + 1;
      if (nRef === 0) midiOut([0x90 | ch, newP, activeNotes[k] || 100]);
    }
  }
  rowOffset[rowIdx] = newOff;
  schedulePaintBase();
  dirty = true;
}

function midiOut(msg) {
  // msg = [status, d1, d2]. Pack into 4-byte USB-MIDI packet.
  // Cable 2 = the USB-A virtual cable Move's tracks listen to for MIDI in,
  // matching how seq-test DSP injects notes (CABLE_USB=2). Cable 0 is the
  // pad-press route used by song-mode — wrong path for instrument notes.
  if (typeof move_midi_inject_to_move !== 'function') return;
  var cin = (msg[0] >> 4) & 0x0F;
  var pkt = [(2 << 4) | cin, msg[0], msg[1], msg[2]];
  try { move_midi_inject_to_move(pkt); } catch (e) {}
}

function rowChannel() { return MIDI_CHANNEL; }
function getPitchKey(ch, p) { return p; }
function decodePitchKey(key) { return { ch: MIDI_CHANNEL, p: key }; }

function sendPitchOn(note, vel) {
  var p = padPitch(note);
  if (p < 0 || p > 127) return;
  var ch = rowChannel(note);
  var key = getPitchKey(ch, p);
  var prev = pitchRefcount[key] || 0;
  pitchRefcount[key] = prev + 1;
  if (prev === 0) midiOut([0x90 | ch, p, vel || 100]);
}

function sendPitchOff(note) {
  var p = padPitch(note);
  if (p < 0 || p > 127) return;
  var ch = rowChannel(note);
  var key = getPitchKey(ch, p);
  var prev = pitchRefcount[key] || 0;
  if (prev <= 1) {
    delete pitchRefcount[key];
    midiOut([0x80 | ch, p, 0]);
  } else {
    pitchRefcount[key] = prev - 1;
  }
}

// Apply the Move's global velocity curve setting to an incoming pad velocity.
// Tool modules receive raw velocity from hardware — the host C transform only
// runs for overtake DSP modules — so we replicate it here.
function applyVelocityCurve(v) {
  var curve = (typeof host_get_setting === 'function') ? host_get_setting('velocity_curve') : 'linear';
  if (curve === 'full')        return 127;
  if (curve === 'exponential') return Math.min(127, Math.round((v * v) / 127));
  return v; // linear (default)
}

function flushAllPitches() {
  for (var key in pitchRefcount) {
    var cp = decodePitchKey(+key);
    midiOut([0x80 | cp.ch, cp.p, 0]);
  }
  pitchRefcount = {};
}


// Absolute pitch in semitones (no mod 12) for a pad MIDI number.
function absSemi(note) {
  var base = note - 68;
  var r = Math.floor(base / 8);
  var c = base - r * 8;
  return 9 + r * 5 + c;
}

function semiHasActive(ts) {
  for (var k in activeNotes) {
    if (soundingSemi(+k) === ts) return true;
  }
  return false;
}


// Light all pads that produce the exact same pitch (isomorphic duplicates).
function paintTwins(note, on) {
  var ts = soundingSemi(note);
  for (var n = 68; n <= 99; n++) {
    if (soundingSemi(n) !== ts) continue;
    if (on) {
      padLed(n, LED_PRESSED);
    } else {
      if (semiHasActive(ts)) padLed(n, LED_PRESSED);
      else padLed(n, baseColor(n));
    }
  }
}

function pc(note) {
  return (soundingSemi(note) % 12 + 12) % 12;
}

// Quality tier for pattern matching: triads/7ths beat 6/no5 shells so first-
// inversion triads (e.g. F+D+A) render as slash chord (Dm/F), not F6(no5).
function patQuality(pat) {
  if (pat.length === 3) {
    var k3 = pat.join(',');
    if (k3 === '0,3,7' || k3 === '0,4,7' || k3 === '0,3,6' || k3 === '0,4,8'
        || k3 === '0,2,7' || k3 === '0,5,7' || k3 === '0,4,6') return 3;
    return 1;  // 6-no5, shells, etc.
  }
  if (pat.length === 4) {
    // 7ths and 6ths: canonical 4-note chords.
    if (pat.indexOf(10) >= 0 || pat.indexOf(11) >= 0) return 2;  // any 7th
    if (pat.indexOf(9) >= 0) return 2;  // 6 / m6
    return 1;
  }
  return 1;
}

function setsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) === -1) return false;
  return true;
}

function getChord() {
  var nums = [];
  for (var k in activeNotes) nums.push(+k);
  nums.sort(function(a, b) { return a - b; });

  if (nums.length === 0) return null;

  var pcSet = {};
  for (var i = 0; i < nums.length; i++) pcSet[pc(nums[i])] = 1;
  var pcs = [];
  for (var p in pcSet) pcs.push(+p);
  pcs.sort(function(a, b) { return a - b; });

  // Unique pitch classes in played order (dedupe octave doublings).
  var seenPc = {};
  var noteNames = [];
  for (var nn = 0; nn < nums.length; nn++) {
    var pcv = pc(nums[nn]);
    if (!seenPc[pcv]) {
      seenPc[pcv] = 1;
      noteNames.push(NOTE_NAMES[pcv]);
    }
  }
  var bassPc = pc(nums[0]);

  if (pcs.length === 1) {
    var nm = NOTE_NAMES[pcs[0]];
    var semiSet = {};
    for (var si = 0; si < nums.length; si++) semiSet[soundingSemi(nums[si])] = 1;
    var distinctSemis = 0;
    for (var ss in semiSet) distinctSemis++;
    if (distinctSemis > 1) {
      return { name: nm + ' Octave', notes: [nm] };
    }
    return { name: nm, notes: [nm] };
  }

  // Two unique pitch classes → name the interval, UNLESS octave doubling is
  // present (e.g. C2+C3+G) — then prefer chord pattern (power chord C5, etc.).
  if (pcs.length === 2 && nums.length === pcs.length) {
    var loSemi = soundingSemi(nums[0]);
    var hiSemi = soundingSemi(nums[nums.length - 1]);
    var span = hiSemi - loSemi;
    var iName = span < INTERVAL_NAMES.length ? INTERVAL_NAMES[span] : ('+' + span);
    return { name: iName, notes: noteNames };
  }

  // Exact pc-set match; score by quality tier, then bass-match, then size.
  var best = null;
  for (var ri = 0; ri < pcs.length; ri++) {
    var root = pcs[ri];
    var ivs = pcs.map(function(x) { return (x - root + 12) % 12; });
    ivs.sort(function(a, b) { return a - b; });

    for (var pi = 0; pi < CHORD_PATTERNS.length; pi++) {
      var pat = CHORD_PATTERNS[pi].i;
      if (!setsEqual(pat, ivs)) continue;

      var score = patQuality(pat) * 100
                + (root === bassPc ? 10 : 0)
                + pat.length;
      if (!best || score > best.score) {
        best = { root: root, pat: pat, name: CHORD_PATTERNS[pi].n, score: score };
      }
    }
  }

  if (best) {
    var label = NOTE_NAMES[best.root] + best.name;
    if (best.root !== bassPc) label += '/' + NOTE_NAMES[bassPc];
    return { name: label, notes: noteNames };
  }

  // Fallback: biggest subset pattern with fewest extras; show as partial.
  var fit = null;
  for (var ri2 = 0; ri2 < pcs.length; ri2++) {
    var root2 = pcs[ri2];
    var ivs2 = pcs.map(function(x) { return (x - root2 + 12) % 12; });

    for (var pi2 = 0; pi2 < CHORD_PATTERNS.length; pi2++) {
      var pat2 = CHORD_PATTERNS[pi2].i;
      if (pat2.length > ivs2.length) continue;
      var ok = true;
      for (var xi = 0; xi < pat2.length; xi++) {
        if (ivs2.indexOf(pat2[xi]) === -1) { ok = false; break; }
      }
      if (!ok) continue;

      var extras = ivs2.length - pat2.length;
      var bassBonus = (root2 === bassPc ? 1 : 0);
      var score = pat2.length * 100 - extras * 10 + bassBonus;
      if (!fit || score > fit.score) {
        fit = { root: root2, name: CHORD_PATTERNS[pi2].n, score: score };
      }
    }
  }

  if (fit) {
    var lbl = NOTE_NAMES[fit.root] + fit.name + '?';
    if (fit.root !== bassPc) lbl += '/' + NOTE_NAMES[bassPc];
    return { name: lbl, notes: noteNames };
  }

  // 2 pcs with octave doubling but no chord pattern matched → fall back to interval.
  if (pcs.length === 2) {
    var loSemi2 = soundingSemi(nums[0]);
    var hiSemi2 = soundingSemi(nums[nums.length - 1]);
    var span2 = hiSemi2 - loSemi2;
    var iName2 = span2 < INTERVAL_NAMES.length ? INTERVAL_NAMES[span2] : ('+' + span2);
    return { name: iName2, notes: noteNames };
  }

  return { name: '?', notes: noteNames };
}

// Chord detection from raw MIDI note numbers (0-127) — used for USB-A external input.
// Mirrors getChord() but uses standard MIDI pitch: pc = note%12, bass = lowest note.
function getChordFromMidi(notesMap) {
  var nums = [];
  for (var k in notesMap) nums.push(+k);
  if (nums.length === 0) return null;
  nums.sort(function(a, b) { return a - b; });

  var pcSet = {};
  for (var i = 0; i < nums.length; i++) pcSet[nums[i] % 12] = 1;
  var pcs = [];
  for (var p in pcSet) pcs.push(+p);
  pcs.sort(function(a, b) { return a - b; });

  var seenPc = {};
  var noteNames = [];
  for (var nn = 0; nn < nums.length; nn++) {
    var pcv = nums[nn] % 12;
    if (!seenPc[pcv]) {
      seenPc[pcv] = 1;
      noteNames.push(NOTE_NAMES[pcv]);
    }
  }
  var bassPc = nums[0] % 12;

  if (pcs.length === 1) {
    var nm = NOTE_NAMES[pcs[0]];
    var distinct = {};
    for (var si = 0; si < nums.length; si++) distinct[nums[si]] = 1;
    var cnt = 0; for (var ss in distinct) cnt++;
    return { name: nm + (cnt > 1 ? ' Octave' : ''), notes: [nm] };
  }

  if (pcs.length === 2 && nums.length === pcs.length) {
    var span = nums[nums.length - 1] - nums[0];
    var iName = span < INTERVAL_NAMES.length ? INTERVAL_NAMES[span] : ('+' + span);
    return { name: iName, notes: noteNames };
  }

  var best = null;
  for (var ri = 0; ri < pcs.length; ri++) {
    var root = pcs[ri];
    var ivs = pcs.map(function(x) { return (x - root + 12) % 12; });
    ivs.sort(function(a, b) { return a - b; });
    for (var pi = 0; pi < CHORD_PATTERNS.length; pi++) {
      var pat = CHORD_PATTERNS[pi].i;
      if (!setsEqual(pat, ivs)) continue;
      var score = patQuality(pat) * 100
                + (root === bassPc ? 10 : 0)
                + pat.length;
      if (!best || score > best.score) {
        best = { root: root, pat: pat, name: CHORD_PATTERNS[pi].n, score: score };
      }
    }
  }
  if (best) {
    var label = NOTE_NAMES[best.root] + best.name;
    if (best.root !== bassPc) label += '/' + NOTE_NAMES[bassPc];
    return { name: label, notes: noteNames };
  }

  var fit = null;
  for (var ri2 = 0; ri2 < pcs.length; ri2++) {
    var root2 = pcs[ri2];
    var ivs2 = pcs.map(function(x) { return (x - root2 + 12) % 12; });
    for (var pi2 = 0; pi2 < CHORD_PATTERNS.length; pi2++) {
      var pat2 = CHORD_PATTERNS[pi2].i;
      if (pat2.length > ivs2.length) continue;
      var ok = true;
      for (var xi = 0; xi < pat2.length; xi++) {
        if (ivs2.indexOf(pat2[xi]) === -1) { ok = false; break; }
      }
      if (!ok) continue;
      var extras = ivs2.length - pat2.length;
      var bassBonus = (root2 === bassPc ? 1 : 0);
      var score = pat2.length * 100 - extras * 10 + bassBonus;
      if (!fit || score > fit.score) {
        fit = { root: root2, name: CHORD_PATTERNS[pi2].n, score: score };
      }
    }
  }
  if (fit) {
    var lbl = NOTE_NAMES[fit.root] + fit.name + '?';
    if (fit.root !== bassPc) lbl += '/' + NOTE_NAMES[bassPc];
    return { name: lbl, notes: noteNames };
  }

  if (pcs.length === 2) {
    var span3 = nums[nums.length - 1] - nums[0];
    var iName3 = span3 < INTERVAL_NAMES.length ? INTERVAL_NAMES[span3] : ('+' + span3);
    return { name: iName3, notes: noteNames };
  }

  return { name: '?', notes: noteNames };
}

// 5x7 bitmap font for scaled rendering. Each glyph is 7 rows, top to
// bottom; each row's low 5 bits are the pixels, MSB = leftmost pixel.
var FONT_5x7 = {
  'A':[0x0E,0x11,0x11,0x1F,0x11,0x11,0x11],
  'B':[0x1E,0x11,0x11,0x1E,0x11,0x11,0x1E],
  'C':[0x0E,0x11,0x10,0x10,0x10,0x11,0x0E],
  'D':[0x1E,0x11,0x11,0x11,0x11,0x11,0x1E],
  'E':[0x1F,0x10,0x10,0x1E,0x10,0x10,0x1F],
  'F':[0x1F,0x10,0x10,0x1E,0x10,0x10,0x10],
  'G':[0x0E,0x11,0x10,0x17,0x11,0x11,0x0E],
  'M':[0x11,0x1B,0x15,0x15,0x11,0x11,0x11],
  'O':[0x0E,0x11,0x11,0x11,0x11,0x11,0x0E],
  'P':[0x1E,0x11,0x11,0x1E,0x10,0x10,0x10],
  'T':[0x1F,0x04,0x04,0x04,0x04,0x04,0x04],
  'a':[0x00,0x00,0x0E,0x01,0x0F,0x11,0x0F],
  'c':[0x00,0x00,0x0E,0x10,0x10,0x10,0x0E],
  'e':[0x00,0x00,0x0E,0x11,0x1F,0x10,0x0E],
  't':[0x08,0x08,0x1E,0x08,0x08,0x09,0x06],
  'v':[0x00,0x00,0x11,0x11,0x11,0x0A,0x04],
  'n':[0x00,0x00,0x16,0x19,0x11,0x11,0x11],
  'o':[0x00,0x00,0x0E,0x11,0x11,0x11,0x0E],
  'r':[0x00,0x00,0x16,0x19,0x10,0x10,0x10],
  '(':[0x02,0x04,0x08,0x08,0x08,0x04,0x02],
  ')':[0x08,0x04,0x02,0x02,0x02,0x04,0x08],
  ',':[0x00,0x00,0x00,0x00,0x0C,0x04,0x08],
  'b':[0x10,0x10,0x10,0x1E,0x11,0x11,0x1E],
  'd':[0x01,0x01,0x01,0x0F,0x11,0x11,0x0F],
  'g':[0x00,0x0E,0x11,0x11,0x0F,0x01,0x0E],
  'i':[0x04,0x00,0x0C,0x04,0x04,0x04,0x0E],
  'j':[0x02,0x00,0x06,0x02,0x02,0x12,0x0C],
  'm':[0x00,0x00,0x1A,0x15,0x15,0x15,0x15],
  's':[0x00,0x00,0x0E,0x10,0x0E,0x01,0x1E],
  'u':[0x00,0x00,0x11,0x11,0x11,0x11,0x0F],
  '0':[0x0E,0x13,0x15,0x19,0x11,0x11,0x0E],
  '1':[0x04,0x0C,0x04,0x04,0x04,0x04,0x0E],
  '2':[0x0E,0x11,0x01,0x02,0x04,0x08,0x1F],
  '3':[0x0E,0x11,0x01,0x06,0x01,0x11,0x0E],
  '4':[0x02,0x06,0x0A,0x12,0x1F,0x02,0x02],
  '5':[0x1F,0x10,0x1E,0x01,0x01,0x11,0x0E],
  '6':[0x06,0x08,0x10,0x1E,0x11,0x11,0x0E],
  '7':[0x1F,0x01,0x02,0x04,0x08,0x08,0x08],
  '8':[0x0E,0x11,0x11,0x0E,0x11,0x11,0x0E],
  '9':[0x0E,0x11,0x11,0x0F,0x01,0x02,0x0C],
  '#':[0x0A,0x1F,0x0A,0x1F,0x0A,0x00,0x00],
  '/':[0x01,0x02,0x04,0x08,0x10,0x00,0x00],
  '?':[0x0E,0x11,0x01,0x06,0x04,0x00,0x04],
  '-':[0x00,0x00,0x00,0x1F,0x00,0x00,0x00],
  ' ':[0x00,0x00,0x00,0x00,0x00,0x00,0x00]
};

function bigPrint(x, y, text, color, scale, dither) {
  var s = scale || 2;
  for (var i = 0; i < text.length; i++) {
    var glyph = FONT_5x7[text.charAt(i)];
    if (glyph) {
      for (var row = 0; row < 7; row++) {
        var bits = glyph[row];
        for (var col = 0; col < 5; col++) {
          if (bits & (1 << (4 - col))) {
            if (!dither) {
              fill_rect(x + col * s, y + row * s, s, s, color);
            } else {
              // Checkerboard: fill half the sub-pixels in each scaled block.
              for (var dy = 0; dy < s; dy++) {
                for (var dx = 0; dx < s; dx++) {
                  if ((dx + dy) % 2 === 0) {
                    fill_rect(x + col * s + dx, y + row * s + dy, 1, 1, color);
                  }
                }
              }
            }
          }
        }
      }
    }
    x += 6 * s; // 5 pixel char + 1 pixel gap, scaled
  }
}

function bigPrintCentered(y, text, color, scale, dither) {
  var s = scale || 2;
  var w = text.length * 6 * s - s;
  var x = Math.max(0, Math.floor((128 - w) / 2));
  bigPrint(x, y, text, color, scale, dither);
}

// Chord persistence / fade after release.
// Ghost stays in dither forever until a new chord replaces it.
var chordPersist = null;         // { name, notes } | null
var chordSnapshot = {};          // { padNote: transposeOffsetAtPress } — for ghost shift tracking
var buildingMaxCount = 0;        // peak note count in current press session
var peakPads = {};               // { midiNote: 1 } — pads lit at peak of current chord
var lastActiveCount   = 0;
var releaseDebounceAt = 0;       // timestamp of most recent release event
var RELEASE_DEBOUNCE_MS = 150;   // below this = "simultaneous", above = staggered

// Screen reader support — announce changes for blind users.
var lastAnnouncedLabel = '';

function announce(text) {
  if (typeof host_send_screenreader === 'function') {
    host_send_screenreader(text);
  } else if (typeof host_announce_screenreader === 'function') {
    host_announce_screenreader(text);
  }
}

// Full spoken names for interval abbreviations (used in speakLabel + announcements).
var INTERVAL_SPOKEN = {
  'P1':'unison',       'm2':'minor second',  'M2':'major second',
  'm3':'minor third',  'M3':'major third',   'P4':'perfect fourth',
  'TT':'tritone', 'Tritone':'tritone',      'P5':'perfect fifth', 'm6':'minor sixth',
  'M6':'major sixth',  'm7':'minor seventh', 'M7':'major seventh',
  'P8':'octave',       'm9':'minor ninth',   'M9':'major ninth',
  'm10':'minor tenth', 'M10':'major tenth',  'P11':'perfect eleventh',
  'A11':'augmented eleventh', 'P12':'perfect twelfth',
  'm13':'minor thirteenth',   'M13':'major thirteenth'
};

// Convert a chord/interval label into a spoken form for TTS.
function speakLabel(label) {
  if (!label) return '';
  // Pure interval abbreviation — return full name directly (avoids M/m confusion).
  if (INTERVAL_SPOKEN[label]) return INTERVAL_SPOKEN[label];
  var out = '';
  for (var i = 0; i < label.length; i++) {
    var ch = label.charAt(i);
    if (ch === '#') out += ' sharp ';
    else if (ch === 'b' && i > 0 && /[A-G]/.test(label.charAt(i - 1))) out += ' flat ';
    else if (ch === '/') out += ' over ';
    else out += ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

// Build announcement string for an interval: include note names so
// "minor third" vs "major third" is unambiguous without looking at screen.
function speakInterval(name, noteNames) {
  var spoken = INTERVAL_SPOKEN[name] || name;
  if (noteNames && noteNames.length >= 2) {
    // e.g. "C, E, major third"
    return noteNames[0] + ', ' + noteNames[1] + ', ' + spoken;
  }
  return spoken;
}

// Octave-position indicator: a 2-pixel strip just above the keyboard.
//   y=44 — full-width baseline representing the 88-key piano (MIDI 21-108)
//   y=43 — short marker showing where the current pad range sits on that scale
// Uses global transposeOffset only (row bends are minor; this is an octave guide).
function drawOctaveIndicator() {
  var loMidi = 9  + transposeOffset + MIDI_BASE_NOTE;
  var hiMidi = 31 + transposeOffset + MIDI_BASE_NOTE;
  // Map MIDI 21-108 → x 0-127
  var loX = Math.max(0, Math.min(127, Math.round((loMidi - 21) * 127 / 87)));
  var hiX = Math.max(0, Math.min(127, Math.round((hiMidi - 21) * 127 / 87)));
  fill_rect(0,   44, 128,                    1, 1); // baseline — full 88-key span
  fill_rect(loX, 43, Math.max(2, hiX - loX), 1, 1); // marker — current sounding window
}

// Row-offset indicator: 4 small bars (one per row, bottom→top) in the gap
// between note names and keyboard. Dot at center; bar extends up for +offset,
// down for -offset. Only drawn when at least one row is bent.
function drawRowOffsets() {
  var anyOffset = false;
  for (var ri = 0; ri < 4; ri++) if (rowOffset[ri] !== 0) { anyOffset = true; break; }
  if (!anyOffset) return;
  var barW = 4; var gap = 3;
  var startX = Math.floor((128 - (4 * (barW + gap) - gap)) / 2);
  var midY = 39; var maxBar = 4;
  for (var r = 0; r < 4; r++) {
    var bx = startX + r * (barW + gap);
    fill_rect(bx, midY, barW, 1, 1);
    var off = rowOffset[r];
    if (off > 0) { fill_rect(bx, midY - Math.min(off, maxBar), barW, Math.min(off, maxBar), 1); }
    else if (off < 0) { fill_rect(bx, midY + 1, barW, Math.min(-off, maxBar), 1); }
  }
}


function drawSettings() {
  clear_screen();

  print(2, 2, 'SETTINGS', 1);
  fill_rect(0, 12, 128, 1, 1);

  // No active settings rows. Menu shell kept for future use.

  // Monitor-DSP diagnostics (temporary): boot state + event counters.
  print(4, 18, 'dsp: ' + dspBoot, 1);
  if (dspBoot === 'ok' && typeof host_module_get_param === 'function') {
    var dbg = host_module_get_param('dbg');
    if (dbg) print(4, 28, dbg, 1);
    var mc = 0;
    for (var _dk in monitorNotes) mc++;
    print(4, 38, 'mon notes: ' + mc + ' gen: ' + monitorGen, 1);
  }

  fill_rect(0, 55, 128, 1, 1);
  if (settingsEditing) {
    print(2, 57, 'jog:val  clk:ok', 1);
  } else {
    print(2, 57, 'jog:nav  clk:edit', 1);
  }
  print(128 - 9 * 6 - 2, 57, 'back:done', 1);
}

function draw() {
  if (settingsOpen) { drawSettings(); dirty = false; return; }
  clear_screen();

  // Slim header
  fill_rect(0, 0, 128, 9, 1);
  print(2, 1, 'CHORDDEX', 0);
  // Show signed semitone shift (e.g. '+3', '-5'). Empty at home.
  var transLabel = transposeOffset === 0 ? '' :
                   (transposeOffset > 0 ? '+' + transposeOffset : '' + transposeOffset);

  // External MIDI state
  var extCount = 0;
  for (var _ek in externalNotes) extCount++;
  var extActive = extCount > 0;

  var activeCount = 0;
  for (var _k in activeNotes) activeCount++;
  var now = Date.now();

  // Monitor state (notes Move is playing — sequencer/clip playback, via DSP)
  var monCount = 0;
  for (var _mk in monitorNotes) monCount++;
  var monActive = monCount > 0;
  // Monitor shows while Move plays and neither pads nor USB-A are active.
  // Ghost between sequencer steps only while transport keeps running.
  // Echo guard: stay off SEQ briefly after local pad activity so our own
  // note echoes (still in monitorNotes until the next poll) don't flash.
  var useMon = !extActive && activeCount === 0 &&
               (now - lastLocalPadMs) > SEQ_ECHO_GUARD_MS &&
               (monActive || (monitorPlaying && monChordPersist !== null));

  // useExt: show ext chord when USB-A notes are playing, or as ghost when no
  // pads are held and the monitor isn't live.
  var useExt = extActive || (extChordPersist !== null && activeCount === 0 && !useMon);

  // Header right label: EXT > SEQ (Move playback) > transpose shift.
  if (useExt) {
    print(128 - 3 * 6 - 2, 1, 'EXT', 0);
  } else if (useMon) {
    print(128 - 3 * 6 - 2, 1, 'SEQ', 0);
  } else if (transLabel) {
    print(128 - transLabel.length * 6 - 2, 1, transLabel, 0);
  }

  // Pad chord state machine (runs unconditionally to keep pad state consistent)
  var chord = getChord();

  // Track drops to gate "staggered-release" acceptance by a debounce window.
  if (activeCount < lastActiveCount) releaseDebounceAt = now;
  lastActiveCount = activeCount;

  if (activeCount === 0) {
    buildingMaxCount = 0;
  } else if (activeCount >= buildingMaxCount) {
    // Growing or at peak — normal update.
    var wasGrowing = activeCount > buildingMaxCount;
    buildingMaxCount = activeCount;
    if (chord) {
      chordPersist = { name: chord.name, notes: chord.notes };
      if (wasGrowing) {
        // Rebuild peakPads from current active set every time count grows so
        // the ghost always reflects the most-recent chord, never accumulates
        // stale pads from earlier in a session.
        peakPads = {};
        chordSnapshot = {};
        for (var apk in activeNotes) {
          peakPads[apk] = 1;
          chordSnapshot[apk] = transposeOffset;
        }
        schedulePaintBase();
      }
    }
  } else if (now - releaseDebounceAt >= RELEASE_DEBOUNCE_MS) {
    // Stable lower count for a while — staggered release. Accept new voicing.
    buildingMaxCount = activeCount;
    if (chord) {
      chordPersist = { name: chord.name, notes: chord.notes };
    }
  }

  var atPeak = activeCount > 0 && activeCount >= buildingMaxCount;
  var show, dither;
  var activePcs = {};
  var persistPcs = null;

  if (useMon) {
    // Move-playback monitor: chord from the notes Move is sounding (DSP feed).
    // Display only — pads keep whatever ChordDex painted; no MIDI echo out.
    if (monActive) {
      var monChord = getChordFromMidi(monitorNotes);
      if (monChord) monChordPersist = monChord;
      show = monChord || monChordPersist;
      dither = false;
      for (var _mn in monitorNotes) activePcs[(+_mn) % 12] = 1;
    } else {
      // Gap between sequencer steps — hold last chord dithered while playing.
      show = monChordPersist;
      dither = true;
    }
  } else if (useExt) {
    // External MIDI mode: display chord from USB-A notes, ignore pad chord
    if (extActive) {
      // Only update extChordPersist while note count is at peak or growing —
      // same logic as buildingMaxCount for pads. Prevents staggered-release
      // from overwriting the peak chord with a partial (e.g. last note alone).
      if (extCount >= extBuildingMax) {
        extBuildingMax = extCount;
        var extChord = getChordFromMidi(externalNotes);
        if (extChord) extChordPersist = extChord;
        show = extChord || extChordPersist;
        extPeakPcs = {};
        for (var _ep in externalNotes) extPeakPcs[(+_ep) % 12] = 1;
      } else {
        show = extChordPersist;
      }
      dither = false;
      for (var _en in externalNotes) activePcs[(+_en) % 12] = 1;
    } else {
      // Ext ghost: all ext notes released, show last ext chord dithered
      show = extChordPersist;
      dither = true;
      if (extPeakPcs) persistPcs = extPeakPcs;
    }
  } else {
    // Pad mode
    show = atPeak ? chord : (chordPersist || chord);
    dither = (activeCount === 0) && !!chordPersist;
    for (var _kn in activeNotes) activePcs[pc(+_kn)] = 1;
    if (!atPeak && chordPersist) {
      persistPcs = {};
      // pc at original press time (snapshot offset), not current transposeOffset,
      // so the dithered keyboard stays frozen while the encoder slides.
      for (var _pk in peakPads) {
        var _snap = (chordSnapshot[_pk] != null) ? chordSnapshot[_pk] : transposeOffset;
        var _spc  = ((absSemi(+_pk) + _snap) % 12 + 12) % 12;
        persistPcs[_spc] = 1;
      }
    }
  }

  if (!show) {
    bigPrintCentered(12, '---', 1, 2);
  } else {
    if (show.name.length * 12 <= 128) {
      bigPrintCentered(10, show.name, 1, 2, dither);
    } else {
      var cw = show.name.length * 6;
      print(Math.max(2, Math.floor((128 - cw) / 2)), 14, show.name, 1);
    }
    var noteStr = show.notes.join(' ');
    if (noteStr.length * 6 > 124) {
      var maxChars = Math.floor(124 / 6) - 3;
      noteStr = noteStr.substring(0, maxChars) + '...';
    }
    var nw = noteStr.length * 6;
    print(Math.max(2, Math.floor((128 - nw) / 2)), 27, noteStr, 1);
  }

  // Row-offset bars hidden (interpretation feature). Octave strip stays.
  // drawRowOffsets();
  drawOctaveIndicator();

  // Chromatic keyboard at bottom.
  drawKeyboard(activePcs, persistPcs);

  // Screen reader: announce chord changes in both pad and ext mode.
  if (!useExt && atPeak && chord) {
    var label = chord.name;
    if (label !== lastAnnouncedLabel) {
      lastAnnouncedLabel = label;
      var spoken = INTERVAL_SPOKEN[label]
        ? speakInterval(label, chord.notes)
        : speakLabel(label);
      announce(spoken);
    }
  } else if (useExt && extActive && show) {
    if (show.name !== lastAnnouncedLabel) {
      lastAnnouncedLabel = show.name;
      announce(speakLabel(show.name));
    }
  } else if (useMon && monActive && show) {
    if (show.name !== lastAnnouncedLabel) {
      lastAnnouncedLabel = show.name;
      announce(speakLabel(show.name));
    }
  } else if (!useExt && !useMon && activeCount === 0) {
    lastAnnouncedLabel = '';
  }

  dirty = false;
}

globalThis.init = function() {
  // _needsInitPaint defers LED painting to first tick() so padLed messages
  // aren't dropped before the host has shown the tool UI.
  _needsInitPaint  = true;
  nativeSnapshot   = null;
  activeNotes      = {};
  externalNotes    = {};
  extChordPersist  = null;
  extBuildingMax   = 0;
  extPeakPcs       = null;
  externalPadLeds  = {};
  monitorNotes     = {};
  monChordPersist  = null;
  monitorPlaying   = false;
  monitorGen       = -1;
  dspBoot          = 'probe';
  dspProbeCountdown = 1;
  dspProbeFailures = 0;
  dspLoadAttempts  = 0;
  dspPollCountdown = 1;
  dspStatusFailures = 0;
  lastVelocity     = 0;
  lastRawNote      = -1;
  lastAnnouncedLabel = '';
  chordPersist     = null;
  chordSnapshot    = {};
  buildingMaxCount = 0;
  lastActiveCount  = 0;
  releaseDebounceAt = 0;
  peakPads         = {};
  transposeOffset  = 0;
  rowOffset        = [0, 0, 0, 0];
  shiftHeld        = false;
  settingsOpen     = false;
  settingsEditing  = false;
  settingsCursor   = 0;
  // Restore persisted preferences.
  loadSettings();
  dirty            = true;
  announce('ChordDex. Play pads to detect chords.');
  draw();
};

globalThis.tick = function() {
  if (_needsInitPaint) {
    _needsInitPaint = false;
    captureNativeSnapshot();  // grab Move's native pad colors BEFORE we overwrite them
    paintBase();        // first tick after open: paint all LEDs at once
    paintIndex = 32;    // mark done; paintTick() below is a no-op
    dirty = true;
  }
  paintTick();
  // Reinforce all pad LEDs every tick — beats firmware auto-light (green)
  // which fires asynchronously after note events and overwrites our colors.
  // paintAllNow covers active notes, their twins, ghost pads, and base scale.
  // This replaces the old separate active-note + ghost-pad loops; those were
  // incomplete when peakPads was rebuilt and dropped stale pads mid-session.
  paintAllNow();
  // MIDI-monitor DSP: boot probe / notes poll (Move playback → SEQ display).
  dspTick();
  // Live-refresh the settings screen so the DSP diagnostics update.
  if (settingsOpen) dirty = true;
  // Force redraw once the release-debounce window expires so a staggered
  // release transitions without needing another MIDI event.
  if (lastActiveCount > 0 && lastActiveCount < buildingMaxCount &&
      Date.now() - releaseDebounceAt >= RELEASE_DEBOUNCE_MS) {
    dirty = true;
  }
  if (dirty) draw();
};

globalThis.onMidiMessageInternal = function(msg) {
  if (!msg || msg.length < 2) return;

  var st   = msg[0] & 0xF0;
  var note = msg[1];
  var vel  = msg.length > 2 ? msg[2] : 0;

  // Back button (CC 51) — in settings: close settings; otherwise exit module.
  if (st === 0xB0 && note === 51 && vel === 127) {
    if (settingsOpen) {
      settingsOpen = false;
      settingsEditing = false;
      saveSettings();
      dirty = true;
      return;
    }
    saveSettings();
    flushAllPitches();
    // Release the shim's single overtake-DSP slot so other tools find it free.
    if (dspBoot === 'ok') dspSet('unload', '1');
    restoreNativePads();  // repaint Move's native pad colors (firmware won't, non-overtake tool)
    if (typeof host_return_to_menu === 'function') host_return_to_menu();
    else if (typeof host_exit_module === 'function') host_exit_module();
    return;
  }

  // Shift key (CC 49) — track hold state; firmware also receives it via button_passthrough
  // so all native shift+button combos (shift+play, shift+capture, shift+rec, etc.) work.
  if (st === 0xB0 && note === 49) {
    shiftHeld = vel > 0;
    return;
  }


  // Jog wheel (CC 14) — in settings: change MIDI channel; otherwise shift fretboard.
  // Ignored while jog button is held (prevents accidental transpose during bend).
  // Ignored while shift is held so native Move shift+jog combos reach firmware unblocked.
  // Relative encoding: 1-63 = clockwise (+), 65-127 = counter-clockwise (−).
  if (st === 0xB0 && note === 14) {
    if (settingsOpen) {
      var rawS = vel;
      var sd = (rawS >= 1 && rawS <= 63) ? 1 : (rawS >= 65 && rawS <= 127) ? -1 : 0;
      if (sd !== 0) {
        if (settingsEditing) {
          // Editing mode: change the value of the current setting
          // No editable settings currently.
          // TODO: hidden cursors — interpretation features.
          //   cursor 1: Jog press (Bend/Jump)
          //   cursor 2: Jog depth (Down/Off/Up)
          //   cursor 3: Bass row (toggle -12 on row 0)
        } else {
          // Browse mode: scroll cursor (1 row visible; others hidden as interpretation features)
          settingsCursor = 0;
        }
        dirty = true;
      }
      return;
    }
    if (shiftHeld) return;
    var raw = vel;
    var jdelta = (raw >= 1 && raw <= 63) ? raw : (raw >= 65 && raw <= 127) ? -(128 - raw) : 0;
    if (jdelta !== 0) {
      flushAllPitches();
      activeNotes = {};
      buildingMaxCount = 0;
      // Keep peakPads / chordSnapshot / chordPersist so ghost slides with the transpose.
      transposeOffset = Math.max(TRANSPOSE_MIN, Math.min(TRANSPOSE_MAX, transposeOffset + jdelta));
      refreshExternalPads();
      schedulePaintBase();
      dirty = true;
    }
    return;
  }

  // TODO: Knobs 1-4 (CC 71-74) — per-row semitone offset (pedal-steel).
  // Interpretation feature, not didactic. Code retained (applyRowOffsetDelta, drawRowOffsets,
  // rowOffset[], soundingSemi reads rowOffset) so re-enabling is a single uncomment.
  // if (st === 0xB0 && note >= 71 && note <= 74) {
  //   var rowIdx = note - 71;
  //   var raw2 = vel;
  //   var kd = (raw2 >= 1 && raw2 <= 63) ? raw2 : (raw2 >= 65 && raw2 <= 127) ? -(128 - raw2) : 0;
  //   applyRowOffsetDelta(rowIdx, kd);
  //   return;
  // }

  // Octave +/- keys (CC 55 = up, CC 54 = down) — shift fretboard by 12 semitones.
  if (st === 0xB0 && (note === 55 || note === 54) && vel > 0) {
    flushAllPitches();
    activeNotes = {};
    buildingMaxCount = 0;
    // Keep ghost state so the last chord slides ±12 with the octave shift.
    var delta = (note === 55) ? 12 : -12;
    transposeOffset = Math.max(TRANSPOSE_MIN, Math.min(TRANSPOSE_MAX, transposeOffset + delta));
    refreshExternalPads();
    schedulePaintBase();
    dirty = true;
    return;
  }

  // Jog wheel click (CC 3):
  //   Shift + press  → open / close settings page.
  //   Press in settings (no shift) → toggle editing.
  //   Plain press (no shift, no settings) → reset transposeOffset to 0.
  // Must be checked before the note < 10 guard since CC 3 < 10.
  if (st === 0xB0 && note === 3) {
    if (shiftHeld && vel > 0) {
      settingsOpen = !settingsOpen;
      if (!settingsOpen) { saveSettings(); settingsEditing = false; }
      dirty = true;
      return;
    }
    if (settingsOpen) {
      if (vel > 0) {
        settingsEditing = !settingsEditing;
        dirty = true;
      }
      return;
    }
    if (vel > 0 && transposeOffset !== 0) {
      flushAllPitches();
      activeNotes = {};
      buildingMaxCount = 0;
      // Keep ghost state so reset slides the last chord back to home position.
      transposeOffset = 0;
      refreshExternalPads();
      schedulePaintBase();
      dirty = true;
    }
    return;
  }

  // Ignore knob capacitive touch (notes 0-9)
  if (note < 10) return;

  // Only handle pad notes (68-99)
  var isPad = (note >= 68 && note <= 99);

  // Settings overlay: swallow pad MIDI so accidental pad taps during nav
  // don't queue stuck notes / accumulate peakPads while draw() is paused.
  if (settingsOpen && isPad) return;

  if (st === 0x90 && vel > 0) {
    if (isPad) {
      var wasSilent = true;
      for (var _ack in activeNotes) { wasSilent = false; break; }
      if (wasSilent) {
        // New physical chord — discard ext ghost so it doesn't take over after release.
        extChordPersist = null;
        externalNotes = {};
        for (var _exn in externalPadLeds) {
          var _exp = externalPadLeds[_exn];
          for (var _ei = 0; _ei < _exp.length; _ei++) delete activeNotes[_exp[_ei]];
        }
        externalPadLeds = {};
      }
      var tvel = applyVelocityCurve(vel);
      lastLocalPadMs = Date.now();
      activeNotes[note] = tvel;
      peakPads[note] = 1;       // immediate ghost tracking (don't wait for draw)
      chordSnapshot[note] = transposeOffset;  // snapshot for ghost-shift tracking
      lastVelocity = tvel;
      lastRawNote  = note;
      sendPitchOn(note, tvel);
      paintTwins(note, true);
      paintAllNow();  // crush firmware green auto-light (fires after note-on)
      dirty = true;
    }

  } else if (st === 0x80 || (st === 0x90 && vel === 0)) {
    if (isPad) {
      lastLocalPadMs = Date.now();
      delete activeNotes[note];
      sendPitchOff(note);
      paintTwins(note, false);
      paintAllNow();  // crush firmware green auto-light (fires after note-off too)
      dirty = true;
    }

  } else if (st === 0xB0 && note === 123) {
    // All notes off
    activeNotes = {};
    flushAllPitches();
    schedulePaintBase();
    dirty = true;
  }
};

// USB-A MIDI input — receives chords from external devices (e.g. Scaler 3 on PC).
// msg = [status, d1, d2] (raw 3-byte MIDI, no USB packet wrapper).
// No MIDI output or LED changes from external notes (avoid feedback loops).
globalThis.onMidiMessageExternal = function(msg) {
  if (!msg || msg.length < 2) return;

  var st   = msg[0] & 0xF0;
  var note = msg[1];
  var vel  = msg.length > 2 ? msg[2] : 0;

  if (st === 0x90 && vel > 0) {
    var wasExtSilent = true;
    for (var _en0 in externalNotes) { wasExtSilent = false; break; }
    if (wasExtSilent) {
      // New ext burst: clear physical chord state so ext takes over the grid.
      extBuildingMax = 0;
      extPeakPcs = null;
      flushAllPitches();
      activeNotes = {};
      chordSnapshot = {};
      peakPads = {};
      chordPersist = null;
      buildingMaxCount = 0;
      schedulePaintBase();
    }
    externalNotes[note] = vel;
    lightExternalPad(note, vel);
    paintAllNow();  // crush firmware's late green auto-light
    dirty = true;
  } else if (st === 0x80 || (st === 0x90 && vel === 0)) {
    delete externalNotes[note];
    clearExternalPad(note);
    paintAllNow();
    schedulePaintBase();
    dirty = true;
  } else if (st === 0xB0 && note === 123) {
    externalNotes = {};
    for (var en in externalPadLeds) clearExternalPad(+en);
    externalPadLeds = {};
    dirty = true;
  }
};

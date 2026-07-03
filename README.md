# ChordDex

Real-time chord & note recognizer for Ableton Move.
Play any combination of pads and it names the chord on screen (plus the individual notes), and routes MIDI to a Move track so you actually hear the chord through whatever instrument you have loaded.
Tool module for the [Schwung](https://github.com/charlesvestal/schwung) platform.



## Features

- **MIDI out**: pads play through a Move track instrument. Load any instrument on a track, set its MIDI input to ch 1, and ChordDex sends note on/off as you play (USB cable 2, same path as Schwung's `seq-test`)
- **MIDI in (EXT mode)**: send MIDI into the Move's USB-A port (e.g. from Scaler 3 on your PC) and ChordDex names the incoming chord on screen in real time. No pads needed. Header shows **EXT** while active
- **Sequencer monitor (SEQ mode)**: ChordDex names the chords Move itself plays — sequencer clips included. Set the track's **MIDI Out to a channel** (Shift+track, same setup as any Schwung chain instrument), press play, and the sounding chord shows with a **SEQ** badge while no pads are held. Powered by a tiny companion DSP (`dsp.so`) that taps the notes Move outputs; without it ChordDex works exactly as before
- Detects chords played on the Move pads and displays the name on the 128×64 screen
- Supports triads, 6ths, 7ths, 9ths, 11ths, 13ths, sus, add, power, slash chords, and shell voicings (e.g. `C-E-B` = `Cmaj7`)
- Uses the bass note as a tiebreaker for ambiguous voicings (e.g. `C6` vs `Am7`)
- Chord name persists on screen after release with a dither fade until the next chord is played
- Staggered release debounce (150ms): slow releases keep updating the chord name, fast releases freeze the peak voicing
- Pad coloring:
  - **Root** (C): white
  - **In-scale** notes (C major): red
  - **Out-of-scale** notes: off
  - **Pressed** pads: bright yellow
  - **Ghost** (last chord's pads): dim yellow
- On exit, pads keep the last ChordDex coloring so the chord stays visible for replaying or programming into the sequencer
- Big 2x-scaled chord name on screen with auto-shrink


## Install

Requires [Schwung](https://github.com/charlesvestal/schwung) installed on the Move.

### Option A — Schwung GitHub installer (recommended)

From the Schwung directory on your Move (or wherever you run its scripts):

```bash
./scripts/install.sh install-module-github dony01001/ChordDex
```

### Option B — Clone and SSH

```bash
git clone https://github.com/dony01001/ChordDex.git
cd ChordDex
bash install.sh
```

Environment (Option B):
- `MOVE_HOST` — hostname of the Move (default `move.local`)
- `MOVE_USER` — SSH user (default `root`)

Open it from the Tools menu. If it doesn't appear, trigger a module rescan from schwung-manager.

## Files

- `module.json` — module manifest (id, capabilities)
- `ui.js` — tool UI: chord detection, LED painting, screen rendering
- `dsp/monitor.c` — companion MIDI-monitor DSP (SEQ mode): captures the notes
  Move plays on MIDI_OUT cable 2 and exposes them to the UI via `get_param`
- `build-dsp.sh` / `Dockerfile` — cross-compile `dsp/monitor.c` → `dist/dsp.so`
  (aarch64, via Docker)
- `install.sh` — deploys `module.json`, `ui.js`, `help.json` and `dist/dsp.so`
  (atomic swap) to the Move via SSH

## Planned

- **Key/scale selection**: change from hardcoded C major to any key and scale. Affects pad coloring and chord root tiebreaking.

## Notes

- Audio: pads send MIDI to Move tracks via `move_midi_inject_to_move` on USB
  cable 2 (the same routing seq-test's DSP uses). Set the target track's
  MIDI input to channel 1 to hear it.
- Scale is currently hardcoded to C major. Configurable key/scale is a planned
  addition.
- EXT mode: connect your PC via USB-A cable to the Move, set Scaler 3 (or any
  DAW/plugin) to output MIDI to the Move. ChordDex detects and names each chord
  as it arrives. No pad presses needed; pads resume normal behavior when you
  press them.
- SEQ mode requires the monitored track to have **MIDI Out set to a channel**
  — Move only publishes a track's notes on its MIDI output when that routing
  is enabled (the same requirement as driving any Schwung chain instrument).
  Display priority is pads > EXT > SEQ. Diagnostics live in the settings
  screen (Shift + jog click): DSP state and `ext/int/rt` event counters.
- The Move's isomorphic pad layout is: MIDI = `68 + row*8 + col`, pitch class
  `= (9 + row*5 + col) mod 12` (bottom-left = A).

## License

MIT

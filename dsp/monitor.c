/*
 * ChordDex MIDI monitor DSP — captures the notes Ableton Move actually plays.
 *
 * Why this exists: Schwung's JS tool callbacks only see MIDI_IN (physical pads
 * on cable 0, external USB-A on cable 2). The notes Move *plays* — sequencer
 * clip playback and pad-triggered synth notes — appear on MIDI_OUT cable 2,
 * which the shim routes exclusively to DSP plugins (overtake_dsp->on_midi with
 * MOVE_MIDI_SOURCE_EXTERNAL). This tiny overtake-DSP plugin runs alongside the
 * ChordDex tool UI, records which pitches are currently sounding, and exposes
 * them through get_param("notes") for the UI to poll each tick.
 *
 * It is NOT an audio generator: render_block leaves the (pre-zeroed) buffer
 * untouched, so the shim mixes silence — zero impact on Move's audio.
 *
 * Threading: on_midi runs on the shim's SPI/audio path; get_param runs on the
 * param-request path. State is a plain byte array of velocities — single-writer,
 * torn reads at worst show a note one poll early/late, which is harmless for a
 * chord display. No locks in the audio path.
 *
 * Load protocol (mirrors Movy): the UI issues host_module_set_param("load",
 * "<abs path>/dsp.so"), which the shim handles itself (dlopen). The UI then
 * probes get_param("ping") until it answers "pong <ENGINE_VERSION>", re-issuing
 * the load as needed — the single-slot param SHM makes load requests lossy, so
 * the probe loop is what makes boot reliable.
 */

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "host/plugin_api_v1.h"

#define ENGINE_VERSION "1"

/* MIDI realtime */
#define MIDI_CLOCK    0xF8
#define MIDI_START    0xFA
#define MIDI_CONTINUE 0xFB
#define MIDI_STOP     0xFC

typedef struct {
    const host_api_v1_t *host;
    /* vel[pitch] != 0 → note currently sounding (value = velocity).
     * Written only from on_midi; read from get_param. */
    volatile uint8_t vel[128];
    /* Monotonic change counter so the UI can skip re-parsing when idle. */
    volatile uint32_t gen;
    /* 1 while Move's transport runs (0xFA/0xFB..0xFC on cable 0). */
    volatile uint8_t playing;
    /* Debug counters (get_param("dbg")). */
    volatile uint32_t n_ext;   /* note events accepted (MIDI_OUT cable-2 feed) */
    volatile uint32_t n_int;   /* note events ignored (raw internal controls)  */
    volatile uint32_t n_rt;    /* realtime bytes seen                          */
} monitor_t;

static const host_api_v1_t *g_host = NULL;

static void *create_instance(const char *module_dir, const char *json_defaults) {
    (void)module_dir; (void)json_defaults;
    monitor_t *m = calloc(1, sizeof(monitor_t));
    if (!m) return NULL;
    m->host = g_host;
    if (g_host && g_host->log) g_host->log("chorddex-monitor: instance created");
    return m;
}

static void destroy_instance(void *instance) {
    free(instance);
}

static void all_notes_off(monitor_t *m) {
    memset((void *)m->vel, 0, sizeof(m->vel));
    m->gen++;
}

static void on_midi(void *instance, const uint8_t *msg, int len, int source) {
    monitor_t *m = (monitor_t *)instance;
    if (!m || !msg || len < 1) return;

    /* System realtime (len==1): transport state. Clear held notes on stop so
     * the display can't hang on a note whose off got dropped mid-playback. */
    if (len == 1) {
        m->n_rt++;
        if (msg[0] == MIDI_START || msg[0] == MIDI_CONTINUE) {
            m->playing = 1;
        } else if (msg[0] == MIDI_STOP) {
            m->playing = 0;
            all_notes_off(m);
        }
        return;
    }

    if (len < 3) return;

    /* Only the MIDI_OUT cable-2 feed (source EXTERNAL) carries the pitched
     * notes Move plays. The shim ALSO hands overtake DSPs the raw internal
     * control stream (source INTERNAL: pad numbers 68-99, step buttons 16-31,
     * track buttons...) — those are control indices, not pitches. Recording
     * them made step presses read as ascending note names. Skip them. */
    if (source != MOVE_MIDI_SOURCE_EXTERNAL) {
        m->n_int++;
        return;
    }

    uint8_t type = msg[0] & 0xF0;
    uint8_t d1 = msg[1];
    uint8_t d2 = msg[2];
    if (d1 > 127) return;
    if (type == 0x90 || type == 0x80) m->n_ext++;

    if (type == 0x90 && d2 > 0) {
        m->vel[d1] = d2;
        m->gen++;
    } else if (type == 0x80 || (type == 0x90 && d2 == 0)) {
        if (m->vel[d1]) {
            m->vel[d1] = 0;
            m->gen++;
        }
    } else if (type == 0xB0 && (d1 == 120 || d1 == 123)) {
        /* All sound off / all notes off */
        all_notes_off(m);
    }
}

static void set_param(void *instance, const char *key, const char *val) {
    (void)val;
    monitor_t *m = (monitor_t *)instance;
    if (!m || !key) return;
    if (strcmp(key, "clear") == 0) {
        all_notes_off(m);
    }
}

static int get_param(void *instance, const char *key, char *buf, int buf_len) {
    monitor_t *m = (monitor_t *)instance;
    if (!m || !key || !buf || buf_len < 8) return -1;

    if (strcmp(key, "ping") == 0) {
        return snprintf(buf, buf_len, "pong %s", ENGINE_VERSION);
    }

    if (strcmp(key, "dbg") == 0) {
        return snprintf(buf, buf_len, "ext:%u int:%u rt:%u p:%u",
                        (unsigned)m->n_ext, (unsigned)m->n_int,
                        (unsigned)m->n_rt, (unsigned)m->playing);
    }

    if (strcmp(key, "notes") == 0) {
        /* "g<gen> p<playing>;<pitch>:<vel>,..."  e.g. "g42 p1;60:100,64:90,67:80"
         * Empty note list → "g42 p0;" */
        int n = snprintf(buf, buf_len, "g%u p%u;", (unsigned)m->gen, (unsigned)m->playing);
        if (n < 0 || n >= buf_len) return -1;
        int first = 1;
        for (int p = 0; p < 128; p++) {
            uint8_t v = m->vel[p];
            if (!v) continue;
            int r = snprintf(buf + n, buf_len - n, first ? "%d:%d" : ",%d:%d", p, v);
            if (r < 0 || r >= buf_len - n) break;  /* truncate safely */
            n += r;
            first = 0;
        }
        return n;
    }

    return -1;
}

static int get_error(void *instance, char *buf, int buf_len) {
    (void)instance;
    if (buf && buf_len > 0) buf[0] = '\0';
    return 0;
}

static void render_block(void *instance, int16_t *out_interleaved_lr, int frames) {
    /* Intentionally empty: the shim pre-zeroes the buffer and MIXES it into
     * Move's audio, so writing nothing contributes silence. */
    (void)instance; (void)out_interleaved_lr; (void)frames;
}

static plugin_api_v2_t g_api = {
    .api_version      = MOVE_PLUGIN_API_VERSION_2,
    .create_instance  = create_instance,
    .destroy_instance = destroy_instance,
    .on_midi          = on_midi,
    .set_param        = set_param,
    .get_param        = get_param,
    .get_error        = get_error,
    .render_block     = render_block,
};

plugin_api_v2_t *move_plugin_init_v2(const host_api_v1_t *host) {
    g_host = host;
    if (host && host->log) host->log("chorddex-monitor: init v2");
    return &g_api;
}

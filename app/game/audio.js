/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the machine's mechanical sound in Web Audio: recorded flipper,
// solenoid, plunger, drain and knocker clips, and synthesized ball rolling and
// impacts. Every sound is placed where it happens on the table (soundSpace.ts)
// for the chosen output: stereo speakers, 3D headphones, or 5.1 surround with
// the cabinet's room sound in the rear speakers.
import { calloutCue, hitCue } from "./cues.js";
import { config } from "../config.js";
import { place } from "./soundSpace.js";
const pick = items => items[Math.floor(Math.random() * items.length)];
const jitter = amount => 1 + (Math.random() * 2 - 1) * amount;
// ---------------------------------------------------------------------------
// The room: a short, dense stereo reverb from decaying noise
// ---------------------------------------------------------------------------
const roomResponse = context => {
  const {
    seconds,
    decay
  } = config.audio.room;
  const length = Math.round(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  [0, 1].forEach(channel => {
    const data = buffer.getChannelData(channel);
    data.forEach((_, i) => {
      const t = i / context.sampleRate;
      data[i] = (Math.random() * 2 - 1) * Math.exp(-decay * (t / seconds) * 3);
    });
  });
  return buffer;
};
// ---------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------
const buildOutput = (context, stage, master) => {
  const reverb = context.createConvolver();
  reverb.buffer = roomResponse(context);
  const surround = stage === "surround" && context.destination.maxChannelCount >= 6;
  // Room send shared by every voice.
  const sendFor = p => {
    const send = context.createGain();
    send.gain.value = p.room;
    send.connect(reverb);
    return send;
  };
  if (surround) {
    context.destination.channelCount = 6;
    context.destination.channelCountMode = "explicit";
    context.destination.channelInterpretation = "discrete";
    const merger = context.createChannelMerger(6);
    merger.connect(master);
    // Room: mostly to the rear pair, a little to the front pair.
    const split = context.createChannelSplitter(2);
    reverb.connect(split);
    const {
      rearShare,
      lfe
    } = config.audio.room;
    [[0, 4, rearShare], [1, 5, rearShare], [0, 0, 1 - rearShare], [1, 1, 1 - rearShare]].forEach(([from, to, level]) => {
      const g = context.createGain();
      g.gain.value = level;
      split.connect(g, from);
      g.connect(merger, 0, to);
    });
    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 120;
    const lfeGain = context.createGain();
    lfeGain.gain.value = lfe;
    low.connect(lfeGain).connect(merger, 0, 3);
    return {
      voice: p => {
        const input = context.createGain();
        const send = sendFor(p);
        input.connect(send);
        input.connect(low);
        // Front left, center, right: merger inputs 0, 2, 1.
        const fronts = [0, 2, 1].map(to => {
          const g = context.createGain();
          input.connect(g);
          g.connect(merger, 0, to);
          return g;
        });
        const move = q => {
          input.gain.value = q.gain;
          send.gain.value = q.room;
          const {
            left,
            center,
            right
          } = q.speakers;
          [left, center, right].forEach((v, i) => {
            fronts[i].gain.value = v;
          });
        };
        move(p);
        return {
          input,
          move,
          dispose: () => {
            input.disconnect();
            send.disconnect();
            fronts.forEach(g => g.disconnect());
          }
        };
      },
      dispose: () => {
        merger.disconnect();
        reverb.disconnect();
        split.disconnect();
        low.disconnect();
        lfeGain.disconnect();
        context.destination.channelCount = 2;
      }
    };
  }
  context.destination.channelCount = 2;
  reverb.connect(master);
  if (stage === "headphones") {
    const l = context.listener;
    if (l.forwardX !== undefined) {
      l.positionX.value = 0;
      l.positionY.value = 0;
      l.positionZ.value = 0;
      l.forwardX.value = 0;
      l.forwardY.value = 0;
      l.forwardZ.value = -1;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    }
    return {
      voice: p => {
        const input = context.createGain();
        const panner = context.createPanner();
        panner.panningModel = "HRTF";
        panner.distanceModel = "inverse";
        panner.refDistance = 4;
        panner.rolloffFactor = 0.2;
        const send = sendFor(p);
        input.connect(panner).connect(master);
        input.connect(send);
        const move = q => {
          input.gain.value = q.gain;
          send.gain.value = q.room;
          panner.positionX.value = q.position.x;
          panner.positionY.value = q.position.y;
          panner.positionZ.value = q.position.z;
        };
        move(p);
        return {
          input,
          move,
          dispose: () => {
            input.disconnect();
            panner.disconnect();
            send.disconnect();
          }
        };
      },
      dispose: () => reverb.disconnect()
    };
  }
  return {
    voice: p => {
      const input = context.createGain();
      const panner = context.createStereoPanner();
      const send = sendFor(p);
      input.connect(panner).connect(master);
      input.connect(send);
      const move = q => {
        input.gain.value = q.gain;
        send.gain.value = q.room;
        panner.pan.value = q.pan;
      };
      move(p);
      return {
        input,
        move,
        dispose: () => {
          input.disconnect();
          panner.disconnect();
          send.disconnect();
        }
      };
    },
    dispose: () => reverb.disconnect()
  };
};
export const createAudio = (effects, initialStage, table) => {
  const state = {
    context: null,
    buffers: new Map(),
    master: null,
    output: null,
    noise: null,
    rollers: new Map(),
    level: effects,
    stage: initialStage
  };
  const at = p => place(p, table);
  const front = {
    x: 0,
    y: 0.05,
    z: table.length / 2
  };
  // -------------------------------------------------------------------------
  // Context, output and loading
  // -------------------------------------------------------------------------
  const stopRollers = () => {
    state.rollers.forEach(r => {
      r.source.stop();
      r.voice.dispose();
    });
    state.rollers.clear();
  };
  const rebuild = context => {
    stopRollers();
    state.output?.dispose();
    if (state.master !== null) state.output = buildOutput(context, state.stage, state.master);
  };
  const start = () => {
    if (state.context !== null) return state.context;
    const context = new AudioContext({
      latencyHint: "interactive"
    });
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    limiter.connect(context.destination);
    state.master = context.createGain();
    state.master.gain.value = state.level;
    state.master.connect(limiter);
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    const brown = {
      last: 0
    };
    data.forEach((_, i) => {
      brown.last = (brown.last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = brown.last * 3.5;
    });
    state.noise = noise;
    state.context = context;
    rebuild(context);
    config.audio.files.forEach(name => {
      fetch(new URL(`../../data/sounds/${name}.mp3`, import.meta.url).href).then(response => response.arrayBuffer()).then(bytes => context.decodeAudioData(bytes)).then(buffer => state.buffers.set(name, buffer)).catch(() => undefined);
    });
    return context;
  };
  const running = () => state.context !== null && state.context.state === "running" && state.output !== null ? state.context : null;
  // A one-shot sound: a voice placed at `where`, released when the source ends.
  const oneShot = (context, where, source, head) => {
    const output = state.output;
    if (output === null) return;
    const voice = output.voice(at(where));
    head.connect(voice.input);
    source.onended = () => voice.dispose();
    void context;
  };
  const play = (name, gain, rate, where) => {
    const context = running();
    const buffer = state.buffers.get(name);
    if (context === null || buffer === undefined) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = context.createGain();
    level.gain.value = gain;
    source.connect(level);
    oneShot(context, where, source, level);
    source.start();
  };
  const clip = (name, where, scale = 1) => {
    const spec = config.audio.clips[name];
    play(pick(spec.samples), spec.gain * scale, spec.rate * jitter(spec.jitter), where);
  };
  // -------------------------------------------------------------------------
  // Impacts
  // -------------------------------------------------------------------------
  const knock = (speed, tone, where) => {
    const context = running();
    if (context === null || state.noise === null) return;
    const spec = config.audio.impacts[tone];
    if (speed < spec.minSpeed) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = state.noise;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = spec.frequency * jitter(0.08);
    band.Q.value = spec.q;
    const level = context.createGain();
    const peak = Math.min(1, (speed - spec.minSpeed) / spec.fullSpeed) * spec.gain;
    level.gain.setValueAtTime(peak, now);
    level.gain.exponentialRampToValueAtTime(0.0001, now + spec.decay);
    source.connect(band).connect(level);
    oneShot(context, where, source, level);
    source.start(now, Math.random());
    source.stop(now + spec.decay + 0.02);
  };
  // -------------------------------------------------------------------------
  // The launcher's sounds, synthesized: a hydraulic whine for the turret, an
  // ignition roar for a missile, a boom and crackle for the burst, a shorter
  // blast for each ball fired back into play
  // -------------------------------------------------------------------------
  // Noise through a filter whose cutoff moves from `from` to `to` Hz, under
  // an envelope that rises over `attack` and dies away by `length`.
  const noiseBurst = (context, where, start, shape) => {
    if (state.noise === null) return;
    const source = context.createBufferSource();
    source.buffer = state.noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = shape.type;
    filter.Q.value = shape.q;
    filter.frequency.setValueAtTime(shape.from, start);
    filter.frequency.exponentialRampToValueAtTime(shape.to, start + shape.length);
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(shape.gain, start + shape.attack);
    level.gain.exponentialRampToValueAtTime(0.0001, start + shape.length);
    source.connect(filter).connect(level);
    oneShot(context, where, source, level);
    source.start(start, Math.random());
    source.stop(start + shape.length + 0.05);
  };
  // A sine dropping in pitch: the body of a thump or a boom.
  const thump = (context, where, start, from, to, gain, length) => {
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.85);
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(gain, start + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(level);
    oneShot(context, where, osc, level);
    osc.start(start);
    osc.stop(start + length + 0.02);
  };
  const effect = (kind, where) => {
    const context = running();
    if (context === null) return;
    const now = context.currentTime + 0.005;
    const loud = config.audio.effects.gain;
    if (kind === "traverse") {
      // Hydraulics: a buzzy whine rising and settling, then a clunk as the
      // turret locks on.
      const osc = context.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(70, now);
      osc.frequency.linearRampToValueAtTime(118, now + 0.22);
      osc.frequency.linearRampToValueAtTime(92, now + 0.42);
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 520;
      band.Q.value = 1.4;
      const level = context.createGain();
      level.gain.setValueAtTime(0.0001, now);
      level.gain.exponentialRampToValueAtTime(0.18 * loud, now + 0.06);
      level.gain.setValueAtTime(0.18 * loud, now + 0.34);
      level.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      osc.connect(band).connect(level);
      oneShot(context, where, osc, level);
      osc.start(now);
      osc.stop(now + 0.5);
      clip("tip", where, 0.6);
      return;
    }
    if (kind === "launch") {
      // Ignition: a hard thump, a roar that drops away as the missile
      // leaves, and a hiss of exhaust on top.
      thump(context, where, now, 160, 45, 1.6 * loud, 0.3);
      noiseBurst(context, where, now, {
        type: "lowpass",
        from: 3200,
        to: 380,
        q: 0.8,
        gain: 0.9 * loud,
        attack: 0.015,
        length: 0.95
      });
      noiseBurst(context, where, now + 0.02, {
        type: "highpass",
        from: 4000,
        to: 1800,
        q: 0.7,
        gain: 0.35 * loud,
        attack: 0.05,
        length: 0.7
      });
      return;
    }
    if (kind === "explode") {
      // The burst: a deep boom, a crackling blast and a scatter of debris.
      thump(context, where, now, 120, 28, 2.2 * loud, 0.9);
      noiseBurst(context, where, now, {
        type: "lowpass",
        from: 5200,
        to: 260,
        q: 0.7,
        gain: 1.1 * loud,
        attack: 0.008,
        length: 1.1
      });
      Array.from({
        length: 9
      }).forEach((_, i) => {
        const at = now + 0.06 + i * 0.05 + Math.random() * 0.04;
        noiseBurst(context, where, at, {
          type: "bandpass",
          from: 1800 + Math.random() * 2400,
          to: 900,
          q: 4,
          gain: (0.3 - i * 0.025) * loud,
          attack: 0.003,
          length: 0.06
        });
      });
      return;
    }
    // A salvo: a short, punchy blast for a ball fired back into play.
    thump(context, where, now, 140, 50, 1.3 * loud, 0.22);
    noiseBurst(context, where, now, {
      type: "lowpass",
      from: 2600,
      to: 500,
      q: 0.8,
      gain: 0.6 * loud,
      attack: 0.01,
      length: 0.45
    });
  };
  // -------------------------------------------------------------------------
  // Rolling: low rumble through the cabinet's body resonance, following the ball
  // -------------------------------------------------------------------------
  const roller = ball => {
    const existing = state.rollers.get(ball.handle);
    const context = state.context;
    if (existing !== undefined || context === null || state.noise === null || state.output === null) return existing;
    const spec = config.audio.roll.body;
    const source = context.createBufferSource();
    source.buffer = state.noise;
    source.loop = true;
    const low = context.createBiquadFilter();
    low.type = "lowpass";
    low.Q.value = 0.7;
    const body = context.createBiquadFilter();
    body.type = "peaking";
    body.frequency.value = spec.frequency;
    body.Q.value = spec.q;
    body.gain.value = spec.gain;
    const gain = context.createGain();
    gain.gain.value = 0;
    const voice = state.output.voice(at(ball.body.translation()));
    source.connect(low).connect(body).connect(gain).connect(voice.input);
    source.start(0, Math.random() * 2);
    const made = {
      gain,
      low,
      body,
      source,
      voice
    };
    state.rollers.set(ball.handle, made);
    return made;
  };
  const roll = balls => {
    const context = running();
    if (context === null) return;
    const live = new Set(balls.map(b => b.handle));
    [...state.rollers.entries()].filter(([handle]) => !live.has(handle)).forEach(([handle, r]) => {
      r.gain.gain.setTargetAtTime(0, context.currentTime, 0.03);
      r.source.stop(context.currentTime + 0.2);
      r.source.onended = () => r.voice.dispose();
      state.rollers.delete(handle);
    });
    const {
      cutoff,
      rampCutoff,
      perSpeed,
      gain,
      maxSpeed,
      smoothing
    } = config.audio.roll;
    balls.forEach(ball => {
      const r = roller(ball);
      if (r === undefined) return;
      const v = ball.body.linvel();
      const p = ball.body.translation();
      const speed = Math.min(maxSpeed, Math.hypot(v.x, v.z));
      const onRamp = p.y > config.ball.radius * 2;
      const level = ball.body.isKinematic() ? 0 : (speed / maxSpeed) ** 1.5 * gain;
      r.gain.gain.setTargetAtTime(level, context.currentTime, smoothing);
      r.low.frequency.setTargetAtTime((onRamp ? rampCutoff : cutoff) + speed * perSpeed, context.currentTime, smoothing);
      r.voice.move(at(p));
    });
  };
  // -------------------------------------------------------------------------
  // Synthesized cues: bells and a soft synth for rewards (cues.ts)
  // -------------------------------------------------------------------------
  const KEY = config.audio.cues.key;
  const synthVoice = (context, note, start, where, gain) => {
    const f = KEY * 2 ** (note.step / 12);
    const end = start + note.length;
    if (note.voice === "boom") {
      // A deep thump: a sine dropping in pitch, with a click of noise.
      const osc = context.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, start);
      osc.frequency.exponentialRampToValueAtTime(38, start + note.length * 0.8);
      const level = context.createGain();
      level.gain.setValueAtTime(0.0001, start);
      level.gain.exponentialRampToValueAtTime(gain * note.gain * 2.4, start + 0.008);
      level.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(level);
      osc.start(start);
      osc.stop(end + 0.02);
      oneShot(context, where, osc, level);
      return;
    }
    if (note.voice === "riser") {
      // A whoosh: noise through a band filter sweeping up, swelling in.
      if (state.noise === null) return;
      const source = context.createBufferSource();
      source.buffer = state.noise;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 2.5;
      band.frequency.setValueAtTime(300, start);
      band.frequency.exponentialRampToValueAtTime(6000, end);
      const level = context.createGain();
      level.gain.setValueAtTime(0.0001, start);
      level.gain.exponentialRampToValueAtTime(gain * note.gain * 1.6, end - 0.02);
      level.gain.exponentialRampToValueAtTime(0.0001, end + 0.04);
      source.connect(band).connect(level);
      source.start(start, Math.random());
      source.stop(end + 0.06);
      oneShot(context, where, source, level);
      return;
    }
    if (note.voice === "theremin") {
      // A theremin: a near-pure tone that glides between pitches, with a
      // vibrato that swells in, a soft attack and a faint octave above.
      const level = context.createGain();
      const peak = gain * note.gain * 0.9;
      level.gain.setValueAtTime(0.0001, start);
      level.gain.linearRampToValueAtTime(peak, start + 0.09);
      level.gain.setValueAtTime(peak, end - note.length * 0.25);
      level.gain.linearRampToValueAtTime(0.0001, end);
      const vibrato = context.createOscillator();
      vibrato.frequency.value = 6.2;
      const depth = context.createGain();
      depth.gain.setValueAtTime(0, start);
      depth.gain.linearRampToValueAtTime(f * 0.022, start + note.length * 0.5);
      vibrato.connect(depth);
      const sources = [[1, 1], [2, 0.12]].map(([ratio, amount]) => {
        const osc = context.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f * ratio, start);
        if (note.glide !== undefined) osc.frequency.exponentialRampToValueAtTime(f * ratio * 2 ** (note.glide / 12), end);
        const wobble = context.createGain();
        wobble.gain.value = ratio;
        depth.connect(wobble).connect(osc.frequency);
        const g = context.createGain();
        g.gain.value = amount;
        osc.connect(g).connect(level);
        osc.start(start);
        osc.stop(end + 0.02);
        return osc;
      });
      vibrato.start(start);
      vibrato.stop(end + 0.02);
      oneShot(context, where, sources[0], level);
      return;
    }
    if (note.voice === "geiger") {
      // A Geiger counter: sharp clicks at random, thickest at the start.
      // One noise source through one filter, its level spiking at each
      // click, so a crackle costs a handful of nodes however many clicks.
      if (state.noise === null) return;
      const count = 9 + Math.floor(Math.random() * 5);
      const times = Array.from({
        length: count
      }, () => start + note.length * Math.random() ** 1.6).sort((p, q) => p - q);
      const source = context.createBufferSource();
      source.buffer = state.noise;
      source.loop = true;
      const high = context.createBiquadFilter();
      high.type = "highpass";
      high.frequency.value = 2500;
      const gate = context.createGain();
      const peak = gain * note.gain * 1.4;
      gate.gain.setValueAtTime(0, start);
      let last = start;
      times.forEach(t => {
        // Clicks closer than their own decay merge into the one before.
        if (t < last + 0.005) return;
        gate.gain.setValueAtTime(peak, t);
        gate.gain.exponentialRampToValueAtTime(0.0001, t + 0.004);
        gate.gain.setValueAtTime(0, t + 0.0045);
        last = t;
      });
      source.connect(high).connect(gate);
      oneShot(context, where, source, gate);
      source.start(start, Math.random());
      source.stop(start + note.length + 0.02);
      return;
    }
    if (note.voice === "sparkle") {
      // Glitter: a fast run of short high bells, random steps of a scale.
      const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
      Array.from({
        length: 10
      }).forEach((_, i) => {
        const step = note.step + scale[Math.floor(Math.random() * scale.length)];
        synthVoice(context, {
          step,
          at: 0,
          length: 0.14,
          gain: note.gain * (1 - i / 12),
          voice: "bell"
        }, start + i * (note.length / 12), where, gain);
      });
      return;
    }
    const level = context.createGain();
    level.gain.setValueAtTime(0.0001, start);
    level.gain.exponentialRampToValueAtTime(gain * note.gain, start + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, end);
    const partials = note.voice === "bell" ? [["sine", 1, 1], ["sine", 2.76, 0.35], ["sine", 5.4, 0.16]] : note.voice === "synth" ? [["square", 1, 0.45], ["sine", 2, 0.35]] : [["sawtooth", 1, 0.6], ["square", 1.01, 0.4]];
    const tone = context.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = note.voice === "bell" ? 12000 : f * 6;
    tone.connect(level);
    const sources = partials.map(([type, ratio, amount]) => {
      const osc = context.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f * ratio, start);
      if (note.glide !== undefined) osc.frequency.exponentialRampToValueAtTime(f * ratio * 2 ** (note.glide / 12), end);
      const g = context.createGain();
      // Bell partials above the fundamental die away faster.
      g.gain.setValueAtTime(amount, start);
      if (note.voice === "bell" && ratio > 1) g.gain.exponentialRampToValueAtTime(0.0001, start + note.length * 0.35);
      osc.connect(g).connect(tone);
      osc.start(start);
      osc.stop(end + 0.02);
      return osc;
    });
    oneShot(context, where, sources[0], level);
  };
  const cue = (notes, where) => {
    const context = running();
    if (context === null || notes === null) return;
    const now = context.currentTime + 0.005;
    notes.forEach(note => synthVoice(context, note, now + note.at, where, config.audio.cues.gain));
  };
  // Quick hits in a row climb in pitch: a streak resets after a pause.
  const streak = {
    count: 0,
    last: 0
  };
  const hit = (kind, where) => {
    const now = performance.now();
    streak.count = now - streak.last < config.audio.cues.streakMs ? streak.count + 1 : 0;
    streak.last = now;
    cue(hitCue(kind, streak.count), where);
  };
  // -------------------------------------------------------------------------
  // Events
  // -------------------------------------------------------------------------
  const event = e => {
    const where = e.ball.body.translation();
    if (e.kind !== "spinner" || Math.random() < 0.5) hit(e.kind, where);
    switch (e.kind) {
      case "bumper":
      case "sling":
      case "kickback":
      case "drop":
      case "saucer":
      case "drain":
        clip(e.kind, where);
        return;
      case "standup":
      case "door":
        knock(e.speed, "plastic", where);
        return;
      case "gate":
        knock(Math.max(0.8, e.speed), "plastic", where);
        return;
      // Switches: the small click of a rollover wire or the spinner's flag.
      case "rollover":
      case "spinner":
      case "ramp":
        knock(1, "steel", where);
        return;
      case "diverter":
        clip("diverter", where);
        return;
      case "post":
      case "flipper":
        knock(e.speed, "rubber", where);
        return;
      case "wall":
        knock(e.speed, e.id === "playfield" ? "playfield" : e.id === "cabinet" ? "wood" : "steel", where);
        return;
      default:
    }
  };
  return {
    unlock: () => {
      const context = start();
      if (context.state === "suspended") context.resume().catch(() => undefined);
    },
    event,
    mechanism: (kind, where) => clip(kind, where),
    effect,
    flipper: (down, where) => clip(down ? "flipperUp" : "flipperDown", where),
    plunger: pull => clip("plunger", {
      x: table.launch[0],
      y: 0.02,
      z: table.launch[1]
    }, 0.35 + 0.65 * pull),
    callout: key => {
      if (key === "extraBall" || key === "shootAgain") clip("knocker", front);
      cue(calloutCue[key] ?? null, front);
    },
    roll,
    volume: next => {
      state.level = next;
      if (state.master !== null) state.master.gain.value = next;
    },
    stage: next => {
      state.stage = next;
      if (state.context !== null) rebuild(state.context);
    },
    pause: paused => {
      const context = state.context;
      if (context === null) return;
      (paused ? context.suspend() : context.resume()).catch(() => undefined);
    },
    destroy: () => {
      stopRollers();
      state.context?.close().catch(() => undefined);
      state.context = null;
    }
  };
};
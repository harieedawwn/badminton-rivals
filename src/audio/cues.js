// Cue map (docs/spec/audio.md): game events → sfx.play(). Pure glue, no DOM; tested with a fake sfx.
import { AUDIO, MOVE } from '../config.js';

const SIDE_Z = [3, -3];
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function createCues(sfx, { rally, crowd = true } = {}) {
  let clock = 0;
  const lastSqueak = [-9, -9], stepT = [0, 0];

  const posOf = (side) => { const p = rally?.state.players[side]; return p ? { x: p.x, z: p.z } : { x: 0, z: SIDE_Z[side] }; };

  function hit(e) {
    const { x, z } = posOf(e.side), p = rally?.state.players[e.side];
    const force = clamp01((e.speed || 0) / AUDIO.forceSpeedMax);
    const at = { x: e.x ?? x, z };
    if (e.kind === 'serveHigh' || e.kind === 'serveShort') return sfx.play('serve', at);
    if (e.kind === 'drop') return sfx.play('hit_soft', at);
    if (e.kind === 'smash') {
      const jumping = p && !p.grounded && p.y > 0.15;
      if (jumping) sfx.play('swing_heavy', { ...at, alignPeak: true });
      sfx.play('hit_hard', at);
      return sfx.play('flyby', at);
    }
    // clear / drive: soft/med/hard picked by force, capped at med for these kinds
    const id = force < AUDIO.forceSoft ? 'hit_soft' : 'hit_med';
    return sfx.play(id, { ...at, gain: 0.8 + 0.2 * force });
  }

  function squeak(id, side) {
    if (clock - lastSqueak[side] < AUDIO.squeakEvery) return;
    lastSqueak[side] = clock;
    sfx.play(id, posOf(side));
  }

  function one(e, batch) {
    switch (e.type) {
      case 'hit': return hit(e);
      case 'land': return sfx.play(e.net ? 'net' : 'floor', { x: e.x, z: e.z });
      case 'point': if (crowd && !batch.some((b) => b.type === 'over')) sfx.play('crowd'); return;
      case 'over': if (crowd) sfx.play('crowd_big'); return;
      case 'knocked': return sfx.play('knocked', posOf(e.side ?? 1));
      case 'skillSfx': return sfx.play(e.id, { x: e.x ?? 0, z: e.z ?? posOf(e.side ?? 0).z });
      case 'sfx': {
        const side = e.side ?? 0;
        if (e.name === 'whiff') return sfx.play('swing_light', posOf(side));
        if (e.name === 'jump' || e.name === 'land') return sfx.play(e.name, posOf(side));
        if (e.name === 'brakeSqueak') return squeak('sq_brake', side);
        if (e.name === 'flipSqueak') return squeak('sq_turn', side);
      }
    }
  }

  return {
    handle(events) { for (const e of events) one(e, events); },
    // Footsteps follow run cadence, never during warm-up. dt = game seconds.
    tick(dt, players) {
      clock += dt;
      for (let i = 0; i < 2; i++) {
        const p = players[i], m = p.mover;
        if (!p.grounded || m.warm > 0 || m.speed < MOVE.movingThreshold) { stepT[i] = 0; continue; }
        stepT[i] -= dt;
        if (stepT[i] <= 0) {
          stepT[i] = Math.min(0.4, AUDIO.stepEvery * MOVE.run / m.speed);
          sfx.play('steps', { x: p.x, z: p.z });
        }
      }
    },
    get clock() { return clock; },
  };
}

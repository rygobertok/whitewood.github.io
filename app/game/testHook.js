/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
import { lampOverride } from "./render/lampState.js";
const local = host => host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
export const installTestHook = (sim, flash = () => undefined, event = () => undefined) => {
  if (!local(window.location.hostname)) return () => undefined;
  const wait = ms => new Promise(done => window.setTimeout(done, ms));
  const hook = {
    // Opens the door, sets a ball in the crucible's feed saucer and lifts it up.
    lock: async () => {
      const current = sim();
      const spec = current.table.crucible;
      const feed = current.saucers.find(s => s.part.id === spec?.feed);
      if (spec === undefined || feed === undefined) return false;
      current.doors.forEach(d => d.setOpen(true));
      current.addBall(feed.center[0], feed.center[1] - 0.004);
      const caught = await Array.from({
        length: 40
      }).reduce(prior => prior.then(async done => {
        if (done || feed.held !== undefined) return true;
        await wait(50);
        return feed.held !== undefined;
      }), Promise.resolve(false));
      return caught && current.lock();
    },
    pour: () => sim().pour(),
    flash,
    // Feeds a switch hit straight to the rules, as if the ball had made it.
    event,
    magnets: on => sim().setMagnets(on),
    diverter: on => sim().setDiverters(on),
    lamps: state => {
      lampOverride.state = state;
    },
    state: () => {
      const current = sim();
      const c = current.crucible;
      return {
        parked: c?.parked.length ?? 0,
        incoming: c?.incoming.length ?? 0,
        pouring: c?.pouring.length ?? 0,
        tilt: c?.tilt ?? 0,
        balls: current.balls.map(b => ({
          ...b.body.translation(),
          kinematic: b.body.isKinematic()
        }))
      };
    }
  };
  const host = window;
  host.pinballTest = hook;
  return () => {
    delete host.pinballTest;
  };
};
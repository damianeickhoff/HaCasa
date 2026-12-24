// At rest: nobody has touched the panel for a while (REST_AFTER), and the screensaver is not on.
// Then the decorative motion stops where it is: weather icons and the sky (CSS, see motionStyles), the holiday decorations,
// the live landscape and the moving background (their canvas loops ask for no more frames, see onRest). Every frame
// any of them asks for makes the browser blur all the glass cards again, which kept a wall tablet at 100 % slow frames
// with nobody looking (measured: 18 fps → 46 fps on the mock home, tests/ablate.mjs). A touch starts it all again at once.
// Information is not decoration: alert blinks, a spinning fan, loading shimmer keep going.
export const REST_AFTER = 60000;

let on = false;
const subs = new Set();
/** is the panel at rest? */
export const resting = () => on;
/** no frames wanted: the panel is at rest or the tab is hidden */
export const quiet = () => on || document.hidden;
export function setRest(v) { v = !!v; if (v === on) return; on = v; for (const f of subs) f(on); }
/** f(rest) on every change; returns the unsubscribe */
export function onRest(f) { subs.add(f); return () => subs.delete(f); }

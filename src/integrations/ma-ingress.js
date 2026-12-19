// The way to the Music Assistant app (add-on) under Home Assistant's own address: its ingress, for covers through its image
// proxy and for the music visuals. One ingress session for the page, kept alive like Home Assistant's ingress panel does.
// Music Assistant lets every user of Home Assistant in (panel_admin: false). Home Assistant 2026.11 has commands of their own
// for this (supervisor/ingress/…); before that the same calls went through supervisor/api, which lets everyone open a session
// and read one app's details, and now is for administrators only. The list of apps always was.

// the app in any of its channels: stable, beta, nightly or the dev server (…_music_assistant_beta etc.)
const SLUG_RE = /(^|_)music_assistant(_(beta|nightly|dev))?$/, REPO = "d5369777_music_assistant";
let base = null, session = null, keep = null, shut = -Infinity;

/** whether this user may get in: not for ten minutes after it turned out there is no way in for someone who isn't an administrator */
export const maOpen = hass => !!hass?.user && (hass.user.is_admin || Date.now() - shut > 10 * 60000);

const tunnel = (hass, endpoint, method, data) => hass.callWS({ type: "supervisor/api", endpoint, method, ...(data ? { data } : {}) });
const call = async (hass, what, args, old) => {
  try { return await hass.callWS({ type: `supervisor/ingress/${what}`, ...args }); }
  catch (e) { if (e?.code !== "unknown_command") throw e; return tunnel(hass, ...old); }
};
const infoOf = (hass, slug) => call(hass, "info", { slug }, [`/addons/${slug}/info`, "get"]);

async function find(hass) {
  if (hass.user?.is_admin) {
    const a = ((await tunnel(hass, "/addons", "get"))?.addons || []).find(x => SLUG_RE.test(x.slug) && x.state === "started");
    if (!a) throw new Error("no Music Assistant add-on");
    return { slug: a.slug, info: await infoOf(hass, a.slug) };
  }
  // no list for others: the app's own page in the sidebar, then the names it has in Music Assistant's repository
  const side = Object.values(hass.panels || {}).flatMap(x => [x.config?.addon, x.config?.slug, x.url_path]).filter(x => typeof x === "string" && SLUG_RE.test(x));
  for (const slug of new Set([...side, REPO, `${REPO}_beta`, `${REPO}_nightly`])) {
    try { const info = await infoOf(hass, slug); if (info?.ingress_url && (!info.state || info.state === "started")) return { slug, info }; } catch { /* not this one */ }
  }
  shut = Date.now(); throw new Error("no way to the Music Assistant add-on");
}
async function newSession(hass, slug) {
  const r = await call(hass, "session", { slug }, ["/ingress/session", "post"]);
  session = r.session;
  document.cookie = `ingress_session=${session};path=/api/hassio_ingress/;SameSite=Strict${location.protocol === "https:" ? ";Secure" : ""}`;
  clearInterval(keep);
  keep = setInterval(async () => {   // it lapses after a few minutes without this
    try { await call(hass, "validate_session", { session }, ["/ingress/validate_session", "post", { session }]); }
    catch { try { await newSession(hass, slug); } catch { /* the next connection or picture tries again */ } }
  }, 60000);
}
/** the address of the app's ingress, with a session for it */
export function ingressBase(hass) {
  if (!base) base = (async () => {
    const { slug, info } = await find(hass); if (!info.ingress_url) throw new Error("no ingress");
    try { await newSession(hass, slug); } catch (e) { if (!hass.user?.is_admin) shut = Date.now(); throw e; }
    return info.ingress_url;
  })().catch(e => { base = null; throw e; });
  return base;
}
/** a connection dropped: the session may have lapsed, so the next one starts with a new one */
export const ingressLost = () => { base = null; };

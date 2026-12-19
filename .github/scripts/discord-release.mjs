// Posts a GitHub release on Discord (.github/workflows/discord.yml). Try it without posting:
//   DRY=1 TAG=v3.2.0-beta.12 REPO=damianeickhoff/HaCasa node .github/scripts/discord-release.mjs
const { REPO, TAG, TEST, DRY, GH_TOKEN, ROLE, WEBHOOK_BETA, WEBHOOK_STABLE, WEBHOOK_TEST } = process.env;
const MAX = 3500;   // Discord takes 4096 characters in an embed; the link to the rest has to fit too

/** GitHub's markdown as Discord shows it: no pictures or HTML, issue numbers as links */
export const toDiscord = (md, repo) => md.replace(/\r/g, "")
  .replace(/<!--[\s\S]*?-->/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/<\/?[a-z][^>]*>/gi, "")
  .replace(/(^|[\s(])#(\d+)\b/g, `$1[#$2](https://github.com/${repo}/issues/$2)`)
  .replace(/^#{4,} +(.*)$/gm, "**$1**").replace(/\n{3,}/g, "\n\n").trim();
/** cut at the end of a paragraph or a line, never halfway a sentence or a link */
export function shorten(text, url, max = MAX) {
  if (text.length <= max) return text;
  let out = "";
  for (const line of text.split("\n")) { if (out.length + line.length + 1 > max) break; out += line + "\n"; }
  out = out.replace(/(\n\s*(#{1,3} .*|\*\*[^*\n]+\*\*)?\s*)+$/, "");   // no heading left alone at the end
  return `${out || text.slice(0, max).replace(/\s+\S*$/, "") + " …"}\n\n**[Read more on GitHub](${url})**`;
}
export function message(rel, repo, role) {
  const beta = rel.prerelease;
  return {
    username: "HaCasa releases",
    content: beta ? "🧪 **New beta**" : `${role ? `<@&${role}> ` : ""}🎉 **New release**`,
    allowed_mentions: { parse: [], roles: !beta && role ? [role] : [] },   // nothing in the notes can ping anyone
    embeds: [{ title: (rel.name || rel.tag_name).slice(0, 250), url: rel.html_url, description: shorten(toDiscord(rel.body || "", repo), rel.html_url), color: beta ? 0xe0a458 : 0xf0937a, footer: { text: beta ? "Beta, for testers" : "Stable release" }, timestamp: rel.published_at }],
  };
}

async function main() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${encodeURIComponent(TAG)}`, { headers: { accept: "application/vnd.github+json", ...(GH_TOKEN ? { authorization: `Bearer ${GH_TOKEN}` } : {}) } });
  if (!r.ok) throw new Error(`release ${TAG} not found (${r.status})`);
  const role = /^\d{15,22}$/.test((ROLE || "").trim()) ? ROLE.trim() : ""; if (ROLE && !role) console.log("::warning::DISCORD_RELEASE_ROLE is not a role id (a long number), so nobody is pinged");
  const rel = await r.json(), msg = message(rel, REPO, TEST ? "" : role);   // a test never pings
  if (DRY) return console.log(JSON.stringify(msg, null, 2));
  const name = TEST ? "DISCORD_WEBHOOK_TEST" : rel.prerelease ? "DISCORD_WEBHOOK_BETA" : "DISCORD_WEBHOOK_STABLE", hook = TEST ? WEBHOOK_TEST : rel.prerelease ? WEBHOOK_BETA : WEBHOOK_STABLE;
  if (!hook) throw new Error(`the repository secret ${name} is not set`);
  for (let i = 0; i < 4; i++) {
    const res = await fetch(hook + "?wait=true", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(msg) });
    if (res.ok) return console.log(`${TAG} posted (${name})`);
    const text = await res.text();
    if (res.status !== 429) throw new Error(`Discord said ${res.status}: ${text.slice(0, 300)}`);   // no second try: it might have been posted
    await new Promise(ok => setTimeout(ok, 1000 * (Number(res.headers.get("retry-after")) || 5)));
  }
  throw new Error("Discord kept saying it is too busy");
}
if (process.env.TAG) main().catch(e => { console.error("::error::" + e.message); process.exitCode = 1; });

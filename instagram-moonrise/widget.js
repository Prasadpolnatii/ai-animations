// Called to Serve on Instagram: a moon that climbs above the horizon as the follower count nears its next round number.
// The sky holds the count, the ground holds the newest reels with their views, likes and comments. Read through the Composio connector.
const NAME = "Called to Serve", NOUN = "followers", M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
// Night: indigo sky, two flat rings of light, a pale moon, dark earth. Each pair is [day, night].
const K = {
  ground: P("#2E2C86", "#1B1A52"), ring: P("#423FA0", "#2B2A6E"), ring2: P("#6A63CC", "#4A45A0"), sun: P("#F6EEFF", "#F6EEFF"), dim: P("#D6CAF0", "#D6CAF0"), rim: P("#6A63CC", "#4A45A0"), gold: P("#FFD98A", "#FFD98A"),
  earth: P("#100E38", "#0A0924"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#DAD8FA", "#C9C7EE"), box: P("#1D1B60", "#2B2A6E"), low: P("#BDBAE6", "#B2AFDD"), onSun: P("#100E38", "#100E38"),
};

// THE CONNECTOR. One Composio call reads the profile's counters and the newest posts of the signed-in account, with each post's views.
const TOOL = "COMPOSIO_MULTI_EXECUTE_TOOL";
const ASK = { tools: [
  { tool_slug: "INSTAGRAM_GET_USER_INFO", arguments: { ig_user_id: "me", fields: "username,name,followers_count,media_count" } },
  { tool_slug: "INSTAGRAM_GET_IG_USER_MEDIA", arguments: { ig_user_id: "me", limit: 6, fields: "id,caption,media_product_type,permalink,timestamp,like_count,comments_count,insights.metric(views)" } },
], sync_response_to_workbench: false };
const seen = r => { if (!r.text) return r.data; try { return JSON.parse(r.text); } catch { return JSON.parse('[' + r.text.replace(/}\n{/g, '},{') + ']'); } };
const firstLine = caption => String(caption ?? "").split("\n").map(l => l.replace(/#[^\s#]+/g, "").replace(/\s+/g, " ").trim()).find(l => l) ?? "";
const num = n => (typeof n === "number" ? n : null);
// Takes one reply into the state. A reply of another shape is a failure, never "nothing there".
const apply = (s, out, now) => {
  const list = out?.data?.results ?? out?.results;
  if (!Array.isArray(list)) throw new Error("unexpected reply");
  const pick = slug => list.find(x => x?.tool_slug === slug)?.response;
  const u = pick("INSTAGRAM_GET_USER_INFO"), m = pick("INSTAGRAM_GET_IG_USER_MEDIA"), n = u?.data?.followers_count;
  if (!u?.successful || typeof n !== "number" || n < 0) throw new Error("no follower count");
  s.count = n; s.seen = now;
  const items = m?.successful ? m.data?.data : null;
  if (Array.isArray(items)) s.videos = items.slice(0, 6).map((p, i) => ({ id: String(p?.id ?? i), title: firstLine(p?.caption).slice(0, 200) || "Reel",
    views: num(p?.insights?.data?.find(x => x?.name === "views")?.values?.[0]?.value), likes: num(p?.like_count), comments: num(p?.comments_count),
    url: typeof p?.permalink === "string" && p.permalink.startsWith("https://www.instagram.com/") ? p.permalink : null }));
};
// A tap's call, by the rule of the second tap: some connectors answer the first tap with a request to tap again.
const pull = async ctx => { const s = ctx.state;
  try { const r = await connector.call(TOOL, ASK);
    if (!r.text && r.data == null) return;   // the phone's own check sends nothing
    apply(s, seen(r), ctx.now);
    if (s.twoTaps === TOOL && !s.armed) s.byTap = s.twoTaps = false;
    s.armed = null;
  } catch (e) {
    if (e.confirm) { s.byTap = true; s.twoTaps = TOOL; s.armed = { id: "pull", until: ctx.now + 20000 }; return; }
    if (e.declined) return;
    throw e;
  } };

// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const wide = (text, size) => [...String(text)].reduce((w, c) => w + (/[ .,:;'’!|()ijlt]/.test(c) ? 0.32 : /[mwMW]/.test(c) ? 0.88 : /[A-Z0-9]/.test(c) ? 0.66 : c > '⹿' ? 1.2 : 0.57), 0) * size;   // about how wide a text is
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const round = (x, y, r, color) => d => d.drawCircle({ color, radius: r, center: Offset(x, y) });
const disc = (icon, says, onClick, fill, ink) => FilledIconButton(M.size(32), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

// NUMBERS
const NF = new Map(), nf = (locale, o) => { const k = locale + JSON.stringify(o); if (!NF.has(k)) NF.set(k, new Intl.NumberFormat(locale, o)); return NF.get(k); };
const short = (n, l) => (n < 10000 ? nf(l, {}) : nf(l, { notation: "compact", maximumSignificantDigits: 4 })).format(n);
const brief = (n, l) => nf(l, { notation: "compact", maximumSignificantDigits: 3 }).format(n);
// The climb: from the last round number to the next one. 638 is 38 of the 100 steps from 600 to 700.
const climb = n => { const step = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(n, 1)))), from = Math.floor(n / step) * step; return { goal: from + step, left: from + step - n, share: (n - from) / step }; };
const RT = new Map(), ago = (ms, now, l) => {
  if (!RT.has(l)) RT.set(l, new Intl.RelativeTimeFormat(l, { numeric: "auto", style: "short" }));
  const h = Math.max(0, now - ms) / 3600000, rt = RT.get(l);
  return h < 24 ? rt.format(-Math.round(h), "hour") : rt.format(-Math.round(h / 24), "day");
};
// The account's mark, after its own picture: a white cross on a deep blue disc. (A widget that reads a connector shows no pictures, so it is drawn.)
const badge = s => Canvas(M.size(s), { viewport: [48, 48] }, d => {
  d.drawCircle({ color: "#0A1838", radius: 24, center: Offset(24, 24) });
  d.drawCircle({ color: "#5B8DEF", radius: 14, center: Offset(24, 24), alpha: 0.4 });
  d.drawRoundRect({ color: "#FFFFFF", topLeft: Offset(21.5, 9), size: Size(5, 30), cornerRadius: CornerRadius(1.5) });
  d.drawRoundRect({ color: "#FFFFFF", topLeft: Offset(13, 17), size: Size(22, 5), cornerRadius: CornerRadius(1.5) });
});

// A long title's first sentence, or what stands before its bar, bracket or colon.
const lead = t => { const part = t.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]+\s*$/u, "").split(/(?<=[?!.])\s|\s[|(–-]|:\s/)[0].trim(); return part.length >= 12 ? part : t; };

// THE SKY. One canvas behind everything: two rings, the moon with its seas, then the earth over its foot. x0: where the words end. y0: the top of the free sky. hy: the horizon.
const sky = (W, H, hy, x0, y0, x1, share, words, split) => {
  const R = Math.max(14, Math.min((hy - y0) / 1.7, (x1 - x0) / 2)), r = R / 1.45, bow = Math.min(14, W * 0.03);
  const cx = Math.min((x0 + x1) / 2, x1 - R), low = hy + r * 0.25, cy = low - Math.min(Math.max(low - y0 - R, 0), r * 2.6) * share;   // the same climb in every size
  return Canvas(M.size(W, H).semantics({ contentDescription: words }), d => paint(d, [
    round(cx, cy, R, K.ring), round(cx, cy, (R + r) / 2, K.ring2), round(cx, cy, r, K.sun), round(cx - r * 0.34, cy - r * 0.3, r * 0.24, K.dim), round(cx + r * 0.36, cy - r * 0.02, r * 0.16, K.dim), round(cx + r * 0.02, cy - r * 0.62, r * 0.1, K.dim),
    // split: in a wide widget the earth rises as a cliff at the end, and the reels stand on it.
    d => { const hill = (y, x) => Path(split ? `M0 ${y + 4} Q${x * 0.4} ${y - 8} ${x - 30} ${y} Q${x} ${y + 2} ${x} ${y - 30} L${x} 0 L${W} 0 L${W} ${H} L0 ${H} Z` : `M0 ${y + bow} Q${W / 2} ${y - bow} ${W} ${y + bow} L${W} ${H} L0 ${H} Z`);
      d.drawPath({ path: hill(hy, split), color: K.rim }); d.drawPath({ path: hill(hy + 4, split + 4), color: K.earth }); },
  ]));
};

widget = {
  initialState: { count: null, seen: null, videos: [], byTap: false, twoTaps: false, armed: null },
  refreshMinutes: 5,
  async load(ctx) {
    const s = ctx.state;
    if (s.byTap) return;   // this connector runs only at a tap: the reload button reads it
    let r;
    try { r = await connector.call(TOOL, ASK); } catch (e) { if (String(e?.message).includes("changes things")) { s.byTap = true; return; } throw e; }
    apply(s, seen(r), ctx.now);
  },
  timeline(ctx) { const a = ctx.state.armed; return a && a.until > ctx.now ? [{ at: a.until, state: { armed: null } }] : []; },
  actions: { pull },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, E = edge(ctx), L = ctx.locale, f = ctx.size, S = Math.min(ctx.fontScale, 1.3), split = f === "wide" && H >= 160 && W >= 330 ? Math.round(W * 0.48) : 0, room = split ? split - E - 8 : W - 2 * E;
    const has = typeof s.count === "number", way = climb(has ? s.count : 0), flat = f === "wide" && H < 160, small = f === "small", tall = f === "tall";
    const key = !split, again = disc("arrowClockwise", s.byTap ? "Load" : "Refresh", action("pull"), has ? K.box : K.gold, has ? K.ink : K.onSun);
    const armed = s.armed && s.armed.until > ctx.now, old = s.seen && ctx.now - s.seen > 3600000 ? ago(s.seen, ctx.now, L) : null;

    // WORDS of the sky: the name with the account's mark, the count, what it counts, and how far the next round number is.
    const pic = room - (key ? 40 : 0) >= 28 + wide(NAME, 13) * S * 1.05, nameW = room - (key ? 40 : 0) - (pic ? 28 : 0), nameL = wide(NAME, 13) * S * 1.05 > nameW ? 2 : 1;
    const nameH = Math.max(key || split ? 32 : 0, nameL * 17 * S);
    const big = armed ? "Tap again" : has ? short(s.count, L) : ctx.loadError ? "No count" : s.byTap ? "Tap reload" : "Counting", top = f === "large" || (tall && H >= 460 && W >= 170) ? 48 : flat || W < 150 ? 28 : 34;
    const digits = has && !armed, size = [48, 34, 28].find(n => n <= top && wide(big, n) * S <= (tall ? room : room * (small || split ? 0.66 : 0.5))) ?? (wide(big, 20) * S <= room ? 20 : 15), tallest = Math.max(size, top);   // the horizon stays where it is while the words change
    const noun = small && W < 150 ? "followers" : NOUN, goal = old ? old : way.left + " to " + short(way.goal, L);
    const name = Row(M.width(room).height(nameH), { verticalAlignment: middle, horizontalArrangement: gap(8) },
      pic ? badge(20) : null, say(NAME, 13, Bold, K.ink, M.weight(1), { maxLines: 2 }), key ? again : null);
    const count = say(big, size, Bold, K.ink, flat ? M : M.height(tallest * 1.2 * S).wrapContentHeight(), { fontFeatureSettings: "tnum" });
    
    const x0 = E + (flat ? wide(big, size) + wide(noun, 13) + 8 : Math.max(wide(big, size), wide(noun, 13))) * S + 8;
    const words = has ? "The moon has climbed " + Math.round(way.share * 100) + " percent of the way to " + way.goal : "The moon waits at the horizon";

    // A row of the ground: a reel's caption, whole or by its first sentence, over its views, likes and comments. Likes give way first where it is narrow.
    const stat = (icon, n, word) => Row({ horizontalArrangement: gap(4), verticalAlignment: middle }, Icon(icon, M.size(20), { tint: K.low, contentDescription: word }), say(brief(n, L), 13, SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }));
    const stats = (x, w) => { let all = [["eye", x.views, "views"], ["heart", x.likes, "likes"], ["chat", x.comments, "comments"]].filter(a => a[1] != null);
      const need = () => all.reduce((t, a) => t + 24 + wide(brief(a[1], L), 13) * S + 10, -10);
      for (const drop of ["likes", "comments"]) if (need() > w) all = all.filter(a => a[2] !== drop);
      return Row({ horizontalArrangement: gap(10), verticalAlignment: middle }, all.map(a => stat(...a))); };
    const lines = (text, w) => { let n = 1, x = 0; for (const word of text.split(" ")) { const len = wide(word, 13) * S; if (x && x + len > w) { n++; x = 0; } x += len + 4.2 * S; } return n; };
    // Each reel's own small moon: the more views, the larger. The newest is the bright one.
    const best = Math.max(1, ...s.videos.map(x => x.views ?? 0));
    const moon = x => Canvas(M.size(40).semantics({ contentDescription: "Size by views" }), d => paint(d, [round(20, 20, 20, K.box), round(20, 20, 5 + 13 * Math.sqrt((x.views ?? 0) / best), x === s.videos[0] ? K.sun : K.ring2)]));
    const row = (x, h, m) => { const full = split ? W - split - 16 - E : room, art = full >= 270 && h >= 54, w = full - (art ? 52 : 0), under = h >= 57 * S, fit = Math.max(1, Math.floor((h - (under ? 24 * S : 0)) / (17 * S))), title = lines(x.title, w) <= (h < 70 * S ? 1 : fit) ? x.title : lead(x.title);
      const bare = flat || lines(title, w) > fit && (!under || fit < 2);   // no room for a title: its numbers alone
      return Row(m.clickable(openUrl(x.url)).semantics(bare ? { contentDescription: x.title } : {}), { verticalAlignment: middle, horizontalArrangement: gap(12) },
        art ? moon(x) : null,
        Column(M.weight(1), { verticalArrangement: gap(4) }, bare ? null : say(title, 13, SemiBold, K.ink, M, { maxLines: fit }), under || bare ? stats(x, w) : null)); };

    // The horizon: where the sky's words end, and the ground begins. pitch: the least height of a row.
    const headH = (4 + tallest * 1.2 + 17) * S, pitch = (split ? 68 : tall ? 70 : 60) * S, big3 = H >= 340, extra = split || (big3 && !small) ? 20 * S : 0;
    const hy = Math.round(flat ? H - 48 : split ? H - 34 : small ? Math.max(E - 6 + nameH + headH - 4, H - 100 * S) : f === "wide" ? Math.max(E - 8 + nameH + headH, H * 0.52)
      : tall ? Math.max(E + nameH + headH + extra + (W >= 165 ? 8 : 42), Math.min(H * 0.55, H - 26 - 3 * pitch)) : Math.max(E + nameH + headH + extra, H * 0.36));
    const y0 = small || split ? E - 6 + (key ? 34 : nameH + 4) : tall ? E + (W >= 165 ? 36 : nameH + headH + extra + 2) : 8, bow = Math.min(14, W * 0.03);
    const paper = sky(W, H, hy, tall && W < 165 ? E : x0, y0, small ? W - 8 : split ? split - 8 : tall ? (W >= 165 ? W - 8 : W - E) : W - E - 40, has ? way.share : 0, words, split);
    const root = (...nodes) => MaterialTheme({ colorScheme: { primary: K.gold, onPrimary: K.onSun } }, Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), paper, nodes)));
    const from = split ? 48 : flat ? hy + 6 : Math.round(hy + (small || !big3 ? 4 : 5) + bow * 0.6), foot = split ? 10 : flat || small ? 8 : 10, listH = H - from - foot, k = Math.max(1, Math.floor(listH / pitch));
    const ground = Box(M.absoluteOffset(split, from).size(W - split, listH).padding({ start: split ? 16 : E, end: E }), { contentAlignment: Alignment.CenterStart },
      s.videos.length ? LazyColumn(M.fillMaxSize(), items(s.videos, { key: x => x.id }, x => row(x, listH / k - (flat ? 0 : 2), M.fillMaxWidth().fillParentMaxHeight(1 / k)))) : say(ctx.loadError ? "No reels now" : has ? "No reels yet" : "Reels to come", 13, Normal, K.low, M, { maxLines: 2 }));

    if (flat) return root(Row(M.fillMaxWidth().padding({ start: E, top: 8, end: E }), { horizontalArrangement: gap(8), verticalAlignment: middle }, count, say(noun, 13, Normal, K.soft, M.weight(1)), again), ground);
    return root(Column(M.padding({ start: E, top: f === "wide" ? E - 8 : small ? E - 6 : E }), name, Spacer(M.height(small ? 0 : 4)), count, say(noun, 13, Normal, K.soft), extra && has ? say(goal, 13, SemiBold, old ? K.soft : K.gold, M.padding({ top: 4 })) : null), ground,
      split ? Row(M.absoluteOffset(split, 12).width(W - split).padding({ start: 16, end: E - 4 }), { verticalAlignment: middle }, say("Latest reels", 13, Normal, K.low, M.weight(1)), again) : null);
  },
};

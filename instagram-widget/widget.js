// Instagram account: live follower count with its curve and today's gain, and the latest reel's likes and comments, read through the Composio connector. 8 colour themes, changed by a tap.
// MY CHOICE: the theme the widget starts with. 0 Obsidian, 1 Frost, 2 Neon Cyan, 3 Neon Pink, 4 Neon Lime, 5 Neon Violet, 6 Red, 7 Stone. The palette button cycles them.
// The same 8 themes, in the same order, as the YouTube widget: the same number of taps gives both the same colours.
const START = 0;
const NAME = "Called to Serve";   // the name at the top, spelled as on the YouTube widget
const M = Modifier, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const P = (d, n) => ColorProvider(d, n), same = c => P(c, c);
const RIM = P(Color(0x14000000), Color(0x33FFFFFF));   // the glass edge: a faint line, dark by day, light by night
// Glass, after the dark and light glass of the Gemini design: grey glass, a pink accent, a green live dot, a faint rim.
const OBSIDIAN = { ground: "#1C1C1E", box: "#2C2C2E", ink: "#F5F5F7", soft: "#A1A1A6", accent: "#FF6482", live: "#30D158", track: "#3A3A3C" };
const glass = (name, day) => { const n = OBSIDIAN, two = k => P(day[k], n[k]);
  return { name, ground: two("ground"), box: two("box"), ink: two("ink"), soft: two("soft"), muted: two("soft"), accent: two("accent"), onAccent: two("ground"), live: two("live"), track: two("track"), key: two("track"), rim: RIM }; };
// Neon: a near-black ground, a tinted box, one glowing accent that also draws the outlines.
const neon = (name, ground, box, ink, soft, accent, track) => ({ name, neon: true, ground: same(ground), ink: same(ink), soft: same(soft), muted: same(soft), box: same(box), accent: same(accent), onAccent: same(ground), live: same(accent), track: same(track), key: same(track), rim: same(accent) });
const THEMES = [
  glass("Obsidian", OBSIDIAN),
  glass("Frost", { ground: "#F2F2F7", box: "#DEDEE5", ink: "#1D1D1F", soft: "#55555A", accent: "#B00033", live: "#1E7A34", track: "#C7C7CC" }),
  neon("Neon Cyan", "#060B18", "#142845", "#EAFBFF", "#A7BFDA", "#22E5FF", "#1E3350"),
  neon("Neon Pink", "#12061A", "#30164A", "#FFEAF8", "#D9B3D2", "#FF4FD0", "#43205E"),
  neon("Neon Lime", "#07140A", "#143320", "#F0FFE8", "#B2D1A9", "#B6FF2E", "#1E4126"),
  neon("Neon Violet", "#0C0820", "#231A56", "#F0EAFF", "#BDB3E3", "#B890FF", "#34276B"),
  { name: "Red", ground: P("#CC0000", "#6B0A0A"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#FFE6E6", "#F3D2D2"), muted: P("#FFE6E6", "#F3D2D2"), box: P("#A30000", "#4A0707"), accent: P("#FFFFFF", "#FFFFFF"), onAccent: P("#CC0000", "#6B0A0A"), live: P("#FFFFFF", "#FFFFFF"), track: P("#E25555", "#8E2A2A") },
  { name: "Stone", ground: P("#EEEFEA", "#252722"), ink: P("#171815", "#F3F4F0"), soft: P("#585955", "#BBBCB8"), muted: P("#6B6C68", "#A3A4A0"), box: P("#FFFFFF", "#393A36"), accent: P("#0B6B4B", "#8FE0BC"), onAccent: P("#EEEFEA", "#252722"), live: P("#0B6B4B", "#8FE0BC"), track: P("#C9CAC6", "#484A45") },
];

// THE CONNECTOR. One Composio call reads the profile's counters and the newest posts of the signed-in account.
const TOOL = "COMPOSIO_MULTI_EXECUTE_TOOL";
const ASK = { tools: [
  { tool_slug: "INSTAGRAM_GET_USER_INFO", arguments: { ig_user_id: "me", fields: "username,name,followers_count,media_count" } },
  { tool_slug: "INSTAGRAM_GET_IG_USER_MEDIA", arguments: { ig_user_id: "me", limit: 3, fields: "id,caption,media_product_type,permalink,timestamp,like_count,comments_count" } },
], sync_response_to_workbench: false };
const seen = r => { if (!r.text) return r.data; try { return JSON.parse(r.text); } catch { return JSON.parse('[' + r.text.replace(/}\n{/g, '},{') + ']'); } };
const firstLine = caption => String(caption ?? "").split("\n").map(l => l.replace(/#[^\s#]+/g, "").replace(/\s+/g, " ").trim()).find(l => l) ?? "";
const when = t => Date.parse(String(t ?? "").replace(/([+-]\d\d)(\d\d)$/, "$1:$2")) || null;
// Takes one reply into the state. A reply of another shape is a failure, never "nothing there".
const apply = (s, out, now) => {
  const list = out?.data?.results ?? out?.results;
  if (!Array.isArray(list)) throw new Error("unexpected reply");
  const pick = slug => list.find(x => x?.tool_slug === slug)?.response;
  const u = pick("INSTAGRAM_GET_USER_INFO"), m = pick("INSTAGRAM_GET_IG_USER_MEDIA"), n = u?.data?.followers_count;
  if (!u?.successful || typeof n !== "number" || n < 0) throw new Error("no follower count");
  s.count = n; s.seen = now; s.posts = typeof u.data.media_count === "number" ? u.data.media_count : s.posts;
  s.name = String(u.data.name || u.data.username || "").slice(0, 60);
  const last = s.history[s.history.length - 1];
  if (!last || now - last[0] >= 240000) s.history.push([now, n]); else last[1] = n;
  s.history = s.history.filter(p => now - p[0] <= 26 * 3600000).slice(-300);
  const items = m?.successful ? m.data?.data : null;
  if (Array.isArray(items)) { const p = items[0];
    s.latest = !p ? null : { id: String(p.id ?? ""), title: firstLine(p.caption).slice(0, 300), at: when(p.timestamp), reel: p.media_product_type === "REELS",
      likes: typeof p.like_count === "number" ? p.like_count : null, comments: typeof p.comments_count === "number" ? p.comments_count : null,
      url: typeof p.permalink === "string" && p.permalink.startsWith("https://www.instagram.com/") ? p.permalink : null }; }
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
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '⹿' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const disc = (icon, says, onClick, fill, ink, m = M, size = 40) => FilledIconButton(m.size(size), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
// The channel's mark, after its own picture: a white cross that glows on a deep blue disc, ringed in the theme's rim.
const crest = (K, s) => Canvas(M.size(s), { viewport: [48, 48] }, d => {
  d.drawCircle({ color: "#0A1838", radius: 24, center: Offset(24, 24) });
  d.drawCircle({ color: "#5B8DEF", radius: 15, center: Offset(24, 24), alpha: 0.22 });
  d.drawCircle({ color: "#8DB4FF", radius: 9, center: Offset(24, 24), alpha: 0.35 });
  d.drawRoundRect({ color: "#FFFFFF", topLeft: Offset(21.5, 9), size: Size(5, 30), cornerRadius: CornerRadius(1.5) });
  d.drawRoundRect({ color: "#FFFFFF", topLeft: Offset(13, 17), size: Size(22, 5), cornerRadius: CornerRadius(1.5) });
  d.drawCircle({ color: K.rim ?? K.track, radius: 23.25, center: Offset(24, 24), style: Stroke({ width: K.neon ? 2 : 1.5 }) });
});
// The live mark: a dot in the live colour before its words, a muted one when the count is old.
const dot = c => Box(M.size(8).clip(CircleShape).background(c));

// DATES
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (at, zone) => {
  const date = new Date(at ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};

// NUMBERS
const NF = new Map(), nf = (locale, o) => { const k = locale + JSON.stringify(o); if (!NF.has(k)) NF.set(k, new Intl.NumberFormat(locale, o)); return NF.get(k); };
const short = (n, l) => nf(l, { notation: "compact", maximumSignificantDigits: 4 }).format(n);
const full = (n, l) => nf(l, {}).format(n);
const RT = new Map(), ago = (ms, now, l) => {
  if (!RT.has(l)) RT.set(l, new Intl.RelativeTimeFormat(l, { numeric: "auto", style: "short" }));
  const m = Math.max(0, (now - ms) / 60000), rt = RT.get(l);
  return m < 60 ? rt.format(-Math.round(m), "minute") : m < 1440 ? rt.format(-Math.round(m / 60), "hour") : rt.format(-Math.round(m / 1440), "day");
};

widget = {
  initialState: { name: "", count: null, posts: null, seen: null, history: [], latest: null, skin: START, byTap: false, twoTaps: false, armed: null },
  refreshMinutes: 5,
  leftOut: { small: ["pull", "theme"] },   // small refreshes by itself; in tap-to-load mode it shows the Load button
  async load(ctx) {
    const s = ctx.state;
    if (s.byTap) return;   // this connector runs only at a tap: the Load button reads it
    let r;
    try { r = await connector.call(TOOL, ASK); } catch (e) { if (String(e?.message).includes("changes things")) { s.byTap = true; return; } throw e; }
    apply(s, seen(r), ctx.now);
  },
  timeline(ctx) { const a = ctx.state.armed; return a && a.until > ctx.now ? [{ at: a.until, state: { armed: null } }] : []; },
  actions: {
    pull,
    theme(ctx) { ctx.state.skin = ((ctx.state.skin ?? START) + 1) % THEMES.length; },
  },
  render(ctx) {
    const s = ctx.state, E = edge(ctx), W = ctx.width, f = ctx.size, L = ctx.locale, small = f === "small";
    const armed = s.armed && s.armed.until > ctx.now, H = ctx.height, flat = W >= 250 && (H < 190 || f === "wide" && (W - 2 * edge(ctx) - 16) / 2 - 28 < 120);   // one row: low cells, and wide cells too narrow for two columns
    const skin = (s.skin ?? START) % THEMES.length, K = THEMES[skin], nextName = THEMES[(skin + 1) % THEMES.length].name, glyph = K.neon ? K.accent : K.ink;
    const has = typeof s.count === "number", v = s.latest, url = v?.url ?? null, title = NAME;   // written as on the YouTube widget, not as the account spells it
    const today = dayOf(ctx.now, ctx.timeZone), todays = s.history.filter(p => dayOf(p[0], ctx.timeZone) === today);
    const gain = todays.length > 1 ? todays[todays.length - 1][1] - todays[0][1] : null;
    const gainText = gain == null ? "Live" : (gain >= 0 ? "+" : "−") + short(Math.abs(gain), L) + " today";
    const stale = s.seen && ctx.now - s.seen > 2 * 5 * 60000 * 6 ? ago(s.seen, ctx.now, L) : null;
    const curveOk = s.history.length >= 3;
    // Tap-to-load mode: the Load button, at a fixed place at the foot, in the same dark key colour as the round buttons. It says "Tap again" while the connector waits for a second tap.
    const loadBtn = m => Button(m.height(40), { onClick: action("pull"), contentPadding: PaddingValues({ horizontal: 8 }), colors: ButtonDefaults.buttonColors({ containerColor: K.key ?? K.box, contentColor: K.neon ? K.accent : K.ink }) },
      Text(armed ? "Tap again" : "Load", { fontSize: 15, fontWeight: SemiBold, letterSpacing: 0, maxLines: 1 }));
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
    const slim = W - 2 * E < 150, ds = slim ? 32 : 36, keyFill = K.key ?? K.box;
    const refresh = s.byTap ? null : disc("arrowClockwise", "Refresh", action("pull"), keyFill, glyph, M, ds);
    const swatch = (size = ds) => disc("palette", K.name + " colours, change to " + nextName, action("theme"), keyFill, glyph, M, size);
    const tight = W - 2 * E - 2 * ds - 16 < 180, roomy = f === "tall" && slim && W - 2 * E >= 136;
    const top = Row(M.fillMaxWidth().heightIn({ min: ds }), { verticalAlignment: middle, horizontalArrangement: gap(8) },
      say(title, slim || tight ? 13 : 15, Normal, K.soft, M.weight(1), { maxLines: slim || tight ? 2 : 1 }), slim && !roomy ? null : swatch(), refresh);
    const big = (room, most = 34) => has ? hero(K, short(s.count, L), room, M, most) : say(ctx.loadError ? "No count" : s.byTap ? "Tap Load" : "Counting…", 20, SemiBold, K.ink, M, { maxLines: 2 });
    const headline = (room, mark, most = 34) => slim && !small && !roomy ? Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), big(room - 40, most)), swatch())
      : has && room - mark - 12 >= 70 ? Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(12) }, Box(M.weight(1), big(room - mark - 12, most)), crest(K, mark)) : big(room, most);
    const noun = room => say(has && room >= 230 && s.count >= 10000 ? full(s.count, L) + " followers" : "followers", 15, Normal, K.soft, M, { fontFeatureSettings: "tnum" });
    const lift = (m = M) => Row(m, { horizontalArrangement: gap(6), verticalAlignment: middle }, dot(stale ? K.muted : K.live), say(stale || gainText, 15, Medium, stale ? K.muted : K.accent));
    const facts = room => !has ? null
      : room >= 260 ? Row({ horizontalArrangement: gap(8), verticalAlignment: middle }, noun(room - 120), lift())
      : Column({ verticalArrangement: gap(4) }, noun(room), lift());
    // The curve. Neon themes lay a wide soft copy of the line under the sharp one, so it glows like a tube.
    const trace = (m, o) => Chart(m, { type: "line", data: s.history.map(p => p[1]), color: K.accent, xAxis: false, yAxis: false, smooth: true, ...o });
    const curve = m => K.neon
      ? Box(m, trace(M.fillMaxSize().alpha(0.22), { lineWidth: 9, mark: { at: -1, dot: 22 } }), trace(M.fillMaxSize(), { lineWidth: 2.5, fill: { from: 0.18, to: 0 }, mark: { at: -1, dot: 10 } }))
      : trace(m, { lineWidth: 2.5, fill: { from: 0.3, to: 0 }, mark: { at: -1, dot: 10 } });
    // The latest post: its first caption line, then likes and comments.
    const stat = (icon, n, word, size, words) => Row({ horizontalArrangement: gap(4), verticalAlignment: middle },
      Icon(icon, M.size(20), { tint: K.soft, contentDescription: words ? null : word }),
      say(n == null ? "–" : short(n, L) + (words ? " " + word : ""), size, Medium, K.ink, M, { fontFeatureSettings: "tnum" }));
    const stats = (size, room) => !v ? null : room >= 150
      ? Row({ horizontalArrangement: gap(room >= 280 ? 16 : 10), verticalAlignment: middle }, stat("heart", v.likes, "likes", size, room >= 300), stat("chat", v.comments, "comments", size, room >= 300))
      : Column({ verticalArrangement: gap(4) }, stat("heart", v.likes, "likes", size, false), stat("chat", v.comments, "comments", size, false));
    const statsH = (size, room = 999) => !v ? 0 : room >= 150 ? size * 1.4 : size * 2.8 + 4;
    const need = (t, size, room) => Math.ceil([...t].length * 0.57 * size / (room * 0.94)) + 1;   // lines a title needs, with a spare one for wrapping
    const kind = v?.reel ? "reel" : "post";
    const head = (size, room) => say(v && v.at && room >= 150 ? "Latest " + kind + " · " + ago(v.at, ctx.now, L) : room >= 100 ? "Latest " + kind : "Latest", size, Medium, K.accent);
    // Tiles: a value large, its word under it.
    const ALL = v ? [[v.likes, "likes"], [v.comments, "comments"]] : [];
    const STEP = { 28: 20, 20: 17, 17: 15, 15: 13, 13: 13 };
    const tile = ([n, word], vs) => Column({ verticalArrangement: gap(4) }, say(n == null ? "–" : short(n, L), vs, SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }), say(word, STEP[vs], Normal, K.soft));
    const fitSize = w => [17, 15].find(s => 3.7 * s <= w * 0.9 && 4.6 * STEP[s] <= w * 0.9) ?? 13;
    const tileH = vs => (vs * 1.2 + 4 + STEP[vs] * 1.2) * Math.min(ctx.fontScale, 1.3);
    const rowOf = (list, room) => { const w = (room - 12 * (list.length - 1)) / list.length; if (w < 80) return null; const vs = fitSize(w); return Row(M.fillMaxWidth(), { horizontalArrangement: gap(12) }, list.map(t => Box(M.weight(1), tile(t, vs)))); };
    const stackOf = (list, vs) => Column({ verticalArrangement: gap(10) }, list.map(t => tile(t, vs)));
    // The post card: a box with a rim, faint on glass, glowing on neon. A tap opens the post in Instagram.
    const shell = m => { const b = m.clip(RoundedCornerShape(16)).background(K.box); return K.rim ? b.border(K.neon ? 1.5 : 1, K.rim, RoundedCornerShape(16)) : b; };
    const card = (m, room, most, block, size = room < 120 ? 13 : 15, tight = false, grow = true) => { const n = v?.title ? need(v.title, size, room) : 99, named = v?.title && n <= most;
      return Column(shell(m).clickable(openUrl(url)).padding({ horizontal: 14, vertical: tight ? 8 : 12 }), { verticalArrangement: gap(tight ? 4 : 6) },
        tight && v ? null : head(13, room), named ? say(v.title, size, SemiBold, K.ink, M, { maxLines: n }) : v ? null : say(has ? "No posts yet" : "Waiting", size, SemiBold, K.ink),
        grow ? Spacer(M.weight(1)) : Spacer(M.height(4)), block ?? stats(size, room)); };
    const lines = (h, size) => Math.max(0, Math.floor(h / (size * 1.3 * Math.min(ctx.fontScale, 1.3))));

    if (s.byTap) { const room = W - 2 * E;
      if (H < 190 && W >= 250) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 8 }), { verticalAlignment: middle, horizontalArrangement: gap(12) },
        Column(M.weight(1), say(title, 13, Normal, K.soft, M, { maxLines: 2 }), big(room - 96 - 12, 28)),
        Column({ verticalArrangement: gap(8), horizontalAlignment: Alignment.End }, swatch(32), loadBtn(M.width(96)))));
      const used = (small ? 18 : ds) + 8 + 48 + 8 + 40, withFacts = H - 2 * E - used - 52 >= 0, cardRoom = H - 2 * E - used - (withFacts ? 52 : 0) - 8;
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(8) }, small ? say(title, 13, Normal, K.soft) : top, headline(room, small ? 40 : 48, small ? 28 : 34),
        withFacts ? facts(room) : null, v && cardRoom >= 110 ? card(M.weight(1).fillMaxWidth(), room - 28, Math.min(3, lines(cardRoom - 84, 15)), null) : Spacer(M.weight(1)), loadBtn(M.fillMaxWidth()))); }

    if (small) return root(Column(M.fillMaxSize().clickable(openUrl(url)).padding(E),
      say(title, H < 190 ? 13 : 15, Normal, K.soft, M, { maxLines: H < 150 ? 1 : 2 }), headline(W - 2 * E, H >= 190 ? 40 : 32, 28), has ? say("followers", H < 190 ? 13 : 15, Normal, K.soft) : null, Spacer(M.weight(1)),
      v && H >= 190 ? say("Latest " + kind, 13, Normal, K.soft) : null, v && H >= 190 ? Spacer(M.height(4)) : null, H >= 150 ? stats(13, W - 2 * E) : null));

    if (flat) { const half = (W - 2 * E - 12) / 2;
      return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: H < 130 ? 8 : 12 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
        Column(M.weight(1), { verticalArrangement: gap(2) }, say(title, 13, Normal, K.soft, M, { maxLines: H < 130 ? 1 : 2 }),
          Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), big(half - 40, 28)), swatch(32)), has ? say("followers", 13, Normal, K.soft) : null),
        card(M.weight(1).fillMaxHeight(), half - 28, 0, null, 13, H < 130))); }

    if (f === "wide" && (W - 2 * E - 16) / 2 - 28 >= 120) { const half = (W - 2 * E - 16) / 2, cr = half - 28, blk = v ? rowOf(ALL, cr) : null;
      const cardH = H - 2 * E - 44 - 24 - 13 * 1.4 - 12 - (blk ? tileH(fitSize((cr - 12) / 2)) : statsH(15));
      const chartRoom = H - 2 * E - 36 - 8 - (half - 56 >= 70 ? 48 : 58) - (half >= 260 ? 21 : 39) - 12;   // what the curve gets under the hero and its facts; it shows only with 28 dp or more
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(8) }, top, Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: gap(16) },
        Column(M.weight(1).fillMaxHeight(), { verticalArrangement: gap(4) }, headline(half, 44), facts(half), curveOk && chartRoom >= 28 ? curve(M.weight(1).fillMaxWidth().padding({ top: 4 })) : null),
        card(M.weight(1).fillMaxHeight(), cr, lines(cardH, 15), blk)))); }

    // tall and large: head with the cross mark, then the curve with a compact card, or (before a history) a card of large tiles.
    const room = W - 2 * E, cr = room - 28, mark = 56, headH = 36 + 4 + Math.max(41, mark) + (room >= 260 ? 22 : 44), cardTop = 24 + 13 * 1.4 + 10;
    const free = H - 2 * E - headH - 12 - cardTop, cvs = fitSize(cr);
    const cblk = !v ? null : cr >= 172 ? rowOf(ALL, cr) : free - 8 >= 2 * tileH(cvs) + 10 ? stackOf(ALL, cvs) : null;   // narrow cells stack the two tiles where they fit, else two icon rows
    const cblkH = !cblk ? statsH(15, cr) : cr >= 172 ? tileH(fitSize((cr - 12) / 2)) : 2 * tileH(cvs) + 10;
    if (curveOk && H - 2 * E - headH - cardTop - cblkH - 76 >= 0) {   // the curve needs about 52 dp above the card, else the tiles card below takes the room
      const most = Math.min(4, lines(H - 2 * E - headH - cardTop - cblkH - 76, 15));   // the post's first line gets up to 4 lines; the curve keeps 52 dp or more
      return root(Column(M.fillMaxSize().padding(E), top, Spacer(M.height(4)), headline(room, mark), facts(room),
        curve(M.weight(1).fillMaxWidth().padding({ vertical: 12 })), card(M.fillMaxWidth(), cr, most, cblk, 15, false, false)));
    }
    const most = Math.min(4, lines(free - cblkH - 8, 15));
    return root(Column(M.fillMaxSize().padding(E), top, Spacer(M.height(4)), headline(room, mark), facts(room), Spacer(M.height(12)),
      card(M.weight(1).fillMaxWidth(), cr, most, cblk)));
  },
};

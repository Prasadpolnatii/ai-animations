// Instagram account: live follower count with its curve, and the latest reel's views, likes and comments, read through the Composio connector.
// Built on the YouTube widget's design: the same 9 colour themes, the same hand-drawn rounded figures, the same layouts.
// MY CHOICE: the colour the widget starts with. 0 Wallpaper, 1 Indigo, 2 Blue, 3 Pink, 4 Purple, 5 Mint, 6 Orange, 7 Light, 8 Midnight. The palette button cycles them.
const START = 0;
const NAME = "Called to Serve";   // the name at the top, spelled as on the YouTube widget
const M = Modifier, { Normal, Medium, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const P = (d, n) => ColorProvider(d, n);
// iOS system colours, each with its dark mode twin. A pair is [day, night]. The same list as the YouTube widget.
const skin = (name, ground, box, ink, soft, accent, track) => { const t = v => P(v[0], v[1]);
  return { name, ground: t(ground), box: t(box), ink: t(ink), soft: t(soft), muted: t(soft), accent: t(accent), live: t(accent), track: t(track), key: t(box) }; };
const WHITE = ["#FFFFFF", "#FFFFFF"];
const THEMES = [
  // After the home screen picture: its black ground, the red sweatshirt, the warm brown and the peach skin.
  { ...skin("Wallpaper", ["#050307", "#050307"], ["#2E1B17", "#2E1B17"], ["#FFF6F1", "#FFF6F1"], ["#F0C4AC", "#F0C4AC"], ["#FF4A3D", "#FF4A3D"], ["#553027", "#553027"]), key: P("#C4141B", "#C4141B") },
  skin("Indigo", ["#4B49C4", "#25245E"], ["#38369E", "#37358A"], WHITE, ["#E4E3FF", "#CFCEF5"], WHITE, ["#7F7DDB", "#56549F"]),
  skin("Blue", ["#0062CC", "#0A2F66"], ["#004A99", "#154685"], WHITE, ["#E0EEFF", "#C9DCF7"], WHITE, ["#4C94DE", "#346094"]),
  skin("Pink", ["#C9083F", "#5C0A24"], ["#9E0631", "#801538"], WHITE, ["#FFE3EA", "#F5C9D5"], WHITE, ["#E45F83", "#9A3B59"]),
  skin("Purple", ["#8944AB", "#3F1D52"], ["#6C3388", "#5B2E74"], WHITE, ["#F3E3FB", "#E3CCF0"], WHITE, ["#AF7CC8", "#7A5091"]),
  skin("Mint", ["#66D4CF", "#0C3B39"], ["#A4E7E4", "#155551"], ["#002523", "#E8FFFD"], ["#0B3F3C", "#B7E8E5"], ["#002523", "#66D4CF"], ["#3AA7A2", "#2A716D"]),
  skin("Orange", ["#FF9F0A", "#4A2C00"], ["#FFC266", "#6A4206"], ["#1F1200", "#FFF4E0"], ["#3D2600", "#F2D9AE"], ["#1F1200", "#FFB340"], ["#C77800", "#8C5E17"]),
  skin("Light", ["#FFFFFF", "#1C1C1E"], ["#DEDEE5", "#2C2C2E"], ["#000000", "#FFFFFF"], ["#54545A", "#AEAEB2"], ["#D70015", "#FF6961"], ["#D1D1D6", "#48484A"]),
  skin("Midnight", ["#000000", "#000000"], ["#1C1C1E", "#1C1C1E"], WHITE, ["#AEAEB2", "#AEAEB2"], ["#409CFF", "#409CFF"], ["#3A3A3C", "#3A3A3C"]),
];

// THE CONNECTOR. One Composio call reads the profile's counters and the newest posts of the signed-in account, with each post's views.
const TOOL = "COMPOSIO_MULTI_EXECUTE_TOOL";
const ASK = { tools: [
  { tool_slug: "INSTAGRAM_GET_USER_INFO", arguments: { ig_user_id: "me", fields: "username,name,followers_count,media_count" } },
  { tool_slug: "INSTAGRAM_GET_IG_USER_MEDIA", arguments: { ig_user_id: "me", limit: 3, fields: "id,caption,media_product_type,permalink,timestamp,like_count,comments_count,insights.metric(views)" } },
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
  if (Array.isArray(items)) { const p = items[0], views = p?.insights?.data?.find(x => x?.name === "views")?.values?.[0]?.value;
    s.latest = !p ? null : { id: String(p.id ?? ""), title: firstLine(p.caption).slice(0, 300), at: when(p.timestamp), reel: p.media_product_type === "REELS",
      views: typeof views === "number" ? views : null,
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
const label = (K, text, m = M) => say(text, 15, FontWeight.Bold, K.soft, m);   // the account's name; its mark stands beside the count
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '⹿' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
// The count in heavy rounded figures, drawn by hand as on the YouTube widget: the phone has no such font. Points are x y pairs on a 10 by 10 grid.
const ROUND = {
  0: "M5 0 C8 0 10 2 10 5 C10 8 8 10 5 10 C2 10 0 8 0 5 C0 2 2 0 5 0 Z", 1: "M2 2 L6 0 M6 0 L6 10",
  2: "M0 2.5 C0 -.8 10 -.8 10 2.8 C10 4.5 8 5.8 0 10 M0 10 L10 10", 3: "M.5 1.5 C3 -.8 10 -.2 10 2.6 C10 4.3 8 5 4 5 C8 5 10 6 10 7.5 C10 10.6 3 10.8 .3 8.6",
  4: "M7 0 L0 7 M0 7 L10 7 M7 0 L7 10", 5: "M9 0 L1.5 0 M1.5 0 L1 4.6 C4 3 10 3.3 10 6.7 C10 10.6 3 11 .3 8.8",
  6: "M8.5 .6 C4 -1 0 2 0 6.5 C0 11 10 11.2 10 7 C10 3.5 3 3 .2 5.8", 7: "M0 0 L10 0 M10 0 L3.5 10",
  8: "M5 0 C10.5 0 10.5 4.8 5 4.8 C-.5 4.8 -.5 0 5 0 Z M5 4.8 C11.7 4.8 11.7 10 5 10 C-1.7 10 -1.7 4.8 5 4.8 Z",
  9: "M1.5 9.4 C6 11 10 8 10 3.5 C10 -1 0 -1.2 0 3 C0 6.5 7 7 9.8 4.2",
  ".": "M5 10 L5 10", K: "M0 0 L0 10 M10 0 L0 6 M3.5 4 L10 10", M: "M0 10 L0 0 M0 0 L5 6 M5 6 L10 0 M10 0 L10 10",
};
const hero = (K, value, room, m = M, most = 34) => {
  const chars = [...String(value)];
  if (!chars.every(c => c in ROUND)) return say(value, heroSize(value, room, most), FontWeight.Black, K.ink, m, { maxLines: 2 });
  const wide = c => (c === "." ? 0.22 : c === "M" ? 0.82 : 0.66), units = chars.reduce((t, c) => t + wide(c) + 0.1, -0.1);
  const h = Math.floor(Math.min(most >= 34 ? 40 : 34, room / units)), sw = h * 0.22;
  return Box(m, Canvas(M.size(Math.ceil(units * h), h).semantics({ contentDescription: String(value) }), d => {
    let left = 0;
    for (const c of chars) {
      const w = wide(c) * h;
      const path = ROUND[c].replace(/(-?[\d.]+) (-?[\d.]+)/g, (all, x, y) => (left + sw / 2 + x / 10 * (w - sw)).toFixed(1) + " " + (sw / 2 + y / 10 * (h - sw)).toFixed(1));
      d.drawPath({ path: Path(path), color: K.ink, style: Stroke({ width: sw, cap: StrokeCap.Round }) });
      left += w + h * 0.1;
    }
  }));
};
const disc = (icon, says, onClick, fill, ink, m = M, size = 40) => FilledIconButton(m.size(size), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
// The account's mark, after its own picture: a white cross that glows on a deep blue disc. (A widget that reads a connector shows no pictures, so it is drawn.)
const badge = (K, s, rim) => Canvas(M.size(s), { viewport: [48, 48] }, d => {
  d.drawCircle({ color: "#0A1838", radius: 24, center: Offset(24, 24) });
  d.drawCircle({ color: "#5B8DEF", radius: 15, center: Offset(24, 24), alpha: 0.22 });
  d.drawCircle({ color: "#8DB4FF", radius: 9, center: Offset(24, 24), alpha: 0.35 });
  d.drawRoundRect({ color: "#FFFFFF", topLeft: Offset(21.5, 9), size: Size(5, 30), cornerRadius: CornerRadius(1.5) });
  d.drawRoundRect({ color: "#FFFFFF", topLeft: Offset(13, 17), size: Size(22, 5), cornerRadius: CornerRadius(1.5) });
  if (rim) d.drawCircle({ color: K.track, radius: 23.5, center: Offset(24, 24), style: Stroke({ width: 1 }) });
});
// As on the YouTube widget: the mark ringed while the next update runs. In tap-to-load mode nothing runs by itself, so no ring.
const crest = (K, s, seen) => seen ? Box(M.size(s), { contentAlignment: Alignment.Center },
  CircularProgressIndicator(M.size(s), { during: [seen, seen + 5 * 60000], color: K.accent, trackColor: K.track, strokeWidth: 3 }), badge(K, s - 10, false))
  : badge(K, s, true);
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
  initialState: { name: "", count: null, posts: null, seen: null, history: [], latest: null, tone: START, byTap: false, twoTaps: false, armed: null },
  refreshMinutes: 5,
  leftOut: { small: ["theme"] },   // small keeps the reload button, as on the YouTube widget
  async load(ctx) {
    const s = ctx.state;
    if (s.byTap) return;   // this connector runs only at a tap: the reload or Load button reads it
    let r;
    try { r = await connector.call(TOOL, ASK); } catch (e) { if (String(e?.message).includes("changes things")) { s.byTap = true; return; } throw e; }
    apply(s, seen(r), ctx.now);
  },
  timeline(ctx) { const a = ctx.state.armed; return a && a.until > ctx.now ? [{ at: a.until, state: { armed: null } }] : []; },
  actions: {
    pull,
    theme(ctx) { ctx.state.tone = ((ctx.state.tone ?? START) + 1) % THEMES.length; },
  },
  render(ctx) {
    const s = ctx.state, E = edge(ctx), W = ctx.width, H = ctx.height, f = ctx.size, L = ctx.locale, small = f === "small", flat = W >= 250 && (H < 190 || (H < 240 && (W - 2 * E - 16) / 2 - 28 < 120));
    const armed = s.armed && s.armed.until > ctx.now;
    const tone = (s.tone ?? START) % THEMES.length, K = THEMES[tone], nextName = THEMES[(tone + 1) % THEMES.length].name, glyph = K.ink;
    const has = typeof s.count === "number", v = s.latest, url = v?.url ?? null, title = NAME, kind = v?.reel ? "reel" : "post";
    const today = dayOf(ctx.now, ctx.timeZone), todays = s.history.filter(p => dayOf(p[0], ctx.timeZone) === today);
    const gain = todays.length > 1 ? todays[todays.length - 1][1] - todays[0][1] : null;
    const gainText = gain == null ? "Live" : (gain >= 0 ? "+" : "−") + short(Math.abs(gain), L) + " today";
    const stale = s.seen && ctx.now - s.seen > 2 * 5 * 60000 * 6 ? ago(s.seen, ctx.now, L) : null;
    const curveOk = s.history.length >= 3;
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
    const slim = W - 2 * E < 150, ds = slim ? 32 : 36;
    const keyFill = K.key, keyInk = K.name === "Wallpaper" ? "#FFFFFF" : glyph;
    const pullWord = s.byTap ? "Load" : "Refresh";
    const refresh = (size = ds) => disc("arrowClockwise", pullWord, action("pull"), keyFill, keyInk, M, size);
    const swatch = (size = ds) => disc("palette", K.name + " colours, change to " + nextName, action("theme"), keyFill, keyInk, M, size);
    const tight = W - 2 * E - 2 * ds - 16 < 180, roomy = f === "tall" && slim && W - 2 * E >= 136;   // a roomy tall cell keeps the colour button up top and the mark beside the hero
    const top = (withPull = true) => Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) },
      slim || tight ? say(title, 13, Normal, K.soft, M.weight(1), { maxLines: 2 }) : label(K, title, M.weight(1)), slim && !roomy ? null : swatch(), withPull ? refresh() : null);
    // In tap-to-load mode the reload button loads; it stays where it is, and "Tap again" stands in for the count while the connector waits for a second tap.
    const big = (room, most = 34) => has && !armed ? hero(K, short(s.count, L), room, M, most)
      : say(armed ? "Tap again" : ctx.loadError ? "No count now" : s.byTap ? "Tap reload" : "Counting…", room >= 140 ? 20 : 15, SemiBold, K.ink, M, { maxLines: 2 });
    const ring = s.byTap ? null : s.seen;
    const headline = (room, mark, most = 34) => slim && !small && !roomy && has ? Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), big(room - 40, most)), swatch())
      : has && room - mark - 12 >= 70 ? Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(12) }, Box(M.weight(1), big(room - mark - 12, most)), crest(K, mark, ring)) : big(room, most);
    const noun = room => say(has && room >= 230 && s.count >= 10000 ? full(s.count, L) + " followers" : "followers", 15, Normal, K.soft, M, { fontFeatureSettings: "tnum" });
    const lift = (m = M) => Row(m, { horizontalArrangement: gap(6), verticalAlignment: middle }, dot(stale ? K.muted : K.live), say(stale || gainText, 15, Medium, stale ? K.muted : K.accent));
    const clock = () => Chronometer({ base: s.seen, fontSize: 13, fontWeight: Medium, color: K.soft });
    const age = () => Row({ horizontalArrangement: gap(4), verticalAlignment: middle }, Icon("arrowClockwise", M.size(13), { tint: K.soft, contentDescription: "Time since the last update" }), clock());
    const ticks = room => s.seen && !stale && room >= 132 * Math.min(ctx.fontScale, 1.3);
    const facts = room => !has ? null
      : room >= 320 ? Row(M.fillMaxWidth(), { horizontalArrangement: gap(8), verticalAlignment: middle }, noun(room - 180), lift(), Spacer(M.weight(1)), ticks(room) ? age() : null)
      : room >= 260 ? Row({ horizontalArrangement: gap(8), verticalAlignment: middle }, noun(room - 120), lift())
      : Column({ verticalArrangement: gap(4) }, ticks(room) ? Row(M.fillMaxWidth(), { horizontalArrangement: gap(8), verticalAlignment: middle }, say("followers", 13, Normal, K.soft, M.weight(1)), age()) : noun(room), lift());
    // The curve of the follower count.
    const curve = m => Chart(m, { type: "line", data: s.history.map(p => p[1]), color: K.accent, xAxis: false, yAxis: false, smooth: true, lineWidth: 2.5, fill: { from: 0.3, to: 0 }, mark: { at: -1, dot: 10 } });
    const scale = Math.min(ctx.fontScale, 1.3), lh = 13 * 1.3 * scale;
    // The latest reel, where the YouTube widget shows the video's thumbnail: a rounded card with when it went up and its caption. A tap opens it in Instagram.
    const post = (m, w, h) => { const fit = Math.floor((h - 24 - lh - 4) / lh), n = v?.title ? Math.min(6, fit, Math.ceil([...v.title].length * 0.57 * 13 / ((w - 24) * 0.94)) + 1) : 0;
      return Column(m.clip(RoundedCornerShape(16)).background(K.box).clickable(openUrl(url)).padding(12), { verticalArrangement: gap(4) },
        say(v ? (v.at && w >= 150 ? "Latest " + kind + " · " + ago(v.at, ctx.now, L) : "Latest " + kind) : has ? "No posts yet" : "Waiting", 13, Medium, K.soft),
        n >= 1 ? say(v.title, 13, SemiBold, K.ink, M, { maxLines: n }) : null); };
    const stat = (icon, n, word) => Row({ horizontalArrangement: gap(4), verticalAlignment: middle },
      Icon(icon, M.size(16), { tint: K.soft, contentDescription: word }),
      say(n == null ? "–" : short(n, L), 13, Medium, K.ink, M, { fontFeatureSettings: "tnum" }));
    const stats = room => !v ? null
      : room >= 200 ? Row({ horizontalArrangement: gap(14), verticalAlignment: middle }, stat("eye", v.views, "views"), stat("heart", v.likes, "likes"), stat("chat", v.comments, "comments"))
      : room >= 120 ? Row({ horizontalArrangement: gap(10), verticalAlignment: middle }, stat("eye", v.views, "views"), stat("chat", v.comments, "comments"))
      : Column({ verticalArrangement: gap(2) }, stat("eye", v.views, "views"), stat("chat", v.comments, "comments"));
    // Some phones report a taller cell than they show and cut the top and bottom alike, so taller cells keep a wide margin there.
    const V = H >= 340 ? 32 : H >= 220 && H < 280 ? 40 : E, pad = M.fillMaxSize().padding({ horizontal: E, vertical: V });

    // small: as on the YouTube widget, the name, the count with the mark, "followers" with the reload button, the reel, then views and comments.
    if (small) { const room = W - 2 * E, cardH = H - 2 * V - 100 * scale, showCard = v && cardH >= 44;
      return root(Column(M.fillMaxSize().clickable(openUrl(url)).padding({ horizontal: E, vertical: V }), { verticalArrangement: gap(4) },
        say(title, 13, FontWeight.Bold, K.soft), Box(M.fillMaxWidth().height(40), { contentAlignment: Alignment.CenterStart }, headline(room, 32, 28)),   // a fixed height, so the reload button below never moves
        Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, has ? say("followers", 13, Normal, K.soft, M.weight(1)) : Spacer(M.weight(1)),
          IconButton(M.size(20).requiredSize(32), { onClick: action("pull") }, Icon("arrowClockwise", M.size(18), { tint: K.ink, bold: true, contentDescription: pullWord }))),
        showCard ? post(M.weight(1).fillMaxWidth(), room, cardH) : Spacer(M.weight(1)),
        v && room >= 100 ? Row({ horizontalArrangement: gap(10), verticalAlignment: middle }, stat("eye", v.views, "views"), stat("chat", v.comments, "comments")) : stats(room))); }

    if (flat) { const half = (W - 2 * E - 12) / 2, vp = H >= 220 ? V : H < 130 ? 8 : 12;
      const side = s.byTap ? refresh(32) : has ? swatch(32) : null;
      return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: vp }), { horizontalArrangement: gap(12), verticalAlignment: middle },
        Column(M.weight(1).fillMaxHeight(), { verticalArrangement: gap(2) }, say(title, 13, Normal, K.soft),
          Row(M.fillMaxWidth().height(40), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), big(side ? half - 40 : half, 28)), side),
          has ? say("followers", 13, Normal, K.soft) : null, H >= 130 ? stats(half) : null),
        post(M.weight(1).fillMaxHeight(), half, H - 2 * vp))); }

    if (f === "wide") { const half = (W - 2 * E - 16) / 2, roomH = H - 2 * V - 44;
      return root(Column(pad, { verticalArrangement: gap(8) }, top(), Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: gap(16) },
        Column(M.weight(1).fillMaxHeight(), { verticalArrangement: gap(4) }, headline(half, 40), has ? say("followers", 13, Normal, K.soft) : null,
          v ? (half >= 120 ? Row : Column)(half >= 120 ? { horizontalArrangement: gap(10), verticalAlignment: middle } : { verticalArrangement: gap(2) }, stat("eye", v.views, "views"), stat("heart", v.likes, "likes")) : null,
          v ? Row({ horizontalArrangement: gap(10), verticalAlignment: middle }, stat("chat", v.comments, "comments"), half >= 140 ? say(stale || gainText, 13, Medium, K.accent) : null) : null,
          curveOk && roomH >= 190 * scale ? curve(M.weight(1).fillMaxWidth().padding({ top: 4 })) : null),
        post(M.weight(1).fillMaxHeight(), half, roomH)))); }

    // tall and large: count on top, the reel card as wide as the widget, then its numbers. A taller widget adds the curve; without it the card takes the room.
    const room = W - 2 * E, mark = 56, factsH = room >= 260 ? 22 : 40;
    const fixed = 36 + 4 + mark + (factsH + 18 + 32) * scale;
    const full16 = Math.round(room * 9 / 16), left = H - 2 * V - fixed;
    const showCurve = curveOk && left - Math.min(full16, 150) >= 52;
    const cardH = showCurve ? Math.min(full16, 150) : left;
    return root(Column(pad, top(), Spacer(M.height(4)), headline(room, mark), facts(room),
      showCurve ? curve(M.weight(1).fillMaxWidth().padding({ vertical: 8 })) : Spacer(M.height(8)),
      left >= 44 ? post(showCurve ? M.fillMaxWidth().height(cardH) : M.weight(1).fillMaxWidth(), room, cardH) : Spacer(M.weight(1)),
      Spacer(M.height(8)), stats(room)));
  },
};

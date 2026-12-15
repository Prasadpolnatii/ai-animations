// YouTube channel: live subscriber estimate with its curve, and the latest video's views, likes and comments. 8 colour themes, changed by a tap.
const CHANNEL = "UCTNbVngqCsgjuXpLqzameHA", API = "https://api.socialcounts.org/";   // Called to Serve, @calledtoserve_18
// The channel's own picture, as YouTube serves it. If you change the channel picture, paste its new address here.
const AVATAR = "https://yt3.googleusercontent.com/WJyp8ElwuViS9HjZFTZF0XvGHQ9qzV_DPm7wEo7hZBSC7R2-3yuItKJieN7aDOCGHIun2Vakqmg=s176-c-k-c0x00ffffff-no-rj";
// MY CHOICE: the theme the widget starts with. 0 Obsidian, 1 Frost, 2 Neon Cyan, 3 Neon Pink, 4 Neon Lime, 5 Neon Violet, 6 Red, 7 Stone. The palette button cycles them.
const START = 0;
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

// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, m = M) => say(text, 15, FontWeight.Normal, K.soft, m);   // the channel's name; its picture stands beside the count
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '⹿' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
// The channel's logo: its own picture in a circle. Neon themes ring it in the glowing accent, glass in a faint rim.
const avatar = (K, s) => Box(M.size(s).clip(CircleShape).background(K.box).border(K.neon ? 2 : 1, K.rim ?? K.track, CircleShape),
  Image(AVATAR, M.size(s), { contentScale: ContentScale.Crop, contentDescription: s >= 32 ? "Channel picture" : null }));
// The live mark: a dot in the live colour before its words, a muted one when the count is old.
const dot = c => Box(M.size(8).clip(CircleShape).background(c));

// DATES
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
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
const decode = t => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

widget = {
  initialState: { channel: "", count: null, seen: null, history: [], latest: null, failed: 0, skin: START },
  refreshMinutes: 5,
  leftOut: { small: ["refresh", "theme"] },
  async load(ctx) {
    const [subR, feedR] = await Promise.all([fetch(API + "youtube-live-subscriber-count/" + CHANNEL), fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL)]);
    if (!subR.ok) throw new Error("count status " + subR.status);
    const c = (await subR.json())?.counters, subs = c?.estimation?.subscriberCount ?? c?.api?.subscriberCount;
    if (!(subs >= 0)) throw new Error("no count");
    const s = ctx.state;
    s.count = subs; s.seen = ctx.now;
    const last = s.history[s.history.length - 1];
    if (!last || ctx.now - last[0] >= 240000) s.history.push([ctx.now, subs]); else last[1] = subs;
    s.history = s.history.filter(p => ctx.now - p[0] <= 26 * 3600000).slice(-300);
    if (!feedR.ok) throw new Error("feed status " + feedR.status);
    const xml = await feedR.text(), entry = xml.split("<entry>")[1] ?? "";
    const name = xml.match(/<author>\s*<name>([^<]+)</)?.[1];
    if (name) s.channel = decode(name).slice(0, 60);
    const id = entry.match(/<yt:videoId>([\w-]{6,20})</)?.[1];
    if (!id) return;
    const v = { id, title: decode(entry.match(/<title>([^<]*)</)?.[1] ?? "").slice(0, 200), at: Date.parse(entry.match(/<published>([^<]+)</)?.[1] ?? "") || null,
      views: +(entry.match(/views="(\d+)"/)?.[1] ?? 0), likes: +(entry.match(/starRating count="(\d+)"/)?.[1] ?? 0) || null, comments: null };
    const vr = await fetch(API + "youtube-video-live-view-count/" + id);
    if (vr.ok) {
      const e = (await vr.json())?.counters, x = e?.estimation ?? e?.api;
      if (x) { if (x.viewCount >= 0) v.views = x.viewCount; if (x.likeCount >= 0) v.likes = x.likeCount; if (x.commentCount >= 0) v.comments = x.commentCount; }
    }
    s.latest = v;
  },
  actions: {
    async refresh(ctx) { try { await widget.load(ctx); ctx.state.failed = 0; } catch (e) { ctx.state.failed = (ctx.state.failed || 0) + 1; } },
    theme(ctx) { ctx.state.skin = ((ctx.state.skin ?? START) + 1) % THEMES.length; },
  },
  render(ctx) {
    const s = ctx.state, E = edge(ctx), W = ctx.width, H = ctx.height, f = ctx.size, L = ctx.locale, small = f === "small", flat = H < 190 && W >= 250;
    const skin = (s.skin ?? START) % THEMES.length, K = THEMES[skin], nextName = THEMES[(skin + 1) % THEMES.length].name, glyph = K.neon ? K.accent : K.ink;
    const has = s.count >= 0 && s.count !== null, v = s.latest, url = v ? "https://www.youtube.com/watch?v=" + v.id : null, title = s.channel || "Called to Serve";
    const today = dayOf(ctx.now, ctx.timeZone), todays = s.history.filter(p => dayOf(p[0], ctx.timeZone) === today);
    const gain = todays.length > 1 ? todays[todays.length - 1][1] - todays[0][1] : null;
    const gainText = gain == null ? "Live" : (gain >= 0 ? "+" : "−") + short(Math.abs(gain), L) + " today";
    const stale = s.seen && ctx.now - s.seen > 2 * 5 * 60000 * 6 ? ago(s.seen, ctx.now, L) : null;
    const curveOk = s.history.length >= 3;
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
    const slim = W - 2 * E < 150, ds = slim ? 32 : 36;
    const keyFill = K.key ?? K.box;   // glass and neon buttons use the lighter track tone so they stand off the dark ground
    const refresh = disc("arrowClockwise", "Refresh", action("refresh"), keyFill, glyph, M, ds);
    const swatch = (size = ds) => disc("palette", K.name + " colours, change to " + nextName, action("theme"), keyFill, glyph, M, size);
    const tight = W - 2 * E - 2 * ds - 16 < 180, markTop = false, roomy = f === "tall" && slim && W - 2 * E >= 136;   // a roomy tall cell keeps the colour button up top and the mark beside the hero
    const top = markTop ? Column(M.fillMaxWidth(), { verticalArrangement: gap(8) },
        Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, avatar(K, 56), Spacer(M.weight(1)), swatch(), refresh),
        say(title, 15, Normal, K.soft, M, { maxLines: 2 }))
      : Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) },
      slim || tight ? say(title, 13, Normal, K.soft, M.weight(1), { maxLines: 2 }) : label(K, title, M.weight(1)), slim && !roomy ? null : swatch(), refresh);
    const big = (room, most = 34) => has ? hero(K, short(s.count, L), room, M, most) : say(ctx.loadError || s.failed ? "No count now" : "Counting…", 20, SemiBold, K.ink, M, { maxLines: 2 });
    const headline = (room, mark, most = 34) => markTop ? big(room, most) : slim && !small && !roomy ? Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), big(room - 40, most)), swatch())
      : has && room - mark - 12 >= 70 ? Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(12) }, Box(M.weight(1), big(room - mark - 12, most)), avatar(K, mark)) : big(room, most);
    const noun = room => say(has && room >= 230 && s.count >= 10000 ? full(s.count, L) + " subscribers" : "subscribers", 15, Normal, K.soft, M, { fontFeatureSettings: "tnum" });
    const lift = (m = M) => Row(m, { horizontalArrangement: gap(6), verticalAlignment: middle }, dot(stale ? K.muted : K.live), say(stale || gainText, 15, Medium, stale ? K.muted : K.accent));
    const facts = room => !has ? null
      : room >= 260 ? Row({ horizontalArrangement: gap(8), verticalAlignment: middle }, noun(room - 120), lift())
      : Column({ verticalArrangement: gap(4) }, noun(room), lift());
    // The curve. Neon themes lay a wide soft copy of the line under the sharp one, so it glows like a tube.
    const trace = (m, o) => Chart(m, { type: "line", data: s.history.map(p => p[1]), color: K.accent, xAxis: false, yAxis: false, smooth: true, ...o });
    const curve = m => K.neon
      ? Box(m, trace(M.fillMaxSize().alpha(0.22), { lineWidth: 9, mark: { at: -1, dot: 22 } }), trace(M.fillMaxSize(), { lineWidth: 2.5, fill: { from: 0.18, to: 0 }, mark: { at: -1, dot: 10 } }))
      : trace(m, { lineWidth: 2.5, fill: { from: 0.3, to: 0 }, mark: { at: -1, dot: 10 } });
    // The latest video: real title, then views, likes, comments.
    const stat = (icon, n, word, size, words) => Row({ horizontalArrangement: gap(4), verticalAlignment: middle },
      Icon(icon, M.size(20), { tint: K.soft, contentDescription: words ? null : word }),
      say(n == null ? "–" : short(n, L) + (words ? " " + word : ""), size, Medium, K.ink, M, { fontFeatureSettings: "tnum" }));
    const words = room => room >= 470;
    const stats = (size, room) => !v ? null : room >= 150
      ? Row({ horizontalArrangement: gap(room >= 280 ? 16 : 10), verticalAlignment: middle }, stat("eye", v.views, "views", size, words(room)), room >= 230 ? stat("thumbsUp", v.likes, "likes", size, words(room)) : null, stat("chat", v.comments, "comments", size, words(room)))
      : Column({ verticalArrangement: gap(4) }, stat("eye", v.views, "views", size, false), stat("chat", v.comments, "comments", size, false));
    const statsH = (size, room) => !v ? 0 : room >= 150 ? size * 1.4 : size * 2.8 + 4;
    const need = (t, size, room) => Math.ceil([...t].length * 0.57 * size / (room * 0.94)) + 1;   // lines a title needs, with a spare one for wrapping
    const head = (size, room) => say(v && v.at && room >= 150 ? "Latest · " + ago(v.at, ctx.now, L) : room >= 100 ? "Latest video" : "Latest", size, Medium, K.accent);
    // Tiles: a value large, its word under it.
    const ALL = v ? [[v.views, "views"], [v.likes, "likes"], [v.comments, "comments"]] : [], PAIR = [ALL[0], ALL[2]];
    const STEP = { 28: 20, 20: 17, 17: 15, 15: 13, 13: 13 };
    const tile = ([n, word], vs) => Column({ verticalArrangement: gap(4) }, say(n == null ? "–" : short(n, L), vs, SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }), say(word, STEP[vs], Normal, K.soft));
    const fitSize = w => [17, 15].find(s => 3.7 * s <= w * 0.9 && 4.6 * STEP[s] <= w * 0.9) ?? 13;
    const tileH = vs => (vs * 1.2 + 4 + STEP[vs] * 1.2) * Math.min(ctx.fontScale, 1.3);
    const rowOf = (list, room) => { const vs = fitSize((room - 12 * (list.length - 1)) / list.length); if ((room - 12 * (list.length - 1)) / list.length < 80) return null; return Row(M.fillMaxWidth(), { horizontalArrangement: gap(12) }, list.map(t => Box(M.weight(1), tile(t, vs)))); };
    const stackOf = (list, vs) => Column({ verticalArrangement: gap(10) }, list.map(t => tile(t, vs)));
    // The video card: a box with a rim, faint on glass, glowing on neon.
    const shell = m => { const b = m.clip(RoundedCornerShape(16)).background(K.box); return K.rim ? b.border(K.neon ? 1.5 : 1, K.rim, RoundedCornerShape(16)) : b; };
    // block: a node for the numbers; grow: the card takes the slack.
    const card = (m, room, most, block, size = room < 120 ? 13 : 15, tight = false, grow = true) => { const n = v ? need(v.title, size, room) : 1, named = v && n <= most;
      return Column(shell(m).clickable(openUrl(url)).padding({ horizontal: 14, vertical: tight ? 8 : 12 }), { verticalArrangement: gap(tight ? 4 : 6) },
        tight && v ? null : head(13, room), named ? say(v.title, size, SemiBold, K.ink, M, { maxLines: n }) : v ? null : say(has ? "No video yet" : "Waiting", size, SemiBold, K.ink),
        grow ? Spacer(M.weight(1)) : Spacer(M.height(4)), block ?? stats(size, room)); };
    const lines = (h, size) => Math.max(0, Math.floor(h / (size * 1.3 * Math.min(ctx.fontScale, 1.3))));

    if (small) return root(Column(M.fillMaxSize().clickable(openUrl(url)).padding(E),
      say(title, H < 190 ? 13 : 15, Normal, K.soft, M, { maxLines: 2 }), headline(W - 2 * E, H >= 190 ? 40 : 32, 28), has ? say("subscribers", H < 190 ? 13 : 15, Normal, K.soft) : null, Spacer(M.weight(1)),
      v && H >= 190 ? say("Latest video", 13, Normal, K.soft) : null, v && H >= 190 ? Spacer(M.height(4)) : null, stats(13, W - 2 * E)));

    if (flat) { const half = (W - 2 * E - 12) / 2;
      return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: H < 130 ? 8 : 12 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
        Column(M.weight(1), { verticalArrangement: gap(2) }, say(title, 13, Normal, K.soft, M, { maxLines: H < 130 ? 1 : 2 }),
          Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), big(half - 40, 28)), swatch(32)), has ? say("subscribers", 13, Normal, K.soft) : null),
        card(M.weight(1).fillMaxHeight(), half - 28, 0, null, 13, H < 130))); }

    if (f === "wide" && (W - 2 * E - 16) / 2 - 28 >= 120) { const half = (W - 2 * E - 16) / 2, cr = half - 28, blk = v ? rowOf(PAIR, cr) : null;
      const cardH = H - 2 * E - 44 - 24 - 13 * 1.4 - 12 - (blk ? tileH(fitSize((cr - 12) / 2)) : statsH(15, cr));
      const chartRoom = H - 2 * E - 36 - 8 - (half - 56 >= 70 ? 48 : 58) - (half >= 260 ? 21 : 39) - 12;   // what the curve gets under the hero and its facts; it shows only with 28 dp or more
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(8) }, top, Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: gap(16) },
        Column(M.weight(1).fillMaxHeight(), { verticalArrangement: gap(4) }, headline(half, 44), facts(half), curveOk && chartRoom >= 28 ? curve(M.weight(1).fillMaxWidth().padding({ top: 4 })) : null),
        card(M.weight(1).fillMaxHeight(), cr, lines(cardH, 15), blk)))); }

    // tall and large: head with the play mark, then the curve with a compact card, or (before a history) a card of large tiles.
    const room = W - 2 * E, cr = room - 28, mark = 56, headH = 36 + 4 + Math.max(41, mark) + (room >= 260 ? 22 : 44), cardTop = 24 + 13 * 1.4 + 10;
    const cvs = fitSize(cr), cblk = !v ? null : cr >= 230 ? rowOf(ALL, cr) : cr < 120 ? stackOf(PAIR, cvs) : null;   // narrow cells stack two tiles: the icon rows would cut "19.36K"
    const cblkH = !cblk ? statsH(15, cr) : cr >= 230 ? tileH(fitSize((cr - 24) / 3)) : 2 * tileH(cvs) + 10;
    if (curveOk && H - 2 * E - headH - cardTop - cblkH - 76 >= 0) {   // the curve needs about 52 dp above the card, else the tiles card below takes the room
      const blk = cblk, blkH = cblkH;
      const most = Math.min(4, lines(H - 2 * E - headH - cardTop - blkH - 76, 15));   // the video's title gets up to 4 lines; the curve keeps 52 dp or more
      return root(Column(M.fillMaxSize().padding(E), top, Spacer(M.height(4)), headline(room, mark), facts(room),
        curve(M.weight(1).fillMaxWidth().padding({ vertical: 12 })), card(M.fillMaxWidth(), cr, most, blk, 15, false, false)));
    }
    const free = H - 2 * E - headH - 12 - cardTop;
    if (v && cr >= 230) { const blk = rowOf(ALL, cr), most = Math.min(4, lines(free - tileH(fitSize((cr - 24) / 3)) - 8, 15));
      return root(Column(M.fillMaxSize().padding(E), top, Spacer(M.height(4)), headline(room, mark), facts(room), Spacer(M.height(12)), card(M.weight(1).fillMaxWidth(), cr, most, blk))); }
    const vs = fitSize(cr), k = Math.min(3, Math.floor((free + 10) / (tileH(vs) + 10)));
    const list = k >= 3 ? ALL : PAIR, blk = v && k >= 2 ? stackOf(list, vs) : null, most = Math.min(4, lines(free - (blk ? k * (tileH(vs) + 10) : statsH(15, cr)) - 8, 15));
    return root(Column(M.fillMaxSize().padding(E), top, Spacer(M.height(4)), headline(room, mark), facts(room), Spacer(M.height(12)),
      card(M.weight(1).fillMaxWidth(), cr, most, blk)));
  },
};

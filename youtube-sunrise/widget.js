// Called to Serve on YouTube: a sun that climbs above the horizon as the subscriber count nears its next round number.
// The sky holds the count, the ground holds the newest videos with their views, likes and comments.
const CHANNEL = "UCTNbVngqCsgjuXpLqzameHA", API = "https://api.socialcounts.org/", NAME = "Called to Serve", LINK = "https://www.youtube.com/watch?v=";
const AVATAR = "https://yt3.googleusercontent.com/WJyp8ElwuViS9HjZFTZF0XvGHQ9qzV_DPm7wEo7hZBSC7R2-3yuItKJieN7aDOCGHIun2Vakqmg=s176-c-k-c0x00ffffff-no-rj";
const NOUN = "subscribers", M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
// Dawn: wine sky, two flat rings of light, a gold sun, dark earth. Each pair is [day, night].
const K = {
  ground: P("#7A1C40", "#451029"), ring: P("#98304A", "#5F1C35"), ring2: P("#C24E48", "#8A3539"), sun: P("#FFBE55", "#FFBE55"), rim: P("#C24E48", "#8A3539"),
  earth: P("#2C0A1E", "#1C0613"), ink: P("#FFFFFF", "#FFFFFF"), soft: P("#F6D3D8", "#E3BCC4"), box: P("#5A1532", "#5F1C35"), low: P("#DDB9C6", "#CFABB8"), onSun: P("#2C0A1E", "#2C0A1E"),
};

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
const decode = t => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const clean = t => { const words = decode(t).replace(/#[^\s#\d][^\s#]*/g, "").replace(/\s+/g, " ").trim(); return (words || decode(t)).slice(0, 200); };
// A long title's first sentence, or what stands before its bar, bracket or colon.
const lead = t => { const part = t.split(/(?<=[?!.])\s|\s[|(–-]|:\s/)[0].trim(); return part.length >= 12 ? part : t; };

// THE SKY. One canvas behind everything: two rings, the sun, then the earth over its foot. x0: where the words end. y0: the top of the free sky. hy: the horizon.
const sky = (W, H, hy, x0, y0, x1, share, words, split) => {
  const R = Math.max(14, Math.min((hy - y0) / 1.7, (x1 - x0) / 2)), r = R / 1.45, bow = Math.min(14, W * 0.03);
  const cx = (x0 + x1) / 2, low = hy + r * 0.25, cy = low - Math.min(Math.max(low - y0 - R, 0), r * 2.6) * share;   // the same climb in every size
  return Canvas(M.size(W, H).semantics({ contentDescription: words }), d => paint(d, [
    round(cx, cy, R, K.ring), round(cx, cy, (R + r) / 2, K.ring2), round(cx, cy, r, K.sun),
    // split: in a wide widget the earth rises as a cliff at the end, and the videos stand on it.
    d => { const hill = (y, x) => Path(split ? `M0 ${y + 4} Q${x * 0.4} ${y - 8} ${x - 30} ${y} Q${x} ${y + 2} ${x} ${y - 30} L${x} 0 L${W} 0 L${W} ${H} L0 ${H} Z` : `M0 ${y + bow} Q${W / 2} ${y - bow} ${W} ${y + bow} L${W} ${H} L0 ${H} Z`);
      d.drawPath({ path: hill(hy, split), color: K.rim }); d.drawPath({ path: hill(hy + 4, split + 4), color: K.earth }); },
  ]));
};

widget = {
  initialState: { count: null, seen: null, videos: [] },
  refreshMinutes: 5,
  leftOut: { small: ["refresh"] },   // only the narrowest cells, under 165 wide, go without it
  async load(ctx) {
    const s = ctx.state;
    const [subR, feedR] = await Promise.all([fetch(API + "youtube-live-subscriber-count/" + CHANNEL), fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL).catch(() => ({ ok: false, status: 0 }))]);
    if (!subR.ok) throw new Error("count status " + subR.status);
    const c = (await subR.json())?.counters, subs = c?.estimation?.subscriberCount ?? c?.api?.subscriberCount;
    if (!(subs >= 0)) throw new Error("no count");
    s.count = subs; s.seen = ctx.now;
    // YouTube's own feed names the newest videos. If it fails, the videos already shown stay, and the newest one's counts still update.
    if (feedR.ok) {
      const old = s.videos, list = (await feedR.text()).split("<entry>").slice(1, 7).map(entry => {
        const id = entry.match(/<yt:videoId>([\w-]{6,20})</)?.[1], was = old.find(v => v.id === id);
        return id && { id, title: clean(entry.match(/<title>([^<]*)</)?.[1] ?? ""), views: Math.max(+(entry.match(/views="(\d+)"/)?.[1] ?? 0), was?.views ?? 0),
          likes: +(entry.match(/starRating count="(\d+)"/)?.[1] ?? 0) || (was?.likes ?? null), comments: was?.comments ?? null };
      }).filter(Boolean);
      if (list.length) s.videos = list;
    }
    const v = s.videos[0];
    if (!v) { if (!feedR.ok) throw new Error("feed status " + feedR.status); return; }
    const vr = await fetch(API + "youtube-video-live-view-count/" + v.id);
    if (vr.ok) { const e = (await vr.json())?.counters, x = e?.estimation ?? e?.api;
      if (x) { v.views = Math.max(v.views, x.viewCount ?? 0); if (x.likeCount >= 0) v.likes = x.likeCount; if (x.commentCount >= 0) v.comments = x.commentCount; }
    } else if (!feedR.ok) throw new Error("video status " + vr.status);
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, E = edge(ctx), L = ctx.locale, f = ctx.size, S = Math.min(ctx.fontScale, 1.3), split = f === "wide" && H >= 160 && W >= 330 ? Math.round(W * 0.48) : 0, room = split ? split - E - 8 : W - 2 * E;
    const has = typeof s.count === "number", way = climb(has ? s.count : 0), flat = f === "wide" && H < 160, small = f === "small", tall = f === "tall";
    const key = split ? false : !small || W >= 165, again = disc("arrowClockwise", "Refresh", action("refresh"), K.box, K.ink);

    // WORDS of the sky: the name with the channel's picture, the count, what it counts, and how far the next round number is.
    const pic = room - (key ? 40 : 0) >= 28 + wide(NAME, 13) * S * 1.05, nameW = room - (key ? 40 : 0) - (pic ? 28 : 0), nameL = wide(NAME, 13) * S * 1.05 > nameW ? 2 : 1;
    const nameH = Math.max(key || split ? 32 : 0, nameL * 17 * S);
    const big = has ? short(s.count, L) : ctx.loadError ? "No count" : "Counting", top = f === "large" || (tall && W >= 170) ? 48 : flat || W < 150 ? 28 : 34;
    const size = [48, 34, 28].find(n => n <= top && wide(big, n) * S <= (tall ? room : room * (small || split ? 0.66 : 0.5))) ?? 20;
    const noun = small && W < 150 ? "subs" : NOUN, goal = way.left + " to " + short(way.goal, L);
    const name = Row(M.width(room).height(nameH), { verticalAlignment: middle, horizontalArrangement: gap(8) },
      pic ? Image(AVATAR, M.size(20).clip(CircleShape), { contentScale: ContentScale.Crop, contentDescription: null }) : null, say(NAME, 13, Bold, K.ink, M.weight(1), { maxLines: 2 }), key ? again : null);
    const count = say(big, size, Bold, K.ink, M, { fontFeatureSettings: "tnum" });
    
    const x0 = E + (flat ? wide(big, size) + wide(noun, 13) + 8 : Math.max(wide(big, size), wide(noun, 13))) * S + 8;
    const words = has ? "The sun has climbed " + Math.round(way.share * 100) + " percent of the way to " + way.goal : "The sun waits at the horizon";

    // A row of the ground: a video's title, whole or by its first sentence, over its views, likes and comments. Likes give way first where it is narrow.
    const stat = (icon, n, word) => Row({ horizontalArrangement: gap(4), verticalAlignment: middle }, Icon(icon, M.size(20), { tint: K.low, contentDescription: word }), say(brief(n, L), 13, SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }));
    const stats = (x, w) => { let all = [["eye", x.views, "views"], ["heart", x.likes, "likes"], ["chat", x.comments, "comments"]].filter(a => a[1] != null);
      const need = () => all.reduce((t, a) => t + 24 + wide(brief(a[1], L), 13) * S + 10, -10);
      for (const drop of ["likes", "comments"]) if (need() > w) all = all.filter(a => a[2] !== drop);
      return Row({ horizontalArrangement: gap(10), verticalAlignment: middle }, all.map(a => stat(...a))); };
    const lines = (text, w) => { let n = 1, x = 0; for (const word of text.split(" ")) { const len = wide(word, 13) * S; if (x && x + len > w) { n++; x = 0; } x += len + 4.2 * S; } return n; };
    const row = (x, h, m) => { const full = split ? W - split - 16 - E : room, art = full >= 270 && h >= 54, w = full - (art ? 100 : 0), under = h >= 57 * S, fit = Math.max(1, Math.floor((h - (under ? 24 * S : 0)) / (17 * S))), title = lines(x.title, w) <= (h < 70 * S ? 1 : fit) ? x.title : lead(x.title);
      const bare = flat || lines(title, w) > fit;   // no room for a title: its numbers alone
      return Row(m.clickable(openUrl(LINK + x.id)).semantics(bare ? { contentDescription: x.title } : {}), { verticalAlignment: middle, horizontalArrangement: gap(12) },
        art ? Image("https://i.ytimg.com/vi/" + x.id + "/mqdefault.jpg", M.size(88, 50).clip(RoundedCornerShape(8)), { contentScale: ContentScale.Crop, contentDescription: null }) : null,
        Column(M.weight(1), { verticalArrangement: gap(4) }, bare ? null : say(title, 13, SemiBold, K.ink, M, { maxLines: fit }), under || bare ? stats(x, w) : null)); };

    // The horizon: where the sky's words end, and the ground begins. pitch: the least height of a row.
    const headH = (4 + size * 1.2 + 17) * S, pitch = (split ? 68 : 60) * S, big3 = H >= 340, extra = split || (big3 && !small) ? 20 * S : 0;
    const hy = Math.round(flat ? H - 48 : split ? H - 34 : small ? Math.max(E - 6 + nameH + headH - 4, H - 100 * S) : f === "wide" ? Math.max(E - 8 + nameH + headH, H * 0.52)
      : tall ? Math.max(E + nameH + headH + extra + 42, Math.min(H * 0.55, H - 26 - 3 * pitch)) : Math.max(E + nameH + headH + extra, H * 0.36));
    const y0 = small || split ? E - 6 + (key ? 34 : nameH + 4) : tall ? E + nameH + headH + extra + 2 : 8, bow = Math.min(14, W * 0.03);
    const paper = sky(W, H, hy, tall ? E : x0, y0, small ? W - 8 : split ? split - 8 : tall ? W - E : W - E - 40, has ? way.share : 0, words, split);
    const root = (...nodes) => MaterialTheme({ colorScheme: { primary: K.sun, onPrimary: K.onSun } }, Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), paper, nodes)));
    const from = split ? 48 : flat ? hy + 6 : Math.round(hy + (small || !big3 ? 4 : 5) + bow * 0.6), foot = split ? 10 : flat || small ? 8 : 10, listH = H - from - foot, k = Math.max(1, Math.floor(listH / pitch));
    const ground = Box(M.absoluteOffset(split, from).size(W - split, listH).padding({ start: split ? 16 : E, end: E }), { contentAlignment: Alignment.CenterStart },
      s.videos.length ? LazyColumn(M.fillMaxSize(), items(s.videos, { key: x => x.id }, x => row(x, listH / k - (flat ? 0 : 2), M.fillMaxWidth().fillParentMaxHeight(1 / k)))) : say(ctx.loadError ? "No videos now" : "Videos to come", 13, Normal, K.low, M, { maxLines: 2 }));

    if (flat) return root(Row(M.fillMaxWidth().padding({ start: E, top: 8, end: E }), { horizontalArrangement: gap(8), verticalAlignment: middle }, count, say(noun, 13, Normal, K.soft, M.weight(1)), again), ground);
    return root(Column(M.padding({ start: E, top: f === "wide" ? E - 8 : small ? E - 6 : E }), name, Spacer(M.height(small ? 0 : 4)), count, say(noun, 13, Normal, K.soft), extra ? say(goal, 13, SemiBold, K.sun, M.padding({ top: 4 })) : null), ground,
      split ? Row(M.absoluteOffset(split, 12).width(W - split).padding({ start: 16, end: E - 4 }), { verticalAlignment: middle }, say("Latest videos", 13, Normal, K.low, M.weight(1)), again) : null);
  },
};

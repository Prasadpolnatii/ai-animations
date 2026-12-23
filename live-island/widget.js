// A Home screen island: a black pill holds what is live now, a round bubble beside it holds what waits. A tap on the bubble swaps them.
// Live 1: Called to Serve on YouTube, the subscriber count and the newest videos. Live 2: a timer that ticks.
const CHANNEL = "UCTNbVngqCsgjuXpLqzameHA", API = "https://api.socialcounts.org/", NAME = "Called to Serve", LINK = "https://www.youtube.com/watch?v=", HOME = "https://www.youtube.com/channel/" + CHANNEL;
const AVATAR = "https://yt3.googleusercontent.com/WJyp8ElwuViS9HjZFTZF0XvGHQ9qzV_DPm7wEo7hZBSC7R2-3yuItKJieN7aDOCGHIun2Vakqmg=s176-c-k-c0x00ffffff-no-rj";
const PRESETS = [5, 15, 25];   // minutes
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, center = Alignment.Center, gap = Arrangement.spacedBy;
const BLACK = "#000000", WHITE = "#FFFFFF", GREY = "#B4B9C6", RAIL = "#34363D", ORANGE = "#FF9F0A", CORAL = "#FF6B5E";   // on the island, by day and night
const K = { top: P("#2A66D8", "#173F82"), mid: P("#4A3DB4", "#2C2470"), foot: P("#7A2C86", "#47194F"), soft: P("#E3E4FC", "#CFCDEA") };   // the ground, as a phone's wallpaper: blue into violet

// SYSTEM
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const wide = (text, size) => [...String(text)].reduce((w, c) => w + (/[ .,:;'’!|()ijlt]/.test(c) ? 0.32 : /[mwMW]/.test(c) ? 0.88 : /[A-Z0-9]/.test(c) ? 0.66 : c > '⹿' ? 1.2 : 0.57), 0) * size;   // about how wide a text is
const face = (d, says = null) => Image(AVATAR, M.size(d).clip(CircleShape), { contentScale: ContentScale.Crop, contentDescription: says });

// NUMBERS
const NF = new Map(), nf = (locale, o) => { const k = locale + JSON.stringify(o); if (!NF.has(k)) NF.set(k, new Intl.NumberFormat(locale, o)); return NF.get(k); };
const short = (n, l) => (n < 10000 ? nf(l, {}) : nf(l, { notation: "compact", maximumSignificantDigits: 4 })).format(n);
const brief = (n, l) => nf(l, { notation: "compact", maximumSignificantDigits: 3 }).format(n);
const clock = (ms, ctx) => new Intl.DateTimeFormat(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units?.hours !== 24, timeZone: ctx.timeZone }).format(new Date(ms));
// The climb from the last round number to the next one: 647 is 47 of the 100 steps from 600 to 700.
const climb = n => { const step = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(n, 1)))), from = Math.floor(n / step) * step; return { goal: from + step, left: from + step - n, share: (n - from) / step }; };
const decode = t => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const clean = t => { const words = decode(t).replace(/#[^\s#\d][^\s#]*/g, "").replace(/\s+/g, " ").trim(); return (words || decode(t)).slice(0, 200); };
const lead = t => { const part = t.split(/(?<=[?!.])\s|\s[|(–-]|:\s/)[0].trim(); return part.length >= 12 ? part : t; };   // a long title's first sentence
const running = ctx => ctx.state.end > ctx.now, done = ctx => ctx.state.end > 0 && !running(ctx);

widget = {
  initialState: { front: "channel", end: 0, mins: 5, count: null, seen: null, videos: [] },
  refreshMinutes: 5,
  leftOut: { small: ["refresh"] },   // only the narrowest cells go without it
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
  timeline(ctx) { return running(ctx) ? [{ at: ctx.state.end, state: {} }] : []; },
  actions: {
    swap(ctx) { ctx.state.front = ctx.state.front === "timer" ? "channel" : "timer"; },
    start(ctx, a) { ctx.state.mins = PRESETS.includes(a?.min) ? a.min : PRESETS[0]; ctx.state.end = ctx.now + ctx.state.mins * 60000; ctx.state.front = "timer"; },
    stop(ctx) { ctx.state.end = 0; },
    async refresh(ctx) { await widget.load(ctx); },
  },
  lockScreen: {
    circular: ctx => Box(M.fillMaxSize(), { contentAlignment: center }, Column(M.padding(10), { horizontalAlignment: Alignment.CenterHorizontally },
      Icon("users", M.size(16), { contentDescription: "Subscribers" }), Text(ctx.state.count == null ? "…" : brief(ctx.state.count, ctx.locale), { fontSize: 16, fontWeight: Bold, lineHeight: 18, letterSpacing: 0, maxLines: 1 }))),
    rectangular: ctx => Column(M.fillMaxSize().padding({ horizontal: 24 }), { verticalArrangement: Arrangement.Center },
      Text(running(ctx) ? "Timer until" : "Subscribers", { fontSize: 12, letterSpacing: 0, maxLines: 1 }),
      Text(running(ctx) ? clock(ctx.state.end, ctx) : ctx.state.count == null ? "Counting" : short(ctx.state.count, ctx.locale), { fontSize: ctx.width < 150 ? 14 : 17, fontWeight: Bold, letterSpacing: 0, maxLines: 1 })),
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, L = ctx.locale, f = ctx.size, S = Math.min(ctx.fontScale, 1.3), E = 16, room = W - 2 * E;
    const flat = f === "wide" && H < 160, big = f === "large", narrow = W < 250, time = s.front === "timer", on = running(ctx), over = done(ctx);
    const has = typeof s.count === "number", way = climb(has ? s.count : 0), goal = way.left + " to " + short(way.goal, L), until = on ? "Until " + clock(s.end, ctx) : over ? s.mins + " minutes" : "Pick a time";

    // THE ISLAND. h: its height. Compact: a mark at the start, the value at the end. With room, the name and a line between them. Large opens it downward, for the way to the goal.
    const h = flat ? Math.min(64, H - 32) : narrow ? (W < 150 ? 36 : W < 165 ? 44 : 48) : big ? 64 : 56, tallIsland = big ? 128 : h, bubble = big ? 60 : h, islandW = room - (narrow || big ? 1 : 2) * (bubble + 8);
    const value = time ? (on ? "00:00" : over ? "Done" : "Ready") : has ? short(s.count, L) : ctx.loadError ? "Offline" : "Live";
    const mark = narrow ? 24 : big ? 40 : 32, pad = big ? 18 : W < 150 ? 6 : narrow ? 10 : 12, markW = mark + (narrow ? 6 : 8), nameS = big ? 15 : 13, sizes = big ? [40, 34, 28, 24, 20] : narrow ? [24, 20, 17, 15, 13] : [34, 28, 24, 20], label = time ? "Timer" : NAME, note = time ? until : "subscribers";
    const names = narrow ? 0 : Math.max(wide(label, nameS), wide(note, 13)) * S + 8;
    const fit = (with0) => sizes.find(n => wide(value, n) * S * 1.1 <= islandW - 2 * pad - with0);
    const full = names && fit(markW + names), marked = full || fit(markW), size = full || marked || fit(0) || (time && on ? 13 : 0);   // 0: no room for the word, the mark alone says it
    const hot = time ? ORANGE : WHITE, num = { fontFeatureSettings: "tnum" };
    const badge = time ? Box(M.size(mark).background(ORANGE, CircleShape), { contentAlignment: center }, Icon(over ? "check" : "timer", M.size(narrow ? 16 : 20), { tint: BLACK, bold: true, contentDescription: over ? "Timer done" : "Timer" })) : face(mark);
    const hero = time && on ? Chronometer({ base: s.end, countDown: true, fontSize: size, fontWeight: Bold, color: hot, fontFamily: FontFamily.Default }) : size ? say(value, size, Bold, hot, M, num) : badge;
    const head = Row(M.fillMaxWidth().height(h), { verticalAlignment: middle, horizontalArrangement: marked ? Arrangement.Start : Arrangement.Center },
      marked ? badge : null, marked ? Spacer(M.width(markW - mark)) : null,
      full ? Column(M.weight(1), say(label, nameS, SemiBold, WHITE), say(note, 13, Normal, GREY)) : marked ? Spacer(M.weight(1)) : null, hero);
    // The timer's bar runs on by itself. The channel's bar stands at its share of the way.
    const bar = (w, high, track) => time && on ? LinearProgressIndicator(M.size(w, high).clip(CircleShape), { color: ORANGE, trackColor: track, during: [s.end - s.mins * 60000, s.end] })
      : Box(M.size(w, high).clip(CircleShape).background(track), Box(M.size(Math.max(high, w * (time ? (over ? 1 : 0) : has ? way.share : 0)), high).background(time ? ORANGE : CORAL, CircleShape)));
    const island = Column(M.weight(1).height(tallIsland).background(BLACK, RoundedCornerShape(big ? 40 : h / 2)).clickable(time || f === "small" ? null : openUrl(HOME)).padding({ horizontal: pad }),
      big ? Spacer(M.height(8)) : null, head,
      big ? [Spacer(M.weight(1)), bar(islandW - 2 * pad, 8, RAIL), Spacer(M.height(6)), say(time ? (on ? s.mins + " minutes" : "5, 15 or 25 minutes") : has ? goal : "to the next goal", 13, SemiBold, time ? ORANGE : CORAL), Spacer(M.height(14))] : null);

    // THE BUBBLE: what waits. The timer's ring runs on in it.
    const dot = Box(M.size(bubble).background(!time && over ? ORANGE : BLACK, CircleShape).clip(CircleShape).clickable(action("swap")).semantics({ contentDescription: time ? "Show " + NAME : on ? "Show the timer, running" : over ? "Show the timer, done" : "Show the timer" }), { contentAlignment: center },
      time ? face(bubble - 8) : [on ? CircularProgressIndicator(M.size(bubble - 10), { strokeWidth: 4, color: ORANGE, trackColor: RAIL, during: [s.end - s.mins * 60000, s.end] }) : null, Icon(over ? "check" : "timer", M.size(on ? Math.min(22, bubble - 24) : Math.min(24, bubble - 14)), { tint: over ? BLACK : ORANGE, bold: true })]);
    const again = (d, m = M) => FilledIconButton(m.size(d), { onClick: action("refresh"), colors: IconButtonDefaults.filledIconButtonColors({ containerColor: BLACK, contentColor: WHITE }) }, Icon("arrowClockwise", M.size(d > 40 ? 24 : 18), { bold: true, contentDescription: "Refresh" }));

    // THE TIMER'S KEYS: round presets, or Stop while it runs.
    const picks = W < 150 ? [PRESETS[0], PRESETS[2]] : PRESETS;
    const keys = (d, list = picks) => list.map(n => Column(M.size(d).background(BLACK, CircleShape).clip(CircleShape).clickable(action("start", { min: n })).semantics({ contentDescription: "Start " + n + " minutes" }), { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally },
      say(d >= 56 ? n : n + "m", d >= 56 ? 20 : 15, Bold, ORANGE, M, num), d >= 56 ? say("min", 13, Normal, GREY) : null));
    const stop = m => Button(m, { onClick: action("stop"), shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: ORANGE, contentColor: BLACK }), contentPadding: PaddingValues({ horizontal: 12 }) }, Icon("stopFilled", M.size(20)), Spacer(M.width(6)), say("Stop", 15, Bold));

    // A VIDEO: its picture where there is room, its title whole or by its first sentence, its views, likes and comments.
    const stat = (icon, n, word) => Row({ horizontalArrangement: gap(4), verticalAlignment: middle }, Icon(icon, M.size(16), { tint: K.soft, contentDescription: word }), say(brief(n, L), 13, SemiBold, WHITE, M, num));
    const stats = (x, w) => { let all = [["eye", x.views, "views"], ["heart", x.likes, "likes"], ["chat", x.comments, "comments"]].filter(a => a[1] != null);
      const need = () => all.reduce((t, a) => t + 20 + wide(brief(a[1], L), 13) * S + 10, -10);
      for (const drop of ["likes", "comments"]) if (need() > w) all = all.filter(a => a[2] !== drop);
      return Row({ horizontalArrangement: gap(10), verticalAlignment: middle }, all.map(a => stat(...a))); };
    const lines = (text, w) => { let n = 1, x = 0; for (const word of text.split(" ")) { const len = wide(word, 13) * S; if (x && x + len > w) { n++; x = 0; } x += len + 4.2 * S; } return n; };
    const row = (x, w0, high, m) => { const pic = w0 >= 230 ? Math.min(high - 10, 72) : 0, w = w0 - (pic ? pic * 16 / 9 + 12 : 0), under = high >= 57 * S, most = Math.max(1, Math.floor((high - (under ? 24 * S : 0)) / (17 * S))), title = lines(x.title, w) <= Math.min(most, 2) ? x.title : lead(x.title), bare = lines(title, w) > most;
      return Row(m.clickable(openUrl(LINK + x.id)).semantics(bare ? { contentDescription: x.title } : {}), { verticalAlignment: middle, horizontalArrangement: gap(12) },
        pic ? Image("https://i.ytimg.com/vi/" + x.id + "/mqdefault.jpg", M.size(Math.round(pic * 16 / 9), pic).clip(RoundedCornerShape(12)), { contentScale: ContentScale.Crop, contentDescription: null }) : null,
        Column(M.weight(1), { verticalArrangement: gap(narrow ? 4 : 2) }, bare ? null : say(title, 13, SemiBold, WHITE, M, { maxLines: most }), under || bare ? stats(x, w) : null)); };
    const videos = (w, high) => { const k = Math.max(1, Math.floor(high / ((narrow ? 70 : 60) * S)));
      return Box(M.size(w, high), { contentAlignment: Alignment.CenterStart }, s.videos.length ? LazyColumn(M.fillMaxSize(), items(s.videos, { key: x => x.id }, x => row(x, w, high / k, M.fillMaxWidth().fillParentMaxHeight(1 / k)))) : say(ctx.loadError ? "No videos now" : "Videos to come", 13, Normal, K.soft, M, { maxLines: 2 })); };

    const root = (...nodes) => MaterialTheme({ colorScheme: { primary: ORANGE, onPrimary: BLACK } }, Surface({ color: Brush.linearGradient([K.top, K.mid, K.foot]), contentColor: WHITE }, Column(M.fillMaxSize().padding({ start: E, top: E, end: E }), nodes)));
    const top = Row(M.fillMaxWidth(), { horizontalArrangement: gap(8) }, island, big ? Column({ verticalArrangement: gap(8) }, dot, again(60)) : dot, narrow || big ? null : again(h));
    const left = H - 2 * E - tallIsland;   // the height under the island

    if (flat) return root(Row(M.fillMaxWidth(), { horizontalArrangement: gap(8), verticalAlignment: middle }, island, dot, time ? (on ? FilledIconButton(M.size(h), { onClick: action("stop") }, Icon("stopFilled", M.size(24), { contentDescription: "Stop" })) : keys(h, [PRESETS[0]])) : again(h)));
    if (narrow) {
      const tall = f === "tall", key = W >= 165 && (tall || !time), cap = Row(M.fillMaxWidth().height(32), { verticalAlignment: middle }, say(note, 13, Normal, K.soft, M.weight(1)), key ? again(32) : null);
      const mid = tall ? (time ? 64 : 4 + 8 + 6 + 17 * S) : 0, rest = left - 36 - (tall ? mid + 12 : 0), d = Math.min(56, (room - 8 * (picks.length - 1)) / picks.length, tall ? 56 : rest);
      const act = Box(M.fillMaxWidth().height(tall ? 64 : rest), { contentAlignment: center }, on ? stop(M.fillMaxWidth().height(tall ? 48 : Math.min(48, rest))) : Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, keys(d)));
      return root(top, Spacer(M.height(4)), cap, tall ? (time ? act : Column(Spacer(M.height(4)), bar(room, 8, BLACK), Spacer(M.height(6)), say(has ? goal : "Next goal", 13, SemiBold, WHITE))) : time ? act : videos(room, rest), tall ? [Spacer(M.height(12)), videos(room, rest)] : null);
    }
    const act = (w, high) => Box(M.size(w, high), { contentAlignment: center }, on ? Column(M.fillMaxWidth(), big ? null : [full || high < 96 ? null : say(until, 13, SemiBold, WHITE, M.padding({ bottom: 6 })), bar(w, 8, BLACK), Spacer(M.height(high < 80 ? 8 : 16))], stop(M.fillMaxWidth().height(48))) : Row({ horizontalArrangement: gap(16) }, keys(Math.min(high, 72, (w - 32) / 3))));
    if (big) return root(top, Spacer(M.height(12)), time ? [act(room, 64), Spacer(M.height(8))] : null, videos(room, left - 12 - (time ? 72 : 0) + 6));
    return root(top, Spacer(M.height(6)), time ? act(room, left - 6) : videos(room, left + 4));
  },
};

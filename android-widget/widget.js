// Imago on the Home screen: one light body at a time, a new one every 6 hours or at a tap.
const M = Modifier, P = ColorProvider, { Normal, Medium, SemiBold, Bold } = FontWeight;
const SITE = "https://git-thsjstn.github.io/Imago/", EVERY = 6 * 3600000;
// id, name, a short line, the tint of its strands
const SCENES = [
  ["chrysalis", "Chrysalis", "Spun from the core out", "#F0DFC4"],
  ["idol", "Idol", "Glows from the middle", "#E6AE88"],
  ["mask", "Mask", "A face made of rings", "#A9C4E4"],
  ["scarab", "Scarab", "Pours light into a bulb", "#F6E6CB"],
  ["regalia", "Regalia", "Gold throat, empty hood", "#E8BF62"],
  ["medusa", "Medusa", "Breathes with the kick", "#8EDCDC"],
  ["loom", "Loom", "String art in a ring", "#F0A9C0"],
  ["ridge", "Ridge", "Sound as a mountain", "#F2BC62"],
  ["helix", "Helix", "Two braided cords", "#A9C6FF"],
  ["lotus", "Lotus", "Opens ring by ring", "#E9A3CC"],
  ["seraph", "Seraph", "Six wings, one eye", "#EBDCC0"],
  ["pulsar", "Pulsar", "Throws rays on each hit", "#FF9A5C"],
  ["relic", "Relic", "One strand a moment", "#8FD3CF"],
];
const K = { ground: P("#050403", "#050403"), ink: P("#F9F2E6", "#F9F2E6"), soft: P("#C9BCA6", "#C9BCA6"), box: P("#241E17", "#241E17"), line: P("#4A4136", "#4A4136"), dark: P("#14100C", "#14100C") };

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const disc = (icon, says, onClick, fill, ink, size = 40) => FilledIconButton(M.size(size), { onClick, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const pill = (text, onClick, fill, ink, m, high, icon) => Button(m.height(high), { onClick, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: 12, end: 16 }) }, Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6)), say(text, 15, SemiBold));
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));

const shiftOf = ms => new Date(ms).getTimezoneOffset() * 60000;
const slot = ms => Math.floor((ms - shiftOf(ms)) / EVERY);
const startOf = (n, now) => n * EVERY + shiftOf(now);   // when slot n begins, by the phone's clock
const wrap = i => ((i % SCENES.length) + SCENES.length) % SCENES.length;
const link = s => openUrl(SITE + "#" + s[0]);
const body = (s, m) => Image(SITE + "widget/" + s[0] + ".jpg", m, { contentScale: ContentScale.Fit, contentDescription: s[1] + ", a body of light" });

widget = {
  initialState: { skip: 0 },
  refreshMinutes: 360,
  actions: {
    next(ctx) { ctx.state.skip = wrap(ctx.state.skip + 1); },
    pick(ctx, a) { ctx.state.skip = wrap(a.i - slot(ctx.now)); },
  },
  timeline(ctx) { return [1, 2, 3, 4].map(k => ({ at: startOf(slot(ctx.now) + k, ctx.now) + 1000, state: {} })); },
  leftOut: { small: ["pick"], wide: ["pick"], tall: ["pick"] },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, fs = ctx.fontScale, E = W < 150 || H < 130 ? 16 : 20, n = slot(ctx.now), i = wrap(n + ctx.state.skip), s = SCENES[i];
    const mid = { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(4) };
    const root = kid => MaterialTheme({ colorScheme: { primary: s[3], onPrimary: K.dark } }, Surface({ color: K.ground, contentColor: K.ink }, kid));
    const next = (size = 40) => disc("caretRight", "Next scene", action("next"), K.box, K.ink, size), openDisc = disc("play", "Open " + s[1] + " in Imago", link(s), s[3], K.dark);
    const buttons = room => Row(M.fillMaxWidth(), mid, room >= 156 * fs ? pill("Open", link(s), s[3], K.dark, M.weight(1), 40, "play") : openDisc, next());
    const place = say(i + 1 + " of " + SCENES.length, 13, Normal, K.soft);
    const nameSize = (room, most) => [34, 28, 20, 17].find(z => z <= most && s[1].length * 0.6 * z * Math.min(fs, 1.3) <= room) ?? 15;
    const words = (room, most, lines, more) => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) }, say(s[1], nameSize(room, most), Bold, K.ink), lines ? say(s[2], 15, Normal, K.soft, M, { maxLines: lines }) : null, more);
    const picture = m => Box(m.clickable(link(s)), { contentAlignment: Alignment.Center }, body(s, M.fillMaxSize()));
    // the scene at the end, its words and controls at the start: all of wide, the head of large
    const head = (h, m) => {
      const pw = Math.min(W * (W < 300 ? 0.4 : 0.46), h * 0.9), room = W - pw - E - 8;
      return Row(m.padding({ start: E, end: 8 }), { verticalAlignment: Alignment.CenterVertically }, Column(M.weight(1).fillMaxHeight().padding({ top: E, bottom: 12 }), words(room, h < 190 ? 20 : 34, 3, h >= 190 * fs ? place : null), Spacer(M.weight(1)), buttons(room)), picture(M.width(pw).fillMaxHeight()));
    };
    // what comes after, with the time at which each turns up by itself; a tap brings it now
    const clock = ms => new Intl.DateTimeFormat(ctx.locale, { weekday: W < 200 ? undefined : "short", hour: "numeric", hour12: ctx.units.hours === 12, ...(ctx.units.hours === 12 ? {} : { minute: "2-digit" }), timeZone: ctx.timeZone }).format(new Date(ms));
    const coming = Array.from({ length: SCENES.length - 1 }, (_, k) => ({ i: wrap(i + k + 1), at: startOf(n + k + 1, ctx.now) }));
    const list = (room, pitch = 40) => { const k = Math.min(fits(room, pitch, ctx), coming.length); return LazyColumn(M.weight(1), items(coming, { key: o => SCENES[o.i][0] }, o => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(action("pick", { i: o.i })), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, say(SCENES[o.i][1], 15, SemiBold, K.ink, M.weight(1)), W < 160 ? null : say(clock(o.at), 15, Normal, K.soft)))); };
    const title = say("Coming up", 15, Normal, K.soft);

    if (f === "small") {
      const thin = W < 165 * fs, name = say(s[1], 17, Bold, K.ink), foot = M.fillMaxWidth().padding({ start: E, end: 12, bottom: thin ? 8 : 16 });
      return root(Column(M.fillMaxSize(), picture(M.weight(1).fillMaxWidth().padding({ top: 8 })),
        thin ? Column(foot, say(s[1], nameSize(W - E - 12, 17), Bold, K.ink), Row(M.fillMaxWidth(), mid, Column(M.weight(1), place), next(36))) : Row(foot, mid, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(2) }, name, place), next())));
    }
    if (f === "wide" && H < 160) return root(Row(M.fillMaxSize().padding({ start: 8, end: 12 }), { ...mid, horizontalArrangement: Arrangement.spacedBy(12) }, picture(M.width(H * 0.84).fillMaxHeight()), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(2) }, say(s[1], 20, Bold, K.ink), place), next()));
    if (f === "wide") return root(head(H, M.fillMaxSize()));
    if (f === "tall") {
      const rest = H - W * 1.2 - (E + 12 + 48 + 12 + 90 + 12) * Math.min(fs, 1.3), more = rest >= 24 + 3 * 40 * fs;
      return root(Column(M.fillMaxSize(), picture((more ? M.height(W * 1.2) : M.weight(1)).fillMaxWidth().padding({ top: 12 })),
        Column((more ? M.weight(1) : M).fillMaxWidth().padding({ horizontal: E, bottom: 12 }), words(W - 2 * E, 28, 2, place), more ? [Spacer(M.height(12)), title, list(rest - 24)] : null, Spacer(M.height(8)), buttons(W - 2 * E))));
    }
    const headH = Math.round(Math.max(156, Math.min(H * 0.54, 340)));
    return root(Column(M.fillMaxSize(), head(headH, M.fillMaxWidth().height(headH)), Column(M.weight(1).fillMaxWidth().padding({ horizontal: E, top: 4, bottom: 8 }), title, list(H - headH - 12 - 18 * fs))));
  },
};

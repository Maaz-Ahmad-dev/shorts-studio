# Human-style burned-in subtitles: 1-3 words per caption, grouped like an editor would do it by hand.
# - short glue words (a, the, of, in, to, and...) ride with their neighbour ("a whole", "of the night")
# - long or punch words stand alone ("Strasbourg", "dancing...", "stop.")
# - a caption never crosses a sentence/comma break or a pause in the voice
# Timed to voice/words.json word boundaries, punctuation taken from voice/narration.txt.
# Usage: python make_subs.py [--end SECONDS] [--y 0.78]  -> subs.ass + subs_preview.txt next to this file
import json, os, re, argparse
HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("--end", type=float, default=None, help="time the picture cuts to black (default: last word + 0.6 s)")
ap.add_argument("--y", type=float, default=0.78, help="vertical centre as a fraction of frame height")
args = ap.parse_args()

words = json.load(open(os.path.join(HERE, "..", "voice", "words.json"), encoding="utf-8"))
text = open(os.path.join(HERE, "..", "voice", "narration.txt"), encoding="utf-8").read().split()

MAX_CHARS = 16      # longest caption incl. spaces (+2 when a glue word leads; 18 chars fit 1440 wide at font size 104)
MAX_WORDS = 3
PAUSE = 0.22        # a gap this long in the voice always starts a new caption
LONE_LEN = 9        # words this long (letters) always stand alone
# words that lean FORWARD onto the next word: never end a caption on one of these
FWD = set("""a an the of in on at to by for into onto with from about over under after before through
my your his her its our their this that these those no every each some any one two
is was were are am be been has had have will would can could should just very so too not
i we you he she they it don't can't couldn't won't didn't""".split())
# words that START a new thought: always open a new caption
CONJ = set("but and or then because until while when unless".split())
NUM = set("""one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen
seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million""".split())

norm = lambda s: re.sub(r"[^a-z0-9']", "", s.lower())
# word pairs that must stay in one caption (this short)
KEEP = {("san", "nicolas"), ("nicolas", "island"), ("juana", "maria"), ("blue", "dolphins"), ("whale", "bones"), ("group", "chat"), ("sixty", "miles"), ("one", "head"), ("seven", "weeks")}
# word pairs that must NOT share a caption (this short)
BREAK = {("dinner", "luckily"), ("hers", "like")}
letters = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
toks, j = [], 0
for w in words:                       # every words.json token consumes one or more narration tokens
    target, got, parts = letters(w["w"]), "", []
    while j < len(text) and len(got) < len(target):
        got += letters(text[j]); parts.append(text[j]); j += 1
    if got != target:
        raise SystemExit(f"alignment broke at {w['w']!r} vs {parts}")
    toks.append({"t": " ".join(parts), "s": w["s"], "e": w["e"]})

ends_break = lambda t: bool(re.search(r"[.,!?;:…\-—\"]$", t))
is_punch = lambda t: len(letters(t)) >= LONE_LEN or t.endswith(("!", "?", "...", "…"))
fwd = lambda t: norm(t) in FWD and not ends_break(t)

groups, cur = [], []
for k in toks:
    if cur:
        last = cur[-1]
        joined = " ".join(x["t"] for x in cur + [k])
        hard = ends_break(last["t"]) or k["s"] - last["e"] >= PAUSE or norm(k["t"]) in CONJ
        fits = len(cur) < MAX_WORDS and len(joined) <= MAX_CHARS
        if (norm(last["t"]), norm(k["t"])) in BREAK:
            groups.append(cur); cur = [k]; continue
        if (norm(last["t"]), norm(k["t"])) in KEEP:                 # names / fixed phrases never split ("Ig Nobel")
            want = True; fits = len(cur) < MAX_WORDS and len(joined) <= MAX_CHARS + 8; hard = hard and ends_break(last["t"])
        elif norm(last["t"]) in NUM and norm(k["t"]) in NUM:      # "fifteen eighteen" stays together
            want = True
        elif fwd(last["t"]):                                      # "the street", "were dancing", "the troublemaker:"
            want = True
            fits = len(cur) < MAX_WORDS and len(joined) <= MAX_CHARS + 2
        elif len(cur) == 1 and norm(last["t"]) in CONJ:           # "and couldn't", "but nobody"
            want = not is_punch(k["t"]) or len(joined) <= 12
        else:                                                     # two short plain words pair up
            long_ = lambda x: len(letters(x)) >= LONE_LEN
            want = len(cur) == 1 and len(joined) <= 11 and not long_(k["t"]) and not long_(last["t"])  # "Who did?", "locked up."
        if hard or not fits or not want:
            groups.append(cur); cur = []
    cur.append(k)
if cur: groups.append(cur)
# a KEEP pair split across captions with a lone word after it: move the pair's first word over ("rigged / it." -> "rigged it.")
for i in range(len(groups) - 1):
    g, n = groups[i], groups[i + 1]
    if len(g) > 1 and len(n) == 1 and (norm(g[-1]["t"]), norm(n[0]["t"])) in KEEP and n[0]["s"] - g[-1]["e"] < PAUSE:
        n.insert(0, g.pop())
# never leave a forward-leaning word dangling at the end of a caption: hand it to the next one
for i in range(len(groups) - 1):
    g, n = groups[i], groups[i + 1]
    while len(g) > 1 and fwd(g[-1]["t"]) and (norm(g[-1]["t"]), norm(n[0]["t"])) not in BREAK and len(n) <= MAX_WORDS and             len(" ".join(x["t"] for x in [g[-1]] + n)) <= MAX_CHARS + 2 and n[0]["s"] - g[-1]["e"] < PAUSE:
        n.insert(0, g.pop())

# a lone short word that flashes for a moment ("And", "Only") joins the caption after it when that still fits
i = 0
while i < len(groups) - 1:
    g, n = groups[i], groups[i + 1]
    if len(g) == 1 and (norm(g[0]["t"]), norm(n[0]["t"])) not in BREAK and len(letters(g[0]["t"])) <= 4 and n[0]["s"] - g[0]["s"] < 0.25 and len(" ".join(x["t"] for x in g + n)) <= MAX_CHARS + 6:
        groups[i + 1] = g + n; del groups[i]; continue
    i += 1

END = args.end if args.end else toks[-1]["e"] + 0.6
def ts(x):
    x = max(0.0, x); h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f"{h}:{m:02d}:{s:05.2f}"

Y = int(2560 * args.y)
pop = r"{\pos(720,%d)\fscx80\fscy80\t(0,90,\fscx105\fscy105)\t(90,150,\fscx100\fscy100)}" % Y
lines, preview = [], []
for i, g in enumerate(groups):
    s = g[0]["s"] - 0.03                                   # land just before the first word
    nxt = groups[i + 1][0]["s"] - 0.03 if i + 1 < len(groups) else END
    e = min(nxt - 0.02, g[-1]["e"] + 0.45, END)            # hold through short gaps, clear on pauses
    e = max(e, min(s + 0.15, nxt - 0.02))
    cap = " ".join(x["t"] for x in g)
    lines.append(f"Dialogue: 0,{ts(s)},{ts(e)},Word,,0,0,0,,{pop}{cap}")
    preview.append(f"{s:6.2f}  {cap}")

ass = """[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 2560
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Word,Arial Black,104,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,11,5,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(lines) + "\n"
open(os.path.join(HERE, "subs.ass"), "w", encoding="utf-8").write(ass)
open(os.path.join(HERE, "subs_preview.txt"), "w", encoding="utf-8").write("\n".join(preview) + "\n")
n1 = sum(1 for g in groups if len(g) == 1)
print(f"{len(toks)} words -> {len(groups)} captions ({n1} single, {len(groups)-n1} multi) -> subs.ass")

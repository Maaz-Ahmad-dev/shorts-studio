# Word-beat frames for story.ts: name -> (line index, word) from words.json (frame = start x 30).
import json, re
W = json.load(open("words.json"))
want = {
    "give": (0, "Give"), "paintbrush": (0, "paintbrush"), "convince": (1, "convince"), "fake": (1, "fake"), "body": (1, "body"),
    "y1998": (2, None), "scientists": (3, "scientists"), "sit": (3, "sit"), "volunteer": (3, "volunteer"), "table": (3, "table"),
    "real": (4, "real"), "wall": (4, "wall"), "sight": (4, "sight"), "front": (5, "front"), "rubber": (5, "rubber"),
    "stroke": (6, "stroke"), "paintbrushes": (6, "paintbrushes"), "same1": (7, "Same"), "same2": (8, "Same"), "speed": (8, "speed"),
    "ten": (9, "Ten"), "weird": (10, "weird"), "thirty": (11, "Thirty"), "touch": (12, "touch"), "rubber2": (12, "rubber"),
    "minute": (13, "minute"), "swear": (14, "swear"), "hers": (14, "hers"), "grabs": (15, "grabs"), "hammer": (15, "hammer"),
    "smashes": (16, "smashes"), "flinches": (17, "flinches"), "palms": (18, "palms"), "sweating": (18, "sweat"),
    "luckily": (19, "Luckily"), "fine": (19, "fine"), "unluckily": (20, None), "sure": (21, "sure"),
    "brain1": (22, "brain"), "directly": (22, "directly"), "guesses": (23, "guesses"), "eyes": (24, "eyes"), "exact": (24, "exact"),
    "skin": (24, "skin"), "trusts": (25, "trusts"), "ventriloquist": (26, "ventriloquist"), "puppet": (27, "puppet"),
    "voice": (28, "voice"), "mouth": (28, "mouth"), "today": (29, "Today"), "amputees": (29, "amputees"), "prosthetic": (29, "prosthetic"),
    "own": (29, "own"), "which": (30, "Which"), "guessing": (30, "guessing"), "hands": (30, "hands"), "are": (31, "Are"), "yours": (31, "yours"),
}
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
out = {}
for k, (ln, w) in want.items():
    c = [x for x in W if x["line"] == ln and (w is None or norm(x["w"]) == norm(w))]
    if not c: raise SystemExit(f"missing {k} {ln} {w}")
    out[k] = round(c[0]["s"] * 30)
lines = {}
for x in W: lines.setdefault(x["line"], [x["s"], x["e"]]); lines[x["line"]][1] = x["e"]
end = max(x["e"] for x in W)
print("export const W = {")
print("  " + ", ".join(f"{k}: {v}" for k, v in out.items()) + ",")
print("};")
print("// line starts:", {k: round(v[0] * 30) for k, v in lines.items()})
print("// voice ends at frame", round(end * 30))
total = round(end * 30) + 45
json.dump({"W": out, "TOTAL": total, "BLACK": total - 15}, open("beats.json", "w"), indent=1)
print("TOTAL", total)

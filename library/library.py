"""Reusable-asset library tracker for the stickman-figures shorts.

LIBRARY.xlsx (next to this file) is the tracker; open it in Excel any time.
Sheets: Items (one row per reusable thing), Usage log (one row per reuse), Rules.

  python library.py list [--type set] [--q "room lab"]   # what we have (newest first)
  python library.py recent [N]                            # what the last N shorts used/made (default 3)
  python library.py show ID                               # one item in full
  python library.py add --type set --name "..." --what "..." --where "sets/x.ts.txt" \
        --made-for "2026-12-09 Title" [--effort High] [--tags "indoor,lab"] [--notes "..."]
  python library.py use ID "2026-12-09 Title" restyled ["what changed"]   # how = as-is | restyled | parts
  python library.py bulk items.json                       # add many (list of objects with the add fields)
"""
import argparse, datetime, json, os, sys
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
XLSX = os.path.join(HERE, "LIBRARY.xlsx")
COLS = ["ID", "Type", "Name", "What it is", "Where (file : symbol)", "Made for", "Made on",
        "Build effort", "Times reused", "Reused in", "Last used", "Tags", "Notes"]
WIDTH = [8, 10, 26, 60, 46, 34, 11, 11, 11, 40, 11, 26, 50]
LOG = ["Date", "Short", "ID", "Item", "How", "What changed"]
PREFIX = {"set": "SET", "character": "CHR", "prop": "PRP", "fx": "FX", "sound": "SND",
          "music": "MUS", "engine": "ENG", "tool": "TL", "scene": "SCN"}
RULES = [
    "START of every short (after the script is approved, before the shot plan): run `python library.py list` and `recent`, shortlist what fits.",
    "Reuse to save TIME, never at the cost of the story looking the same as an earlier short.",
    "Main characters are always new (new outfit colours, hair, face). Extras, crowds, fx cards, props, SFX and tools can be reused freely.",
    "A set used in either of the last 2 shorts may not come back as-is: restyle it (palette, layout, light/time of day, new hero props, new camera angles) or build a new one.",
    "Any set or scene reused as-is at most once every 5 shorts. Prefer 'parts' (walls, furniture, a kit prop) over whole rooms.",
    "Every short keeps at least one NEW signature element (a set, prop or effect the channel has not shown before).",
    "Music: never reuse the same section/chord plan in back-to-back shorts; vary bpm, key and style.",
    "END of every short (after delivery, before recycling the code): snapshot the engine folder into engine/, extract any new set block into sets/, copy make_sound.py into sound/, add a row per new item, and log every reuse with `use`.",
]


def today(): return datetime.date.today().isoformat()


def fresh():
    wb = Workbook(); ws = wb.active; ws.title = "Items"; ws.append(COLS)
    lg = wb.create_sheet("Usage log"); lg.append(LOG)
    ru = wb.create_sheet("Rules"); ru.append(["How to use the library wisely"])
    for r in RULES: ru.append([r])
    return wb


def style(wb):
    hdr = PatternFill("solid", fgColor="2F4F7A"); white = Font(bold=True, color="FFFFFF")
    for name, widths in (("Items", WIDTH), ("Usage log", [11, 34, 8, 30, 10, 60]), ("Rules", [140])):
        ws = wb[name]
        for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
        for c in ws[1]: c.fill = hdr; c.font = white
        ws.freeze_panes = "A2"
        for row in ws.iter_rows(min_row=2):
            for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
    wb["Items"].auto_filter.ref = wb["Items"].dimensions


def load():
    return load_workbook(XLSX) if os.path.exists(XLSX) else fresh()


def save(wb):
    style(wb)
    try: wb.save(XLSX)
    except PermissionError: sys.exit("LIBRARY.xlsx is open in Excel: close it and run again.")


def rows(wb):
    ws = wb["Items"]
    return [dict(zip(COLS, [c.value for c in r])) | {"_row": r[0].row} for r in ws.iter_rows(min_row=2) if r[0].value]


def next_id(wb, typ):
    p = PREFIX.get(typ, "ITM"); n = 0
    for r in rows(wb):
        if str(r["ID"]).startswith(p + "-"): n = max(n, int(str(r["ID"]).split("-")[1]))
    return f"{p}-{n + 1:02d}"


def add(wb, a):
    typ = a["type"].lower()
    if typ not in PREFIX: sys.exit(f"type must be one of {list(PREFIX)}")
    for r in rows(wb):
        if r["Name"] == a["name"] and r["Type"] == typ:
            print(f"skip (exists): {r['ID']} {a['name']}"); return r["ID"]
    iid = next_id(wb, typ)
    wb["Items"].append([iid, typ, a["name"], a.get("what", ""), a.get("where", ""), a.get("made_for", ""),
                        a.get("made_on") or today(), a.get("effort", ""), 0, "", "", a.get("tags", ""), a.get("notes", "")])
    print(f"added {iid}  {a['name']}"); return iid


def main():
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    l = sp.add_parser("list"); l.add_argument("--type"); l.add_argument("--q")
    r = sp.add_parser("recent"); r.add_argument("n", nargs="?", type=int, default=3)
    s = sp.add_parser("show"); s.add_argument("id")
    ad = sp.add_parser("add")
    for k in ("type", "name"): ad.add_argument("--" + k, required=True)
    for k in ("what", "where", "made-for", "made-on", "effort", "tags", "notes"): ad.add_argument("--" + k, default="")
    u = sp.add_parser("use"); u.add_argument("id"); u.add_argument("short"); u.add_argument("how", choices=["as-is", "restyled", "parts"]); u.add_argument("changed", nargs="?", default="")
    b = sp.add_parser("bulk"); b.add_argument("json")
    a = ap.parse_args(); wb = load()

    if a.cmd == "list":
        q = (a.q or "").lower().split()
        for it in sorted(rows(wb), key=lambda x: str(x["Made on"]), reverse=True):
            if a.type and it["Type"] != a.type: continue
            blob = " ".join(str(v) for v in it.values()).lower()
            if q and not all(w in blob for w in q): continue
            last = f" | last used {it['Last used']}" if it["Last used"] else ""
            print(f"{it['ID']:7} {it['Type']:9} {it['Name']}  [made {it['Made on']} for {it['Made for']}; reused {it['Times reused'] or 0}x{last}]\n        {it['What it is']}\n        -> {it['Where (file : symbol)']}")
        return
    if a.cmd == "show":
        for it in rows(wb):
            if it["ID"] == a.id:
                for k in COLS: print(f"{k}: {it[k]}")
        return
    if a.cmd == "recent":
        shorts = {}
        for it in rows(wb): shorts.setdefault(str(it["Made for"]), []).append(f"made {it['ID']} {it['Name']}")
        for row in wb["Usage log"].iter_rows(min_row=2, values_only=True):
            if row[0]: shorts.setdefault(str(row[1]), []).append(f"{row[4]} {row[2]} {row[3]}")
        for name in sorted((k for k in shorts if k[:4].isdigit()), reverse=True)[:a.n]:
            print(name); [print("   ", x) for x in shorts[name]]
        print("\nVariety rule: whole sets/scenes in these shorts may only come back restyled.")
        return
    if a.cmd == "add":
        add(wb, {k.replace("-", "_"): v for k, v in vars(a).items()}); save(wb); return
    if a.cmd == "bulk":
        for it in json.load(open(a.json, encoding="utf-8")): add(wb, it)
        save(wb); return
    if a.cmd == "use":
        ws = wb["Items"]
        for it in rows(wb):
            if it["ID"] == a.id:
                n = (it["Times reused"] or 0) + 1; rr = it["_row"]
                d = a.short[:10] if a.short[:4].isdigit() and a.short[4:5] == "-" else today()
                ws.cell(rr, COLS.index("Times reused") + 1, n)
                used = [x for x in str(it["Reused in"] or "").split("; ") if x] + [f"{a.short} ({a.how})"]
                ws.cell(rr, COLS.index("Reused in") + 1, "; ".join(used))
                ws.cell(rr, COLS.index("Last used") + 1, max(d, str(it["Last used"] or "")))
                wb["Usage log"].append([d, a.short, a.id, it["Name"], a.how, a.changed])
                save(wb); print(f"logged {a.id} -> {a.short} ({a.how}), reused {n}x"); return
        sys.exit(f"no item {a.id}")


if __name__ == "__main__":
    main()

# Reusable asset library

Things that took a long time to build (sets, characters, fx cards, sound kits, tools, whole engine snapshots), kept so later shorts don't rebuild them.

- `LIBRARY.xlsx`: the tracker. **Items** (what we have, where it lives, how often it was reused), **Usage log** (every reuse), **Rules** (how to reuse without the shorts looking the same).
- `library.py`: reads and updates the tracker (`list`, `recent`, `show`, `add`, `use`, `bulk`). Close the xlsx in Excel before running it.
- `engine/<date> <Title>/`: full `src/videos/<name>` snapshot of a finished short (the engine is cumulative: the newest snapshot holds every outfit, face, prop and fx made so far).
- `sets/*.ts.txt`: world.ts set blocks (paste in place of the current set block, before `private shotSun(`). Each row in the tracker says which story exports the block needs.
- `sound/<short>_make_sound.py`: SFX + music kits. `tools/`: voice, beat and render helpers. Files here have `<ENGINE>` in place of the local ffmpeg path: fix it when copying.
- `tools/*.sh` stay local only (they hold this computer's paths) and are not on GitHub.

The older set blocks are also still in `../sets/` (kept for the short that is in production); this folder is the one to use from now on.

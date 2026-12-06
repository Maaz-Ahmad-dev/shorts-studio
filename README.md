# Shorts studio

Vertical cartoon shorts made with Remotion + three.js: painted 3D sets with ink lines, cartoon cards and rigged 3D characters.

- `src/videos/<name>/`: one folder per short (story, world, cast). `src/Root.tsx` registers the compositions.
- `shorts/<name>/`: the short's voice, sound (`audio/mix.wav`) and burned-in captions (`subs/subs.ass`).
- `public/rig/`: rigged 3D characters and animations by Quaternius (CC0 1.0).
- `.github/workflows/render.yml`: renders the short named in `render.json` on GitHub's servers in parallel chunks, then
  joins them, burns in the captions and adds the sound. The finished MP4 is a download on the workflow run page.

Render in the cloud: edit `render.json` and push, or run "Render short" from the Actions tab.

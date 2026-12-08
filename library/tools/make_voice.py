# Acted, line-by-line edge-tts narration. Each line has its own rate/pitch/volume and the gap after it.
import asyncio, json, subprocess, os, edge_tts, numpy as np
from scipy.io import wavfile
VOICE = "en-US-AndrewMultilingualNeural"
FF = r"<ENGINE>/out/ffbin/ffmpeg.exe"  # LIBRARY COPY: set to the engine's pirate/out/ffbin/ffmpeg.exe when you copy this file
SR = 48000
lines = json.load(open("lines.json", encoding="utf-8"))
os.makedirs("parts", exist_ok=True)
async def gen(i, L):
    ck = f"parts/{i:02d}.json"
    if os.path.exists(ck):
        c = json.load(open(ck))
        if c["t"] == L["t"] and c["rate"] == L["rate"] and c["pitch"] == L["pitch"]: return c["words"]
    for k in range(5):
        try:
            w = await gen1(i, L)
            json.dump({"t": L["t"], "rate": L["rate"], "pitch": L["pitch"], "words": w}, open(ck, "w"))
            return w
        except Exception as e: print('retry', i, k, type(e).__name__); await asyncio.sleep(2 + 2*k)
    raise SystemExit('tts failed')
async def gen1(i, L):
    c = edge_tts.Communicate(L["t"], L.get("v", VOICE), rate=L["rate"], pitch=L["pitch"], volume=L.get("vol", "+0%"), boundary="WordBoundary")
    words = []
    with open(f"parts/{i:02d}.mp3", "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"w": ch["text"], "s": ch["offset"]/1e7, "e": (ch["offset"]+ch["duration"])/1e7})
    return words
def load(i):
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", f"parts/{i:02d}.mp3", "-ac", "1", "-ar", str(SR), f"parts/{i:02d}.wav"], check=True)
    _, a = wavfile.read(f"parts/{i:02d}.wav"); return a.astype(np.float32)/32768
async def main():
    LEAD = 0.5
    out, allw, t = [], [], LEAD
    out.append(np.zeros(int(LEAD*SR)))
    for i, L in enumerate(lines):
        w = await gen(i, L); a = load(i)
        # trim leading/trailing silence (keep 40 ms), shift word times
        nz = np.where(np.abs(a) > 0.01)[0]; s0 = max(0, nz[0]-int(.04*SR)); s1 = min(len(a), nz[-1]+int(.06*SR))
        a = a[s0:s1]; off = t - s0/SR
        if L.get("robot"):  # robot voice: ring modulation + light bit-crush + a metallic comb echo
            tt = np.arange(len(a)) / SR; a = 0.55 * a + 0.45 * a * np.sin(2 * np.pi * 70 * tt)
            a = np.round(a * 48) / 48; d = int(0.006 * SR); a = a + 0.35 * np.concatenate([np.zeros(d), a[:-d]])
        for x in w: allw.append({"w": x["w"], "s": round(x["s"]+off, 4), "e": round(x["e"]+off, 4), "line": i})
        out.append(a); t += len(a)/SR
        g = np.zeros(int(L["gap"]*SR)); out.append(g); t += L["gap"]
    out.append(np.zeros(int(0.3*SR)))
    wavfile.write("voice_raw.wav", SR, (np.concatenate(out)*32767).astype(np.int16))
    json.dump(allw, open("words.json", "w"), indent=0)
    open("narration.txt", "w", encoding="utf-8").write("\n".join(L["t"] for L in lines) + "\n")
    print(len(allw), "words, voice ends", round(t, 2))
asyncio.run(main())
# studio polish: rumble cut, warmth, presence, de-harsh, gentle compression, tiny room, loudness
af = ("highpass=f=75,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=2.5,equalizer=f=7500:t=q:w=2:g=-2,"
      "acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,"
      "aecho=0.8:0.25:18|31:0.10|0.06,loudnorm=I=-16:TP=-1.5:LRA=9")
subprocess.run([FF, "-y", "-loglevel", "error", "-i", "voice_raw.wav", "-af", af, "-ar", str(SR), "voice.wav"], check=True)
print("voice.wav done")

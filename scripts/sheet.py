import sys
from PIL import Image
pre, fs, out = sys.argv[1], [int(x) for x in sys.argv[2].split(",")], sys.argv[3]
n = len(fs); cols = 6; rows = (n + cols - 1) // cols
s = Image.new("RGB", (cols * 270, rows * 480), "white")
for i, f in enumerate(fs):
    s.paste(Image.open(f"{pre}{f}.jpg").resize((270, 480)), ((i % cols) * 270, (i // cols) * 480))
s.save(out, quality=85)

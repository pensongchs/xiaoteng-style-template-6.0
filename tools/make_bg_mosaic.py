"""样片背景拼图总览：每段一格 = 该段背景素材画面（本期 public/video/ep/<期名>/<tag>.mp4 第 4 秒）+ 段号/组件/主题/文案。
用法：python3 tools/make_bg_mosaic.py <段表.json> <输出.jpg> <标题>"""
import json, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
rows = json.load(open(sys.argv[1])); out = sys.argv[2]; title = sys.argv[3]
W, H, CAP, COLS = 576, 324, 112, 5
B = ImageFont.truetype('public/fonts/AlibabaHealth-Bold.ttf', 26); R = ImageFont.truetype('public/fonts/AlibabaHealth-Regular.ttf', 20); T = ImageFont.truetype('public/fonts/AlibabaHealth-Bold.ttf', 40)
n = len(rows); rws = (n + COLS - 1) // COLS
img = Image.new('RGB', (COLS * W + (COLS + 1) * 16, 96 + rws * (H + CAP + 16) + 16), (11, 18, 29)); d = ImageDraw.Draw(img)
d.text((16, 26), title, font=T, fill=(243, 223, 178))
for k, r in enumerate(rows):
    fr = f"/tmp/mos_{r['bg']}.jpg"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '4', '-i', r['src'], '-frames:v', '1', '-vf', f'scale={W}:{H}', fr], check=True)
    x = 16 + (k % COLS) * (W + 16); y = 96 + (k // COLS) * (H + CAP + 16)
    img.paste(Image.open(fr), (x, y))
    d.rectangle([x, y + H, x + W, y + H + CAP], fill=(20, 30, 46))
    d.text((x + 14, y + H + 10), f"{r['i']:02d}  {r['bg']} · {r['topic']}", font=B, fill=(243, 223, 178))
    d.text((x + 14, y + H + 46), r['id'], font=R, fill=(156, 196, 255))
    p = r['para'].replace(' / ', ' ')
    d.text((x + 14, y + H + 76), p if len(p) <= 26 else p[:25] + '…', font=R, fill=(220, 230, 244))
img.save(out, quality=88); print(out, img.size)

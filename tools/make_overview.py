"""总览大图：42 个组件主帧排成 7 列 × 6 行，每格下方标编号、英文名、中文名、类别。"""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
meta = json.load(open(os.path.join(src, 'meta.json')))
COLS = 7 if len(meta) <= 42 else 8
CW, CH, LAB, PAD = 480, 270, 64, 16
rows = (len(meta) + COLS - 1) // COLS
W, H = COLS * (CW + PAD) + PAD, 150 + rows * (CH + LAB + PAD) + PAD
im = Image.new('RGB', (W, H), (9, 15, 24)); d = ImageDraw.Draw(im)
fd = 'public/fonts/'
fb = ImageFont.truetype(fd + 'AlibabaHealth-Bold.ttf', 26); fr = ImageFont.truetype(fd + 'AlibabaHealth-Regular.ttf', 20)
ft = ImageFont.truetype(fd + 'JiangChengLvDongSong.ttf', 54); fn = ImageFont.truetype(fd + 'ArialBold.ttf', 26)
CATC = {'卡片': (226, 194, 133), '数据': (240, 138, 75), '地图': (63, 200, 176), '文字': (156, 196, 255), '转场': (224, 122, 142), '结构': (243, 223, 178), '房产元素': (142, 230, 213)}
d.text((PAD + 4, 40), f'MG 组件总览（{len(meta)} 个）', font=ft, fill=(245, 248, 252))
x0 = W - PAD
for cat, c in reversed(list(CATC.items())):
    w = d.textlength(cat, font=fr) + 40; x0 -= w + 16
    d.rounded_rectangle((x0, 62, x0 + w, 96), 17, outline=c, width=2); d.text((x0 + 20, 66), cat, font=fr, fill=c)
for i, m in enumerate(meta):
    x, y = PAD + (i % COLS) * (CW + PAD), 150 + (i // COLS) * (CH + LAB + PAD)
    t = Image.open(os.path.join(src, f"{m['no']:02d}.jpg")).resize((CW, CH), Image.LANCZOS); im.paste(t, (x, y))
    c = CATC[m['cat']]
    d.rectangle((x, y + CH, x + CW, y + CH + LAB), fill=(16, 24, 38)); d.rectangle((x, y + CH, x + 4, y + CH + LAB), fill=c)
    d.text((x + 14, y + CH + 8), f"{m['no']:02d}", font=fn, fill=c)
    title, sz = f"{m['name']} · {m['cn']}", 26
    while sz > 16 and d.textlength(title, font=ImageFont.truetype(fd + 'AlibabaHealth-Bold.ttf', sz)) > CW - 66: sz -= 1
    d.text((x + 56, y + CH + 6 + (26 - sz) // 2), title, font=ImageFont.truetype(fd + 'AlibabaHealth-Bold.ttf', sz), fill=(245, 248, 252))
    use = m['use']
    while d.textlength(f"{m['cat']} ｜ {use}", font=fr) > CW - 66: use = use[:-2] + '…'
    d.text((x + 56, y + CH + 38), f"{m['cat']} ｜ {use}", font=fr, fill=(176, 190, 210))
im.save(out, quality=88); print(out, im.size)

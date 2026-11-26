#!/usr/bin/env python3
"""v6.0.3：代码生成的户型线稿（无任何数字 / 文字），黑金蓝配色，替换 public/art/floorplan.png。
用法：python3 tools/gen_floorplan.py [输出路径]   （依赖 Pillow；4 倍超采样后缩小抗锯齿）"""
import sys
from PIL import Image, ImageDraw
W, H, S = 2850, 2370, 2
BG = (14, 22, 38); NAVY = (22, 36, 60); TEAL = (24, 52, 64); WARM = (46, 40, 30)
WALL = (220, 234, 255); THIN = (156, 196, 255); GOLD = (226, 194, 133); GOLDHI = (243, 223, 178); FURN = (120, 150, 190)
im = Image.new('RGB', (W * S, H * S), BG); d = ImageDraw.Draw(im)
k = lambda *v: [int(x * S) for x in v]
# 细网格（图纸感）
for x in range(0, W, 60): d.line(k(x, 0, x, H), fill=(18, 28, 46), width=S)
for y in range(0, H, 60): d.line(k(0, y, W, y), fill=(18, 28, 46), width=S)
X0, Y0, X1, Y1 = 230, 260, 2620, 2110  # 外墙
rooms = [  # (x0,y0,x1,y1,fill)
  (X0, Y0, 900, 1000, TEAL),      # 厨房 + 餐
  (900, Y0, 1500, 760, NAVY),     # 卫
  (1500, Y0, 2620, 1000, NAVY),   # 次卧
  (X0, 1000, 1000, 2110, NAVY),   # 主卧
  (1000, 1000, 2100, 2110, WARM), # 客厅（重点）
  (2100, 1000, 2620, 1560, TEAL), # 书房
  (2100, 1560, 2620, 2110, NAVY), # 次卧2
  (900, 760, 1500, 1000, BG),     # 过道
]
for x0, y0, x1, y1, c in rooms: d.rectangle(k(x0, y0, x1, y1), fill=c)
# 阳台
d.rectangle(k(1000, 2110, 2100, 2240), fill=(20, 30, 50)); d.rectangle(k(1000, 2110, 2100, 2240), outline=THIN, width=3 * S)
# 家具（简笔）
def rr(x0, y0, x1, y1, r=18, c=FURN, w=3): d.rounded_rectangle(k(x0, y0, x1, y1), radius=r * S, outline=c, width=w * S)
rr(330, 1180, 830, 1700); rr(330, 1180, 830, 1290, 12); rr(390, 1220, 510, 1270, 10); rr(650, 1220, 770, 1270, 10)   # 主卧床
rr(1650, 380, 2050, 760); rr(1650, 380, 2050, 470, 12)                                                                  # 次卧床
rr(2200, 1680, 2520, 1980); rr(2200, 1680, 2520, 1760, 12)                                                              # 次卧2床
rr(1150, 1700, 1950, 1880, 30); rr(1150, 1560, 1240, 1880, 20)                                                          # 沙发
rr(1360, 1380, 1740, 1560, 14)                                                                                          # 茶几
d.line(k(1120, 1080, 1620, 1080), fill=FURN, width=5 * S)                                                              # 电视柜
rr(330, 360, 800, 470, 8); rr(330, 470, 440, 900, 8)                                                                    # 橱柜 L 形
for cx, cy in [(620, 720), (720, 720)]: d.ellipse(k(cx - 40, cy - 40, cx + 40, cy + 40), outline=FURN, width=3 * S)    # 餐椅
rr(500, 640, 840, 800, 10)                                                                                              # 餐桌
rr(1000, 360, 1180, 560, 40); d.ellipse(k(1300, 380, 1420, 520), outline=FURN, width=3 * S); rr(1220, 600, 1440, 700, 10)  # 卫浴
rr(2180, 1080, 2540, 1200, 8); d.ellipse(k(2310, 1250, 2410, 1350), outline=FURN, width=3 * S)                         # 书桌
# 内墙
inner = [((900, Y0), (900, 1000)), ((1500, Y0), (1500, 1000)), ((900, 760), (1500, 760)), ((X0, 1000), (1000, 1000)), ((1500, 1000), (2620, 1000)),
         ((1000, 1000), (1000, 2110)), ((2100, 1000), (2100, 2110)), ((2100, 1560), (2620, 1560))]
for (a, b) in inner: d.line(k(*a, *b), fill=WALL, width=14 * S)
# 门洞（擦墙）+ 门弧
doors = [(1000, 1300, 'v', 110), (2100, 1250, 'v', 110), (2100, 1800, 'v', 110), (1100, 760, 'h', 100), (1700, 1000, 'h', 110), (600, 1000, 'h', 110)]
for x, y, o, L in doors:
  if o == 'v': d.line(k(x, y, x, y + L), fill=BG, width=18 * S); d.arc(k(x - L, y, x + L, y + 2 * L), 270, 360, fill=THIN, width=2 * S); d.line(k(x, y, x + L, y), fill=THIN, width=2 * S)
  else: d.line(k(x, y, x + L, y), fill=BG, width=18 * S); d.arc(k(x, y - L, x + 2 * L, y + L), 90, 180, fill=THIN, width=2 * S); d.line(k(x, y, x, y + L), fill=THIN, width=2 * S)
# 外墙
d.rectangle(k(X0, Y0, X1, Y1), outline=WALL, width=22 * S)
# 窗（外墙双细线）
for x0, x1 in [(380, 760), (1700, 2400)]: d.rectangle(k(x0, Y0 - 11, x1, Y0 + 11), fill=BG); d.line(k(x0, Y0 - 6, x1, Y0 - 6), fill=THIN, width=3 * S); d.line(k(x0, Y0 + 6, x1, Y0 + 6), fill=THIN, width=3 * S)
for y0, y1 in [(1150, 1800)]: d.rectangle(k(X0 - 11, y0, X0 + 11, y1), fill=BG); d.line(k(X0 - 6, y0, X0 - 6, y1), fill=THIN, width=3 * S); d.line(k(X0 + 6, y0, X0 + 6, y1), fill=THIN, width=3 * S)
d.rectangle(k(1060, Y1 - 11, 2040, Y1 + 11), fill=BG); d.line(k(1060, Y1 - 6, 2040, Y1 - 6), fill=GOLDHI, width=3 * S); d.line(k(1060, Y1 + 6, 2040, Y1 + 6), fill=GOLDHI, width=3 * S)
# 客厅重点：金色内描边 + 角标
d.rectangle(k(1030, 1030, 2070, 2080), outline=GOLD, width=4 * S)
for cx, cy, sx, sy in [(1030, 1030, 1, 1), (2070, 1030, -1, 1), (1030, 2080, 1, -1), (2070, 2080, -1, -1)]:
  d.line(k(cx, cy, cx + 90 * sx, cy), fill=GOLDHI, width=8 * S); d.line(k(cx, cy, cx, cy + 90 * sy), fill=GOLDHI, width=8 * S)
# 指北针（纯图形，不写 N）
cx, cy = 2700, 160; d.ellipse(k(cx - 60, cy - 60, cx + 60, cy + 60), outline=THIN, width=3 * S); d.polygon(k(cx, cy - 52, cx - 18, cy + 10, cx + 18, cy + 10), fill=GOLD)
# 尺寸线（只有线和端点，不写数字）
for x0, x1 in [(X0, 900), (900, 1500), (1500, 2620)]:
  d.line(k(x0, 170, x1, 170), fill=(90, 120, 160), width=2 * S); d.line(k(x0, 150, x0, 190), fill=(90, 120, 160), width=2 * S); d.line(k(x1, 150, x1, 190), fill=(90, 120, 160), width=2 * S)
im = im.resize((W, H), Image.LANCZOS)
im.save(sys.argv[1] if len(sys.argv) > 1 else 'public/art/floorplan.png', optimize=True)

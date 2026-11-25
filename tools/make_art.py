"""生成测试包自绘素材：交通路网底图（深墨蓝，自绘，非原片素材）、模糊压暗城市底图。"""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'public' / 'art'
random.seed(7)
S = 2  # supersample over 1920x1080 -> output 2400x1350 after downscale
W, H = 1920, 1080
OUT_W, OUT_H = 2400, 1350
def P(x, y): return (x * S * OUT_W / W, y * S * OUT_H / H)
CW, CH = OUT_W * S, OUT_H * S
img = Image.new('RGB', (CW, CH), (9, 15, 25))
d = ImageDraw.Draw(img, 'RGBA')
k = S * OUT_W / W

def bez(p0, p1, p2, p3, n=80):
    pts = []
    for i in range(n + 1):
        t = i / n
        x = (1-t)**3*p0[0] + 3*(1-t)**2*t*p1[0] + 3*(1-t)*t**2*p2[0] + t**3*p3[0]
        y = (1-t)**3*p0[1] + 3*(1-t)**2*t*p1[1] + 3*(1-t)*t**2*p2[1] + t**3*p3[1]
        pts.append((x, y))
    return pts

# river band
river_c = bez((-100, 820), (520, 640), (1100, 1020), (2050, 700), 200)
def offset(pts, dist):
    out = []
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i-1)]; b = pts[min(len(pts)-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1
        out.append((x - dy/L*dist, y + dx/L*dist))
    return out
top, bot = offset(river_c, -46), offset(river_c, 46)
def below_river(x, y):
    # find nearest center sample by x
    best = min(river_c, key=lambda p: abs(p[0]-x))
    return y > best[1]

# blocks: two grids with different angles on either side of the river
def grid_lines(angle, spacing, region):
    ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    lines = []
    R = 2600
    for off in range(-R, R, spacing):
        for dirv in (0, 1):
            if dirv == 0:
                p0 = (960 + off*ca - R*sa, 540 + off*sa + R*ca)
                p1 = (960 + off*ca + R*sa, 540 + off*sa - R*ca)
            else:
                p0 = (960 - R*ca + off*-sa, 540 - R*sa + off*ca)
                p1 = (960 + R*ca + off*-sa, 540 + R*sa + off*ca)
            lines.append((p0, p1))
    return lines

# building texture: small filled quads per region
for region, angle in (('up', 11), ('down', -17)):
    ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    sp = 64
    for i in range(-40, 40):
        for j in range(-30, 30):
            cx = 960 + i*sp*ca - j*sp*sa
            cy = 540 + i*sp*sa + j*sp*ca
            if not (-80 < cx < 2000 and -80 < cy < 1160): continue
            if (region == 'up') == below_river(cx, cy): continue
            best = min(river_c, key=lambda p: abs(p[0]-cx))
            if abs(cy - best[1]) < 70: continue
            # 2-4 buildings in block
            for _ in range(random.randint(2, 4)):
                bw, bh = random.uniform(10, 24), random.uniform(10, 24)
                ox, oy = random.uniform(-18, 18), random.uniform(-18, 18)
                corners = [(-bw/2, -bh/2), (bw/2, -bh/2), (bw/2, bh/2), (-bw/2, bh/2)]
                pts = [P(cx + ox + x*ca - y*sa, cy + oy + x*sa + y*ca) for x, y in corners]
                g = random.randint(0, 10)
                d.polygon(pts, fill=(22+g, 33+g, 50+g, 255))
    # streets
    for p0, p1 in grid_lines(angle, sp, region):
        # clip by sampling segments
        N = 120
        seg = []
        for t in range(N + 1):
            x = p0[0] + (p1[0]-p0[0])*t/N; y = p0[1] + (p1[1]-p0[1])*t/N
            ok = (region == 'up') != below_river(x, y)
            best = min(river_c[::4], key=lambda p: abs(p[0]-x))
            ok = ok and abs(y - best[1]) > 60
            if ok: seg.append(P(x, y))
            else:
                if len(seg) > 1: d.line(seg, fill=(120, 150, 196, 34), width=int(1.4*k))
                seg = []
        if len(seg) > 1: d.line(seg, fill=(120, 150, 196, 34), width=int(1.4*k))

# parks
for poly in ([(300, 300), (470, 270), (520, 420), (340, 450)], [(1380, 880), (1560, 860), (1600, 1000), (1400, 1020)], [(1480, 220), (1640, 240), (1620, 360), (1470, 340)]):
    d.polygon([P(*p) for p in poly], fill=(13, 29, 34, 255))
# river
d.polygon([P(*p) for p in top] + [P(*p) for p in reversed(bot)], fill=(13, 30, 50, 255))
d.line([P(*p) for p in top], fill=(110, 150, 210, 60), width=int(2*k))
d.line([P(*p) for p in bot], fill=(110, 150, 210, 60), width=int(2*k))
# arterials
arts = [
    bez((-50, 200), (600, 260), (1300, 140), (1980, 260)),
    bez((-50, 980), (500, 900), (1400, 1100), (1980, 950)),
    bez((420, -40), (520, 400), (300, 800), (460, 1120)),
    bez((1500, -40), (1380, 380), (1620, 760), (1480, 1120)),
    bez((-40, 520), (700, 470), (1200, 600), (1980, 480)),
]
for a in arts:
    d.line([P(*p) for p in a], fill=(160, 190, 235, 70), width=int(5*k))
    d.line([P(*p) for p in a], fill=(200, 222, 255, 110), width=int(2*k))
# ring road
ring = [(960 + 620*math.cos(t/200*2*math.pi), 560 + 360*math.sin(t/200*2*math.pi)) for t in range(201)]
d.line([P(*p) for p in ring], fill=(160, 190, 235, 60), width=int(6*k))
d.line([P(*p) for p in ring], fill=(210, 228, 255, 105), width=int(2.2*k))
# bridges over river
for bx in ():
    best = min(river_c, key=lambda p: abs(p[0]-bx))
    d.line([P(bx-8, best[1]-70), P(bx+8, best[1]+70)], fill=(200, 222, 255, 120), width=int(3*k))

img = img.resize((OUT_W, OUT_H), Image.LANCZOS)
# vignette
vig = Image.new('L', (OUT_W, OUT_H), 0)
vd = ImageDraw.Draw(vig)
for i in range(60):
    t = i/60
    vd.ellipse([OUT_W*(-.25+.22*t), OUT_H*(-.35+.30*t), OUT_W*(1.25-.22*t), OUT_H*(1.35-.30*t)], fill=int(255*t))
vig = vig.filter(ImageFilter.GaussianBlur(80))
dark = Image.new('RGB', (OUT_W, OUT_H), (5, 9, 16))
img = Image.composite(img, dark, vig.point(lambda v: min(255, 60 + v)))
img.save(ART / 'roadmap_base.jpg', quality=93)

# blurred, darkened, cool-graded city backgrounds
for src, dst, bright in (('bg_city.jpg', 'bg_city_blur.jpg', .62), ('bg_night.jpg', 'bg_night_blur.jpg', .62)):
    im = Image.open(ART / src).convert('RGB').resize((1920, 1080))
    im = im.filter(ImageFilter.GaussianBlur(16))
    im = ImageEnhance.Color(im).enhance(.55)
    im = ImageEnhance.Brightness(im).enhance(bright)
    tint = Image.new('RGB', im.size, (14, 28, 52))
    im = Image.blend(im, tint, .32)
    im.save(ART / dst, quality=92)
print('ok')

"""口播期成片检查：抽帧对照 stills（SSIM）、音画同步（成片音轨 vs 原声互相关）、音效响度（成片 − 原声 = 音效残差，按事件量电平）、削波。
用法：python3 tools/check_ep.py <成片.mp4> <期名> <events.json>"""
import subprocess, sys, json, numpy as np
mp4, ep, evf = sys.argv[1:4]
D = f'previews/关键帧预览_v3.1/{ep}'
idx = json.load(open(f'{D}/index.json')); ev = json.load(open(evf))
pick = [x for x in idx if x['line'] in (2, 3, 9, 14, 21, 30, 32, 36)]
print('== 抽帧对照 stills（SSIM，1 = 完全一致）')
for x in pick:
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', mp4, '-i', f"{D}/{x['file']}", '-filter_complex', f"[0:v]select=eq(n\\,{x['frame']}),setpts=PTS-STARTPTS,format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]ssim", '-frames:v', '1', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = r.split('All:')[-1].split()[0] if 'All:' in r else '?'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp4, '-vf', f"select=eq(n\\,{x['frame']})", '-frames:v', '1', '-q:v', '3', f"/tmp/chk_{x['line']:02d}.jpg"])
    print(f"L{x['line']:02d} f{x['frame']} {x['comp']}: SSIM {s}")
def pcm(src, sr=16000, extra=()):
    raw = subprocess.run(['ffmpeg', '-v', 'error', *extra, '-i', src, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768
sr = 16000
a, v = pcm(mp4), pcm(f'public/audio/{ep}.m4a')
n = min(len(a), len(v)); print(f'\n== 音轨：成片 {len(a)/sr:.2f}s，原声 {len(v)/sr:.2f}s')
print('== 音画同步（成片音轨 vs 原声，分段互相关，正 = 成片滞后）')
for t in (5, 30, 60, 85):
    seg = slice(t * sr, (t + 4) * sr); x = a[seg]; best = None
    for lag in range(-800, 801):
        y = v[t * sr - lag:(t + 4) * sr - lag]; c = float(np.dot(x, y) / (np.linalg.norm(x) * np.linalg.norm(y) + 1e-9))
        if not best or c > best[1]: best = (lag, c)
    print(f'  {t}s 处：偏移 {best[0]/sr*1000:+.1f}ms（{best[0]/sr*30:+.2f} 帧），相关 {best[1]:.3f}')
# 先按测得偏移对齐，再求成片里原声的增益（最小二乘），残差 = 音效
L = best[0]
if L > 0: a2, v2 = a[L:], v
else: a2, v2 = a, v[-L:]
n = min(len(a2), len(v2)); a, v = a2[:n], v2[:n]
g = float(np.dot(a, v) / np.dot(v, v)); res = a - g * v
print(f'\n== 原声在成片里的增益 {20*np.log10(g):+.2f}dB；峰值 {20*np.log10(np.abs(a).max()+1e-9):.2f}dBFS；削波样本 {(np.abs(a)>=.999).sum()}')
rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print(f'== 整体：成片 RMS {rms(a[:n]):.1f}dB，原声 RMS {rms(v[:n]):.1f}dB，音效残差 RMS {rms(res):.1f}dB')
print('== 各音效（事件后 0.4s 窗口，残差 RMS − 同窗原声 RMS = 相对人声电平；原声静音段只报残差）')
rows = []
for e in ev:
    s = int(e['frame'] / 30 * sr); w = slice(s, s + int(.4 * sr)); vr = rms(v[w]); rr = rms(res[w])
    rows.append((e['frame'], e['cat'], e['gainDb'], rr, vr, rr - vr))
for r in rows: print(f"  f{r[0]:5d} {r[1]:14s} 计划 {r[2]:+.0f}dB → 残差 {r[3]:6.1f}dB / 人声 {r[4]:6.1f}dB / 实测相对 {r[5]:+6.1f}dB")
rel = np.array([r[5] for r in rows if r[4] > -40])
print(f'  实测相对人声：中位 {np.median(rel):+.1f}dB，最响 {rel.max():+.1f}dB，最轻 {rel.min():+.1f}dB')
# 无事件处残差应接近 0（没漏挂、没多出声音）
mask = np.ones(n, bool)
for e in ev: s = int(e['frame'] / 30 * sr); mask[s - int(.1*sr):s + int(3.2 * sr)] = False
print(f'== 无音效处残差 RMS {rms(res[mask]):.1f}dB（应远低于人声 → 没有多余声音 / 编码误差）')

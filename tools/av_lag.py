"""成片音轨相对原声的偏移（ms，正 = 成片滞后）：16k 低通粗找，48k 精确到 1 个采样，多段取中位。用法：python3 tools/av_lag.py <成片> <原声>
（Remotion 4.0.484 输出的 AAC 没写编码器延迟，实测固定滞后 2048 采样 = 42.67ms，渲染脚本据此裁掉）"""
import subprocess, sys, numpy as np
def pcm(src, sr, lp=False):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(sr), *(['-af', 'lowpass=3000'] if lp else []), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768
def best(a, v, sr, t, rng):
    x = a[int(t * sr):int((t + 2) * sr)]
    return max((np.dot(x, v[int(t * sr) - L:int((t + 2) * sr) - L]) / (np.linalg.norm(v[int(t * sr) - L:int((t + 2) * sr) - L]) + 1e-9), L) for L in rng)[1]
a16, v16, a48, v48 = pcm(sys.argv[1], 16000, True), pcm(sys.argv[2], 16000, True), pcm(sys.argv[1], 48000), pcm(sys.argv[2], 48000)
lags = []
for t in (5, 30, 60, 85):
    c = best(a16, v16, 16000, t, range(-1600, 1601)) * 3
    lags.append(best(a48, v48, 48000, t, range(c - 6, c + 7)))
print(f'{np.median(lags) / 48:.4f} {int(np.median(lags))}')

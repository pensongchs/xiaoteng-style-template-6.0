"""成片闪烁检查：逐帧平均亮度，找「单帧尖峰」（与前后两帧同向跳变均 > 3 级，即闪一下），并报告最大单帧亮度变化。平滑的亮度起伏（翻转侧面、穿字）不算闪。"""
import subprocess, sys, glob
import numpy as np
files = sys.argv[1:] or sorted(glob.glob('previews/*.mp4'))
bad = 0
for f in files:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', 'scale=192:108,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, 108, 192).astype(np.float32)
    m = a.mean(axis=(1, 2))
    d = np.diff(m)
    spikes = [i for i in range(1, len(m) - 1) if (m[i] - m[i-1]) * (m[i] - m[i+1]) > 0 and min(abs(m[i] - m[i-1]), abs(m[i] - m[i+1])) > 3.0]
    pix = np.abs(np.diff(a, axis=0)).mean(axis=(1, 2))
    print(f"{f}: frames={len(m)} luma {m.min():.1f}-{m.max():.1f} maxΔ={np.abs(d).max():.2f}@{int(np.abs(d).argmax())+1} spikes={spikes}")
    bad += len(spikes)
sys.exit(1 if bad else 0)

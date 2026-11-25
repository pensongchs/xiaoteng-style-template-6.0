#!/usr/bin/env python3
"""口播期字幕后处理：时间码字幕2.0 的逐字时间轴 → 本期 subs.json / subs.srt / 台词.txt
用法：python3 tools/ep_subs.py work/ep/<期名>   （该目录下需有 raw/*_自动动效时间轴.json 和 fix.json）
fix.json = {"fps":30, "total":<音频总帧>, "fix":[[错,对],...], "groups":[[原始行号,...],...], "kw":[["重点词",...],...]}
- kw（v6.0.1 必填）：和 groups 一一对应，每句 1–2 个重点词，必须是本句显示文字里的原词（选词规则见 src/plan/subkeys.ts KW_RULE / KW_PRIORITY；
  先跑 node --no-warnings tools/sub_kw.mjs work/ep/<期名> 出建议，逐句核对后写进来）。缺了 plan:check 第 14 项不通过
- 原始行（whisper 自然短语）= 字幕里的短语；groups 把短语合成显示行（单行、不留孤字；嵌套 [a,b] 表示两段合成一个短语）
- 每个短语的起点取它第一个字的真实帧（starts），不是按字数分配
- 显示文本：段间空格、去句末标点；校对替换只换字不动时间"""
import json, sys, glob, re, os
d = sys.argv[1]; cfg = json.load(open(f'{d}/fix.json')); fps = cfg['fps']
raw = json.load(open(glob.glob(f'{d}/raw/*_自动动效时间轴.json')[0]))
def fix(t):
    for a, b in cfg['fix']: t = t.replace(a, b)
    return t
strip = lambda t: re.sub(r'[，。！？；：、,.!?;:]+$', '', t)
PUN = set('，。！？；：、,.!?;: ')
def charFrames(r):  # 逐字帧：多字 token 在自身时长内均分；校对替换都是等长替换，所以和显示文字一一对应
    out = []
    for t in r['tokens']:
        cs = [c for c in t['text'] if c not in PUN]; d = max(1, t['endFrame'] - t['startFrame'])
        out += [round(t['startFrame'] + j * d / max(1, len(cs))) for j in range(len(cs))]
    return out
lines = []
for gi, g in enumerate(cfg['groups']):
    ph = [x if isinstance(x, list) else [x] for x in g]  # 嵌套 [12,13] = 两个原始短语合成一个短语（不加空格）
    rs = [raw[i] for x in ph for i in x]
    parts = [''.join(strip(fix(raw[i]['text'])) for i in x) for x in ph]
    lines.append({'i': gi + 1, 'raw': [i for x in ph for i in x], 'from': rs[0]['startFrame'], 'end': rs[-1]['endFrame'],
                  'text': '，'.join(parts), 'display': ' '.join(parts),
                  'starts': [raw[x[0]]['startFrame'] - rs[0]['startFrame'] for x in ph],
                  'review': [t['text'] for r in rs for t in r['tokens'] if t.get('confidence', 1) < .5],
                  'kw': (cfg.get('kw') or [])[gi] if gi < len(cfg.get('kw') or []) else [],
                  'cf': [f for r in rs for f in charFrames(r)]})
for k, l in enumerate(lines):  # 显示到下一句开始（间隙 ≤ 15 帧时补满，避免闪烁）
    nxt = lines[k + 1]['from'] if k + 1 < len(lines) else cfg['total']
    l['to'] = nxt if nxt - l['end'] <= 15 or k + 1 == len(lines) else l['end'] + 6
json.dump({'fps': fps, 'total': cfg['total'], 'lines': lines}, open(f'{d}/subs.json', 'w'), ensure_ascii=False, indent=1)
tc = lambda f: '%02d:%02d:%02d,%03d' % (f // fps // 3600, f // fps // 60 % 60, f // fps % 60, round(f % fps * 1000 / fps))
open(f'{d}/subs.srt', 'w').write('\n'.join(f"{l['i']}\n{tc(l['from'])} --> {tc(l['to'])}\n{l['display']}\n" for l in lines))
open(f'{d}/台词.txt', 'w').write('\n'.join(l['display'] for l in lines) + '\n')
ep = os.path.basename(os.path.abspath(d)); os.makedirs('src/plan/ep', exist_ok=True)
subs = [{'from': l['from'], 'to': l['to'], 'text': l['text'], 'kw': l['kw'], 'starts': l['starts'], 'cf': l['cf']} for l in lines]
miss = [l['i'] for l in lines if not l['kw']]
if miss: print('⚠ 这些句没有重点词 kw（fix.json kw），plan:check 会不通过：', miss)
open(f'src/plan/ep/{ep}.subs.ts', 'w').write(f"/** 自动生成（tools/ep_subs.py ← work/ep/{ep}/subs.json），不要手改 */\nexport const SUBS = {json.dumps(subs, ensure_ascii=False)};\nexport const TOTAL = {cfg['total']};\n")
print(len(lines), 'lines')

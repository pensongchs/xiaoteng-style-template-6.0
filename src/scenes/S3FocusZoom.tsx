/** S3-FocusZoom（v6.0.3 规则 27 标题放大，t192u 升级自 6.0 的「关键词推近」）：一行标题整体出现 → 推向重点词，重点词放大成香槟金渐变并扫一次光，
 *  其余字缩小、退虚、淡出；可选再拉回整行。时间 / 版式 / 缓动全部来自 plan/titlezoom.ts，标题和重点词由编排器从本期文案给。 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {Glass} from '../lib/ui';
import {S3, S3_KEY_WORD, S3_LAND, S3_LINE} from '../plan/plans';
import {TZ, tzK, tzLayout, tzLineOp, tzWorld} from '../plan/titlezoom';
import {GLOW, rgba} from '../plan/glow';
import {C, F, GOLD_TEXT} from '../theme';
import type {Plan} from '../lib/motion';

const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const S3FocusZoom: React.FC<{plan?: Plan; title?: string; keyWord?: string; land?: number; back?: boolean}> = (props) => {
  const {plan = S3, land = S3_LAND, back} = props;
  const title = (props.title ?? S3_LINE).replace(/[，,、：:；;。！？!?]/g, ' ').replace(/\s+/g, ' ').trim(), key = props.keyWord ?? S3_KEY_WORD;
  const f = useCurrentFrame(), L = tzLayout(title, key), k = tzK(f, land, back), W = tzWorld(L, k), op = tzLineOp(f);
  const gk = cl((f - land) / TZ.glintLen), sweepOn = f >= land && f <= land + TZ.glintLen;
  const card = (1 - k) * op;
  return <Stage plan={plan} bg="night" bgDim={.12}>
    {/* 整行底卡：随推近淡出，不跟着放大挡画面 */}
    <div style={{position: 'absolute', left: 960 - L.w / 2 - 80, top: TZ.cy - 110, opacity: card, transform: `translateY(${(1 - op) * 24}px)`}}>
      <Glass w={L.w + 160} h={220} r={30} />
    </div>
    <div style={{position: 'absolute', inset: 0, transform: `translate(960px, ${TZ.cy}px) scale(${W.s}) translate(${-W.cx}px, ${-W.cy}px)`, transformOrigin: '0 0'}}>
      {L.ch.map((ch, i) => {
        const isKey = i >= L.ks && i < L.ks + L.kn;
        const rs = isKey ? 1 : 1 - (1 - TZ.restS) * k, ro = isKey ? 1 : 1 - (1 - TZ.restOp) * k, blur = isKey ? 0 : TZ.restBlur * k / W.s;
        return <div key={i} style={{position: 'absolute', left: L.cx[i] - L.cell / 2, top: TZ.cy - L.size * .62, width: L.cell, textAlign: 'center', opacity: op * ro, transform: `translateY(${(1 - op) * 24}px) scale(${rs})`, filter: blur > .05 ? `blur(${blur}px)` : undefined}}>
          <span style={{position: 'relative', display: 'inline-block', fontFamily: F.head, fontWeight: 400, fontSize: L.size, lineHeight: 1.2}}>
            <span style={{color: C.text, opacity: isKey ? 1 - k : 1}}>{ch}</span>
            {isKey && <span style={{position: 'absolute', left: 0, top: 0, color: 'transparent', backgroundImage: GOLD_TEXT, backgroundClip: 'text', WebkitBackgroundClip: 'text', opacity: k, filter: `drop-shadow(0 ${4 / W.s}px ${10 / W.s}px rgba(0,0,0,.5))`}}>{ch}</span>}
          </span>
        </div>;
      })}
      {/* 落定扫光：一条亮带从重点词左扫到右，只扫一次（强度 ≤ GLOW.sweep） */}
      {sweepOn && L.ks >= 0 && <div style={{position: 'absolute', left: L.cx[L.ks] - L.cell / 2, top: TZ.cy - L.size * .62, width: L.kn * L.cell, height: L.size * 1.2, overflow: 'hidden', pointerEvents: 'none'}}>
        <div style={{position: 'absolute', top: 0, bottom: 0, width: L.cell * .9, left: `${-30 + gk * 130}%`, background: `linear-gradient(100deg, transparent, ${rgba('goldHi', GLOW.sweep.alpha)}, transparent)`, mixBlendMode: 'screen', opacity: Math.sin(Math.PI * gk)}} />
      </div>}
    </div>
  </Stage>;
};

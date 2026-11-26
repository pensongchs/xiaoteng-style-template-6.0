import React, {createContext, useContext, useMemo} from 'react';
/** 串联时由外层统一出字幕，避免重叠段两条字幕叠在一起 */
export const NoSubs = createContext(false);
import {AbsoluteFill, Freeze, Img, Loop, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {camAt, camTracks, type Cam, type Plan} from './motion';
import {C, F} from '../theme';
import {useFonts} from '../fonts';
import {kwOf, lineSegs, SUB_REVEAL} from '../plan/subkeys';
/** 编排器给每段分配的背景素材（每期现搜现下：public/video/ep/<期名>/<tag>.mp4）。模板不内置素材：没分配就用纯色调底。 */
/** clock：背景视频自己的时钟（串联外层给，不受组件定格影响——组件 hold 时背景照常播放） */
export const BgOverride = createContext<{src: string; dim: number; clock?: number} | undefined>(undefined);
/** v6.0.3 分层运镜：串联外层（Chain）按运镜预设 / 整镜运镜 / 清晰航拍窗给出世界层（MG + HUD）和背景层各自的变换，形成前后景视差与景深。
 *  world / bg：CSS 变换（屏幕坐标）；clear：背景清晰版素材与清晰度 0..1（焦点拉动）。没给就和 6.0.2 完全一样。 */
export type LayerFxV = {world?: React.CSSProperties; bg?: React.CSSProperties; clear?: {src: string; c: number}};
export const LayerFx = createContext<LayerFxV | undefined>(undefined);

export const useCam = (plan: Plan): Cam => {
  const f = useCurrentFrame();
  const T = useMemo(() => camTracks(plan), [plan]);
  return camAt(f, T);
};
export type Bg = 'city' | 'night' | 'aerial' | 'garden' | 'interior' | 'dusk' | 'void' | 'sat';
/** 没有分配素材时的色调底（模板不带视频素材）：按场景给一层柔和渐变，void 更暗 */
const TONE_BG: Record<Exclude<Bg, 'sat'>, string> = {
  city: 'radial-gradient(ellipse 90% 80% at 50% 35%, #22324A 0%, #0B121D 75%)', night: 'radial-gradient(ellipse 90% 80% at 50% 30%, #1A2740 0%, #0A101A 75%)',
  aerial: 'radial-gradient(ellipse 90% 80% at 50% 35%, #233A4C 0%, #0B121D 75%)', garden: 'radial-gradient(ellipse 90% 80% at 50% 35%, #1F3A36 0%, #0B121D 75%)',
  interior: 'radial-gradient(ellipse 90% 80% at 50% 35%, #3A3026 0%, #0F1218 75%)', dusk: 'radial-gradient(ellipse 90% 80% at 50% 30%, #3A2E2C 0%, #0D121C 75%)',
  void: 'radial-gradient(ellipse 90% 80% at 50% 40%, #141C2A 0%, #080C14 75%)',
};
/** lift：背景提亮倍数（只给收尾卡用，v6.0.2：收尾卡亮度要和正片一致，见 OUTRO_LOOK） */
const VideoBg: React.FC<{src: string; dim: number; clock?: number; lift?: number; clear?: {src: string; c: number}}> = ({src, dim, clock, lift = 1, clear}) => {
  const v = (s: string, st?: React.CSSProperties) => clock === undefined ? <Loop durationInFrames={330}><OffthreadVideo src={staticFile(s)} muted style={{width: '100%', height: '100%', objectFit: 'cover', ...st}} /></Loop>
    : <Freeze frame={clock % 330}><OffthreadVideo src={staticFile(s)} muted style={{width: '100%', height: '100%', objectFit: 'cover', ...st}} /></Freeze>;
  // 清晰窗：同一条素材的清晰版叠在虚化版上，透明度 = 清晰度，自身虚化从 σ≈7 收到 0（由虚变实的拉焦）；调色、压暗、提亮和虚化版完全相同
  return <>
    <AbsoluteFill style={lift !== 1 ? {filter: `brightness(${lift})`} : undefined}>{v(src)}
      {clear && clear.c > 0 && <AbsoluteFill style={{opacity: clear.c}}>{v(clear.src, clear.c < 1 ? {filter: `blur(${(7 * (1 - clear.c)).toFixed(2)}px)`} : undefined)}</AbsoluteFill>}</AbsoluteFill>
    <AbsoluteFill style={{background: `rgba(6,10,17,${dim})`}} />
  </>;
};
/** 一台摄像机：只变换世界层；背景视差由摄像机值推导。 */
export const Stage: React.FC<{plan: Plan; bg: Bg; threeD?: boolean; children: React.ReactNode; hud?: React.ReactNode; bgDim?: number; bgLift?: number}> = ({plan, bg, threeD, children, hud, bgDim = 0, bgLift = 1}) => {
  useFonts();
  const c = useCam(plan);
  const ps = Math.min(c.s, 2.5);
  const bgT = `translate(${-(c.x - 960) * .035}px, ${-(c.y - 540) * .035}px) scale(${1.06 + (ps - 1) * .05})`;
  const ov = useContext(BgOverride), vb = bg === 'sat' ? undefined : ov;
  const rot = threeD ? ` rotateX(${c.rx}deg) rotateY(${c.ry}deg)` : '';
  const fx = useContext(LayerFx);
  return <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
    <AbsoluteFill style={fx?.bg}><AbsoluteFill style={{transform: bgT}}>{vb ? <VideoBg src={vb.src} dim={vb.dim} clock={vb.clock} lift={bgLift} clear={fx?.clear} /> : bg !== 'sat' ? <AbsoluteFill style={{background: TONE_BG[bg]}} /> : <Img src={staticFile('art/satellite.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.2)'}} />}</AbsoluteFill>
    <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 70% at 50% 45%, rgba(8,13,22,${.03 + bgDim * .8}) 0%, rgba(5,9,16,${.46 + bgDim * .3}) 100%)`}} /></AbsoluteFill>
    <AbsoluteFill style={fx?.world}>
    <AbsoluteFill style={{perspective: 2200, perspectiveOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transformOrigin: '0 0',
        transform: `translate(960px,540px)${rot} scale(${c.s}) ${threeD ? `translate3d(${-c.x}px,${-c.y}px,${c.z}px)` : `translate(${-c.x}px,${-c.y}px)`}`, transformStyle: threeD ? 'preserve-3d' : undefined}}>
        {children}
      </div>
    </AbsoluteFill>
    {hud}
    </AbsoluteFill>
    <AbsoluteFill style={{pointerEvents: 'none'}}><Img src={staticFile('grain.png')} style={{width: '100%', height: '100%', opacity: .035, mixBlendMode: 'overlay'}} /></AbsoluteFill>
    {!useContext(NoSubs) && <Subs plan={plan} />}
  </AbsoluteFill>;
};
/** 单行字幕 v6.0.1：磨砂深色胶囊（亮底暗底都可读）+ 整句直出（SUB_REVEAL = 'line'）+ 每句重点词金色渐变带下划光。
 *  整句直出：在本句起点帧整行、胶囊、重点词高亮一次性出现，不按字 / 短语 / 台词节奏逐个出现（老板 t182u）；只在句后有空隙时 6 帧淡出。
 *  重点词：字幕数据 kw（1–2 个，见 subkeys.ts KW_RULE），样式 = 原来的数字高亮（同一金色渐变 + 金色下划光），不新增颜色。
 *  位置：bottom 44，胶囊顶边 ≈ 972 > 960（组件焦点框下沿），不压组件。 */
export const SUB_STYLE = {size: 40, gapEm: .6, bottom: 44} as const;
export const Subs: React.FC<{plan: Plan; frame?: number}> = ({plan, frame}) => {
  const cur = useCurrentFrame(), f = frame ?? cur;
  const i = plan.subs.findIndex((x) => f >= x.from && f < x.to);
  if (i < 0 || SUB_REVEAL !== 'line') return null;
  const s = plan.subs[i], next = plan.subs[i + 1], tail = !next || next.from > s.to;
  if ((s as {hideTo?: number}).hideTo != null && f < (s as {hideTo?: number}).hideTo!) return null;  // 规则 27：标题放大整行可见期间这句字幕让位（同屏不重复堆字）
  const out = tail ? Math.max(0, Math.min(1, (s.to - f) / 6)) : 1;
  const ph = lineSegs(s.text, kwOf(s));
  return <div style={{position: 'absolute', left: 0, right: 0, bottom: SUB_STYLE.bottom, display: 'flex', justifyContent: 'center', opacity: out}}>
    <div style={{position: 'relative', padding: '9px 30px 11px', borderRadius: 999, background: 'rgba(7,11,19,.46)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      boxShadow: '0 10px 30px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.08)', border: '1px solid rgba(226,194,133,.16)', whiteSpace: 'nowrap'}}>
      {ph.map((segs, k) => <span key={k} style={{display: 'inline-block', marginLeft: k ? `${SUB_STYLE.gapEm}em` : 0}}>
        {segs.map((g, j) => g.key
          ? <span key={j} style={{position: 'relative', display: 'inline-block', fontFamily: F.cn, fontWeight: 700, fontSize: SUB_STYLE.size, lineHeight: 1.25, backgroundImage: 'linear-gradient(180deg,#FFF6E0 0%,#F3DFB2 45%,#D9B574 100%)',
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 0 8px rgba(226,194,133,.35)) drop-shadow(0 2px 4px rgba(0,0,0,.6))'}}>{g.t}
              <span style={{position: 'absolute', left: 0, right: 0, bottom: -2, height: 2, borderRadius: 1, background: 'linear-gradient(90deg, rgba(226,194,133,0), #E2C285, rgba(226,194,133,0))'}} /></span>
          : <span key={j} style={{fontFamily: F.cn, fontWeight: 700, fontSize: SUB_STYLE.size, lineHeight: 1.25, color: C.text, letterSpacing: .5, whiteSpace: 'pre', textShadow: '0 2px 8px rgba(0,0,0,.7)'}}>{g.t}</span>)}
      </span>)}
    </div>
  </div>;
};

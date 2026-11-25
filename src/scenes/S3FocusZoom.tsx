import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../lib/Stage';
import {En, Glass, Kicker} from '../lib/ui';
import {prog, track} from '../lib/motion';
import {S3, S3_CH, S3_KEY, S3_LINE, S3_Y, s3CharX} from '../plan/plans';
import {C, F, ICE_TEXT} from '../theme';

export const S3FocusZoom: React.FC = () => {
  const f = useCurrentFrame();
  const co = track(f, S3.opacity.card), rest = track(f, S3.opacity.rest);
  const ul = prog(f, 84, 18, 'push');
  const kx = s3CharX(S3_KEY.start), kw = S3_CH * S3_KEY.len;
  return <Stage plan={S3} bg="night" bgDim={.12} hud={
    <AbsoluteFill style={{opacity: track(f, S3.opacity.vignette), background: 'radial-gradient(ellipse 34% 30% at 50% 50%, rgba(5,9,16,0) 0%, rgba(5,9,16,.55) 60%, rgba(4,7,12,.9) 100%)'}} />}>
    <div style={{position: 'absolute', left: 960 - 680, top: 530 - 160, opacity: co, transform: `translateY(${(1 - co) * 30}px)`}}>
      <Glass w={1360} h={320} r={32}>
        <Kicker en="KEY POINT" cn="重点" style={{position: 'absolute', left: 48, top: 40, opacity: rest}} />
      </Glass>
    </div>
    {[...S3_LINE].map((ch, i) => {
      const key = i >= S3_KEY.start && i < S3_KEY.start + S3_KEY.len;
      return <div key={i} style={{position: 'absolute', left: s3CharX(i), top: S3_Y - 44, width: S3_CH, textAlign: 'center', fontFamily: F.cn, fontWeight: 700, fontSize: 76, lineHeight: 1.16,
        opacity: co * (key ? 1 : rest), color: key ? 'transparent' : C.text, ...(key ? {backgroundImage: ICE_TEXT, backgroundClip: 'text', WebkitBackgroundClip: 'text'} : {})}}>{ch}</div>;
    })}
    <div style={{position: 'absolute', left: kx + 6, top: S3_Y + 52, width: (kw - 12) * ul, height: 4, borderRadius: 2, background: `linear-gradient(90deg, ${C.iceHi}, ${C.iceDeep})`, boxShadow: '0 0 10px rgba(91,155,255,.6)'}} />
    <En size={14} color="rgba(156,196,255,.85)" spacing={5} style={{position: 'absolute', left: kx, width: kw, top: S3_Y + 66, textAlign: 'center', opacity: track(f, S3.opacity.tag)}}>COMMUTE</En>
  </Stage>;
};

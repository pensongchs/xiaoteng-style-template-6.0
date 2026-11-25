export const W = 1920, H = 1080, FPS = 30;
export const C = {
  bg: '#0B121D', text: '#F5F8FC', mute: 'rgba(214,226,244,0.66)', faint: 'rgba(214,226,244,0.40)',
  ice: '#9CC4FF', iceHi: '#DCEAFF', iceDeep: '#5B9BFF',
  gold: '#E2C285', goldHi: '#F3DFB2', ember: '#F08A4B', emberHi: '#FFB27F', teal: '#3FC8B0', tealHi: '#8EE6D5', wine: '#B5475F', wineHi: '#E07A8E',
};
export const F = {head: 'Headline', cn: 'Support', num: "Num, Arial, sans-serif", en: "Num, Arial, sans-serif"};
export const ICE_TEXT = 'linear-gradient(180deg,#FFFFFF 0%,#EAF3FF 38%,#B9D4F2 70%,#6F95C4 100%)';
export const GOLD_TEXT = 'linear-gradient(180deg,#FFF6E0 0%,#F3DFB2 40%,#D9B574 75%,#9C7840 100%)';
/** 有质感的深色渐变卡底：墨蓝 / 黑金 / 暖橙 / 青绿 / 酒红。都是低饱和深底，颜色只在描边/数字/小面积上提亮。 */
export type Tone = 'navy' | 'gold' | 'ember' | 'teal' | 'wine' | 'deep';
/* v3.1 卡底整体提亮约 20%（RGB ×1.2，透明度不变） */
export const TONE: Record<Tone, {bg: string; acc: string; accHi: string; edge: string}> = {
  navy: {bg: 'linear-gradient(158deg, rgba(46,65,98,0.94) 0%, rgba(23,34,55,0.96) 55%, rgba(14,22,37,0.97) 100%)', acc: C.ice, accHi: C.iceHi, edge: 'rgba(188,214,255,0.16)'},
  gold: {bg: 'linear-gradient(158deg, rgba(62,55,43,0.95) 0%, rgba(31,28,23,0.97) 55%, rgba(17,16,13,0.98) 100%)', acc: C.gold, accHi: C.goldHi, edge: 'rgba(226,194,133,0.24)'},
  ember: {bg: 'linear-gradient(158deg, rgba(79,48,36,0.94) 0%, rgba(41,26,24,0.96) 55%, rgba(22,16,17,0.97) 100%)', acc: C.ember, accHi: C.emberHi, edge: 'rgba(240,138,75,0.22)'},
  teal: {bg: 'linear-gradient(158deg, rgba(29,72,72,0.94) 0%, rgba(17,41,46,0.96) 55%, rgba(11,24,29,0.97) 100%)', acc: C.teal, accHi: C.tealHi, edge: 'rgba(63,200,176,0.22)'},
  wine: {bg: 'linear-gradient(158deg, rgba(79,31,46,0.94) 0%, rgba(43,19,29,0.96) 55%, rgba(22,12,18,0.97) 100%)', acc: C.wine, accHi: C.wineHi, edge: 'rgba(181,71,95,0.26)'},
  deep: {bg: 'linear-gradient(160deg, rgba(31,62,125,0.95) 0%, rgba(17,36,79,0.97) 60%, rgba(11,23,50,0.98) 100%)', acc: C.ice, accHi: C.iceHi, edge: 'rgba(188,214,255,0.18)'},
};
export const GLASS = {background: TONE.navy.bg, border: `1px solid ${TONE.navy.edge}`, boxShadow: '0 34px 70px rgba(2,6,14,0.55), inset 0 1px 0 rgba(236,244,255,0.16)'} as const;

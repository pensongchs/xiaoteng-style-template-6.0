import {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
/** 字体文件已复制进本包 public/fonts，不链 5.1。 */
let loaded: Promise<void> | null = null;
const loadAll = () => (loaded ??= Promise.all([
  new FontFace('Headline', `url(${staticFile('fonts/JiangChengLvDongSong.ttf')})`, {weight: '400'}).load(),
  new FontFace('Support', `url(${staticFile('fonts/AlibabaHealth-Bold.ttf')})`, {weight: '700'}).load(),
  new FontFace('Num', `url(${staticFile('fonts/ArialBold.ttf')})`, {weight: '700'}).load(),
]).then((fs) => { fs.forEach((f) => document.fonts.add(f)); }));
export const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadAll().then(() => continueRender(h)).catch(cancelRender); }, [h]);
};

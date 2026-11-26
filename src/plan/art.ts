/** v6.0.3 内置图片素材登记（老板 t190u：内置 / 下载的图片素材不得自带数字或文字）。plan:check 25 校验：
 *  public/art（以及 public 根目录的纹理）下每个文件都要在这里登记，且 hasText: false（看过整张图：没有数字、文字、招牌字、水印、logo、钞票 / 票据纹样）；
 *  组件里引用的图片都必须是登记过的；每期下载的图片素材（manifest 里 .jpg/.png/.webp）同样要标 hasText: false。
 *  画面上需要的数字 / 文字一律由组件按本期文案排字，不能靠图片自带。 */
export type ArtInfo = {hasText: boolean; src: string; note?: string};
const gen = (note = '') => ({hasText: false, src: '模板内置（AI 生成图，无文字）', note});
export const ART: Record<string, ArtInfo> = {
  'bg_city.jpg': gen('城市夜景天际线'), 'bg_city_blur.jpg': gen('同上虚化版'), 'bg_night.jpg': gen('城市夜景俯瞰'), 'bg_night_blur.jpg': gen('同上虚化版'),
  'clean_complex.jpg': gen('小区绿化'), 'district.jpg': gen('片区航拍'), 'downpayment.jpg': gen('钥匙 + 房屋模型'), 'garden.jpg': gen('小区花园'),
  'hidden_costs.jpg': {hasText: false, src: '模板内置（AI 生成图）', note: 'v6.0.3 修图：票据上的字迹和纸张上的钞票样纹样做了景深虚化，只剩空白纸张和红色印章方块（回纹装饰，不是文字）'},
  'interior_warm.jpg': gen('暖光客厅'), 'main_road.jpg': gen('主干道航拍'),
  'mortgage.jpg': {hasText: false, src: '模板内置（AI 生成图）', note: 'v6.0.3 修图：计算器按键数字做了景深虚化'},
  'new_vs_used.jpg': gen('新旧对比'), 'road_houses.jpg': gen('路边住宅航拍'), 'roadmap_base.jpg': {hasText: false, src: '自绘（tools/make_art.py）', note: '路网底图，无路名'},
  'satellite.jpg': {hasText: false, src: 'USGS National Map 公有领域影像（署名由组件排字，不在图里）'},
  'sun_room.jpg': gen('采光客厅'), 'terrace_view.jpg': gen('露台视野'), 'tower.jpg': gen('高层仰拍'), 'waterfront_dusk.jpg': gen('滨水黄昏'),
  'west_sun.jpg': gen('西晒客厅'), 'yard.jpg': gen('一楼小院'),
  'floorplan.png': {hasText: false, src: 'tools/gen_floorplan.py 代码生成线稿（v6.0.3，替换原来带房间名和尺寸数字的户型图）', note: '黑金蓝：墙体冰蓝白、客厅金色重点框、家具简笔；尺寸线只有线没有数字，指北针不写字母'},
};
/** public/ 根目录的内置纹理 */
ART['grain.png'] = {hasText: false, src: '模板内置胶片颗粒噪点纹理（Stage 全屏 3.5% 叠加）'};
export const IMG_EXT = /\.(jpe?g|png|webp)$/i;

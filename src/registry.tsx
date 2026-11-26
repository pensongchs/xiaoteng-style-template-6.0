import React from 'react';
import {S1, S2, S3, S4, S5, S6A, S6B, S7, S8, S9, S10} from './plan/plans';
import {MG33R} from './plan/reel';
import {S1ThreeFactors} from './scenes/S1ThreeFactors';
import {S2WordToMap} from './scenes/S2WordToMap';
import {S3FocusZoom} from './scenes/S3FocusZoom';
import {S4DataCard} from './scenes/S4DataCard';
import {S5FlipCompare} from './scenes/S5FlipCompare';
import {S6aThroughCard, S6bCardToGrid} from './scenes/S6Transitions';
import {S7Carousel} from './scenes/S7Carousel';
import {S8Timeline3D} from './scenes/S8Timeline3D';
import {S9DrillDown} from './scenes/S9DrillDown';
import {S10Converge} from './scenes/S10Converge';
import * as K from './mg/cards';
import * as D from './mg/data';
import * as M from './mg/maps';
import * as T from './mg/text';
import * as X from './mg/trans';
import * as Z from './mg/struct';
import {MgMediaToCard} from './mg/media';
import * as PM from './pe/money';
import * as PP from './pe/place';
import * as PU from './pe/unit';
import {Intro} from './intro/Intro';
import {INTRO_A, INTRO_B, INTRO_A_SPEC, INTRO_B_SPEC} from './plan/intro';
import {EPISODES} from './plan/episodes';
import {FILMS} from './plan/compose';
import {OUTRO_ID} from './plan/outro';
import {OutroCard} from './scenes/OutroCard';

const Verdict: React.FC = () => <T.MgQuoteCard plan={MG33R} words={['值得买', '月供压到 35% 内']} />;
/** 组件注册表：plan id → 组件 */
export const COMP: Record<string, React.FC> = {
  [S1.id]: S1ThreeFactors, [S2.id]: S2WordToMap, [S3.id]: S3FocusZoom, [S4.id]: S4DataCard, [S5.id]: S5FlipCompare,
  [S6A.id]: S6aThroughCard, [S6B.id]: S6bCardToGrid, [S7.id]: S7Carousel, [S8.id]: S8Timeline3D, [S9.id]: S9DrillDown, [S10.id]: S10Converge,
  'MG12-FlipSequence': K.MgFlipSequence, 'MG13-CardStack': K.MgCardStack, 'MG14-Drawer': K.MgDrawer, 'MG15-FoldOpen': K.MgFoldOpen, 'MG16-CardSplit': K.MgCardSplit,
  'MG17-ImageNumber': D.MgImageNumber, 'MG18-BarCompare': D.MgBarCompare, 'MG19-RingGauge': D.MgRingGauge, 'MG20-MortgageCalc': D.MgMortgageCalc,
  'MG21-PriceTrend': D.MgPriceTrend, 'MG22-TaxBreakdown': D.MgTaxBreakdown, 'MG23-DonutSplit': D.MgDonutSplit, 'MG24-RankList': D.MgRankList,
  'MG25-MetroFlow': M.MgMetroFlow, 'MG26-Isochrone': M.MgIsochrone, 'MG27-DistrictHighlight': M.MgDistrictHighlight, 'MG28-POIPop': M.MgPOIPop,
  'MG29-SchoolZone': M.MgSchoolZone, 'MG30-RouteCompare': M.MgRouteCompare,
  'MG31-HighlightStrike': T.MgHighlightStrike, 'MG32-TagPop': T.MgTagPop, 'MG33-QuoteCard': T.MgQuoteCard as React.FC,
  'MG34-LightSweep': X.MgLightSweep, 'MG35-MaskWipe': X.MgMaskWipe, 'MG36-IrisReveal': X.MgIrisReveal, 'MG37-SplitSlide': X.MgSplitSlide,
  'MG38-Checklist': Z.MgChecklist, 'MG39-ProsConsScale': Z.MgProsConsScale, 'MG40-DecisionTree': Z.MgDecisionTree, 'MG41-FloorSection': Z.MgFloorSection, 'MG42-VsSplit': Z.MgVsSplit, 'MG43-MediaToCard': MgMediaToCard as React.FC,
  [MG33R.id]: Verdict,
  'PE01-DownPayment': PM.PeDownPayment, 'PE02-LoanInterest': PM.PeLoanInterest, 'PE03-MonthlyCalendar': PM.PeMonthlyCalendar, 'PE04-RateDial': PM.PeRateDial,
  'PE05-TransitHub': PP.PeTransitHub, 'PE06-UsableArea': PU.PeUsableArea, 'PE07-SchoolLink': PP.PeSchoolLink, 'PE08-PropertyMgmt': PU.PePropertyMgmt,
  'PE09-BuildingSpacing': PU.PeBuildingSpacing, 'PE10-SunWind': PU.PeSunWind, 'PE11-Commercial': PP.PeCommercial, 'PE12-ViewScape': PU.PeViewScape,
  'PE13-DensityGreen': PP.PeDensityGreen, 'PE14-ParkingRatio': PP.PeParkingRatio, 'PE15-AgeTenure': PU.PeAgeTenure, 'PE16-FlowPath': PU.PeFlowPath,
  'PE17-ElevatorRatio': PU.PeElevatorRatio, 'PE18-Orientation': PU.PeOrientation, 'PE19-Nimby': PP.PeNimby, 'PE20-UnitVsTotal': PM.PeUnitVsTotal,
  'PE21-TransactionFlow': PU.PeTransactionFlow, 'PE22-RentSaleRatio': PM.PeRentSaleRatio, 'PE23-CommuteDistance': PP.PeCommuteDistance,
  [INTRO_A.id]: () => <Intro plan={INTRO_A} spec={INTRO_A_SPEC} />, [INTRO_B.id]: () => <Intro plan={INTRO_B} spec={INTRO_B_SPEC} />,
  ...Object.fromEntries(EPISODES.map((e) => [e.shots[0].plan.id, () => <Intro plan={e.shots[0].plan} spec={e.intro} />])),
  // v6.0.2：样片片头带首屏钩子（覆盖上面的组件预览版），收尾卡
  ...Object.fromEntries(FILMS.map((fm) => [fm.shots[0].plan.id, () => <Intro plan={fm.shots[0].plan} spec={fm.intro} />])),
  [OUTRO_ID]: OutroCard as React.FC,
};

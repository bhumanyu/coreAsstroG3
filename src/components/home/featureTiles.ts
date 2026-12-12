import {
  BriefcaseBusiness,
  Gem,
  Orbit,
  ScrollText,
  Sparkles,
  Timer
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AppPage } from '../../app/navigation/navigationTypes';

export interface FeatureTile {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: LucideIcon;
  readonly target: AppPage;
}

/**
 * UX-07: six goal-oriented entry points into the analysis surfaces.
 */
export const FEATURE_TILES: readonly FeatureTile[] = [
  { title: 'kundliVargas', subtitle: 'kundliVargasSubtitle', icon: Orbit, target: 'horoscope' },
  { title: 'planetaryAnalysis', subtitle: 'planetaryAnalysisSubtitle', icon: Sparkles, target: 'planets' },
  { title: 'dashaTiming', subtitle: 'dashaTimingSubtitle', icon: Timer, target: 'dasha' },
  { title: 'careerProfession', subtitle: 'careerProfessionSubtitle', icon: BriefcaseBusiness, target: 'career' },
  { title: 'wealthFinance', subtitle: 'wealthFinanceSubtitle', icon: Gem, target: 'wealth' },
  { title: 'fullReportYogas', subtitle: 'fullReportYogasSubtitle', icon: ScrollText, target: 'detailed' }
];

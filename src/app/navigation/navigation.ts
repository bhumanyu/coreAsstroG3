import type {
  AppPage,
  ProductPage,
  ResearchPage,
  ProductNavigationItem,
  ResearchNavigationItem
} from './navigationTypes';
import type { AppTab } from '../../types/appTabs';

export type LegacyPage = AppTab;

export const PRODUCT_NAVIGATION: readonly ProductNavigationItem[] = [
  {
    id: 'overview',
    labelKey: 'items.overview',
    descriptionKey: 'descriptions.overview',
    label: 'Overview',
    description: 'Unified life domain synthesis & key themes'
  },
  {
    id: 'career',
    labelKey: 'items.career',
    descriptionKey: 'descriptions.career',
    label: 'Career',
    description: 'Professional trajectory, status & vocation'
  },
  {
    id: 'wealth',
    labelKey: 'items.wealth',
    descriptionKey: 'descriptions.wealth',
    label: 'Wealth',
    description: 'Financial prosperity, assets & accumulation'
  },
  {
    id: 'dasha',
    labelKey: 'items.dasha',
    descriptionKey: 'descriptions.dasha',
    label: 'Dasha & Timing',
    description: 'Vimshottari planetary periods & activation'
  },
  {
    id: 'reasoning',
    labelKey: 'items.reasoning',
    descriptionKey: 'descriptions.reasoning',
    label: 'Why This Result?',
    description: 'Astrological reasoning trace & evidence rules'
  },
  {
    id: 'detailed',
    labelKey: 'items.detailed',
    descriptionKey: 'descriptions.detailed',
    label: 'Detailed Analysis',
    description: 'Comprehensive classical natal analysis'
  }
];

export const RESEARCH_NAVIGATION: readonly ResearchNavigationItem[] = [
  {
    id: 'horoscope',
    labelKey: 'items.horoscope',
    descriptionKey: 'descriptions.horoscope'
  },
  {
    id: 'planets',
    labelKey: 'items.planets',
    descriptionKey: 'descriptions.planets'
  },
  {
    id: 'transit',
    labelKey: 'items.transit',
    descriptionKey: 'descriptions.transit'
  },
  {
    id: 'divisional',
    labelKey: 'items.divisional',
    descriptionKey: 'descriptions.divisional'
  },
  {
    id: 'nakshatras',
    labelKey: 'items.nakshatras',
    descriptionKey: 'descriptions.nakshatras'
  },
  {
    id: 'relationships',
    labelKey: 'items.relationships',
    descriptionKey: 'descriptions.relationships'
  },
  {
    id: 'validator',
    labelKey: 'items.validator',
    descriptionKey: 'descriptions.validator'
  }
];

const PRODUCT_PAGE_SET = new Set<string>(
  PRODUCT_NAVIGATION.map((item) => item.id)
);

const RESEARCH_PAGE_SET = new Set<string>(
  RESEARCH_NAVIGATION.map((item) => item.id)
);

export function isProductPage(page: string): page is ProductPage {
  return PRODUCT_PAGE_SET.has(page);
}

export function isResearchPage(page: string): page is ResearchPage {
  return RESEARCH_PAGE_SET.has(page);
}

export function mapLegacyPageToAppPage(legacy: LegacyPage | string): AppPage {
  switch (legacy) {
    case 'life-analysis':
      return 'overview';
    case 'dasha-timing':
      return 'dasha';
    case 'report':
      return 'detailed';
    case 'home':
      return 'home';
    case 'horoscope':
    case 'planets':
    case 'transit':
    case 'divisional':
    case 'nakshatras':
    case 'relationships':
    case 'validator':
      return legacy;
    case 'overview':
    case 'career':
    case 'wealth':
    case 'dasha':
    case 'reasoning':
    case 'detailed':
      return legacy;
    default:
      return 'home';
  }
}

export function mapAppPageToLegacyTab(page: AppPage): AppTab | undefined {
  switch (page) {
    case 'overview':
      return 'life-analysis';
    case 'dasha':
      return 'dasha-timing';
    case 'detailed':
      return 'report';
    case 'horoscope':
    case 'planets':
    case 'transit':
    case 'divisional':
    case 'nakshatras':
    case 'relationships':
    case 'validator':
      return page;
    case 'career':
    case 'wealth':
    case 'reasoning':
    case 'home':
    default:
      return undefined;
  }
}

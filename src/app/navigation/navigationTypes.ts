export type ProductPage =
  | 'overview'
  | 'career'
  | 'wealth'
  | 'dasha'
  | 'reasoning'
  | 'detailed';

export type ResearchPage =
  | 'horoscope'
  | 'planets'
  | 'transit'
  | 'divisional'
  | 'nakshatras'
  | 'relationships'
  | 'validator';

export type AppPage = ProductPage | ResearchPage | 'home' | 'workspace' | 'ai' | 'ai-explanation' | 'notfound';

export interface ProductNavigationItem {
  readonly id: ProductPage;
  readonly labelKey: string;
  readonly descriptionKey: string;
  readonly label: string;
  readonly description: string;
}

export interface ResearchNavigationItem {
  readonly id: ResearchPage;
  readonly labelKey: string;
  readonly descriptionKey?: string;
}

import React from 'react';
import type { DashaTimingViewModel } from '../../product/dasha-timing';
import type { DashaTimingProjectionStatus } from '../../app/AppState';

export interface DashaTimelineProps {
  readonly viewModel?: DashaTimingViewModel;
  readonly projectionStatus?: DashaTimingProjectionStatus;
  readonly onRetry?: () => Promise<void>;
}

// Wiring boundary; inline presentation follows in the next commit.
export function DashaTimeline(_props: DashaTimelineProps) {
  return null;
}

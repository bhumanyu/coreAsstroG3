import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningChainNodeViewModel } from '../../product/analysis/reasoningViewModel';
import {
  getDirectionBadgeClass,
  getPromiseStrengthBadgeClass,
  getVargaRelationshipBadgeClass,
  getAvailabilityBadgeClass
} from './reasoningFormat';
import { GitCommit, Star, Layers, Clock, Compass, BrainCircuit } from 'lucide-react';
import { enumLabel, type EnumLabelTranslator } from '../../i18n/enumLabels';

export interface ReasoningNodeProps {
  readonly node: ReasoningChainNodeViewModel;
  readonly stepNumber?: number;
}

const getNodeIcon = (type: string) => {
  switch (type) {
    case 'PROMISE':
      return <Star className="w-4 h-4 text-amber-400" aria-hidden="true" />;
    case 'VARGA':
      return <Layers className="w-4 h-4 text-ca-primary" aria-hidden="true" />;
    case 'ACTIVATION':
      return <Clock className="w-4 h-4 text-sky-400" aria-hidden="true" />;
    case 'TRANSIT':
      return <Compass className="w-4 h-4 text-teal-400" aria-hidden="true" />;
    case 'SYNTHESIS':
      return <BrainCircuit className="w-4 h-4 text-purple-400" aria-hidden="true" />;
    default:
      return <GitCommit className="w-4 h-4 text-ca-primary" aria-hidden="true" />;
  }
};

function getTransitBadgeClass(effect?: string): string {
  const upper = effect?.toUpperCase();
  switch (upper) {
    case 'TRIGGER':
    case 'SUPPORT':
    case 'SUPPORTS':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'CHALLENGE':
    case 'CHALLENGES':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MODIFIER':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    default:
      return 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted';
  }
}

interface BadgeData {
  text: string;
  badgeClass: string;
}

function resolveNodeBadge(node: ReasoningChainNodeViewModel, t: EnumLabelTranslator): BadgeData | null {
  if (node.type === 'PROMISE' && node.promiseStrength) {
    return {
      text: enumLabel(t, 'promiseStrength', node.promiseStrength),
      badgeClass: getPromiseStrengthBadgeClass(node.promiseStrength)
    };
  }

  if (node.type === 'VARGA' && node.vargaRelationship) {
    return {
      text: enumLabel(t, 'divisionalRelationship', node.vargaRelationship),
      badgeClass: getVargaRelationshipBadgeClass(node.vargaRelationship)
    };
  }

  if (node.type === 'ACTIVATION') {
    const dir = node.dashaDirection ?? node.direction;
    if (dir) {
      return {
        text: enumLabel(t, 'productDirection', dir),
        badgeClass: getDirectionBadgeClass(dir)
      };
    }
    if (node.availability && node.availability !== 'AVAILABLE') {
      return {
        text: enumLabel(t, 'productAvailability', node.availability),
        badgeClass: getAvailabilityBadgeClass(node.availability)
      };
    }
  }

  if (node.type === 'TRANSIT' && node.transitEffect) {
    return {
      text: enumLabel(t, 'transitEffect', node.transitEffect),
      badgeClass: getTransitBadgeClass(node.transitEffect)
    };
  }

  if (node.type === 'SYNTHESIS') {
    if (node.direction) {
      return {
        text: enumLabel(t, 'productDirection', node.direction),
        badgeClass: getDirectionBadgeClass(node.direction)
      };
    }
    return null;
  }

  if (node.direction) {
    return {
      text: enumLabel(t, 'productDirection', node.direction),
      badgeClass: getDirectionBadgeClass(node.direction)
    };
  }

  return null;
}

// Reasoning chain nodes carry domain narrative statements (not
// ProductEvidence), so they are outside the UserFacingEvidence
// projection; enum badges are already localized via enumLabel.
export const ReasoningNode: React.FC<ReasoningNodeProps> = ({ node, stepNumber }) => {
  const { t } = useTranslation('enums');
  const badge = resolveNodeBadge(node, t);

  return (
    <div className="relative flex items-start gap-4 p-4 rounded-xl bg-ca-bg/60 border border-ca-border/80 hover:border-ca-border-hover transition-colors">
      <div className="flex flex-col items-center shrink-0">
        <div className="w-8 h-8 rounded-full bg-ca-primary/10 border border-ca-primary/30 flex items-center justify-center text-xs font-mono-code font-bold text-ca-primary">
          {stepNumber !== undefined ? String(stepNumber).padStart(2, '0') : getNodeIcon(node.type)}
        </div>
      </div>

      <div className="space-y-2 flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-ca-text">{node.label}</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-code uppercase bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border/60">
              {enumLabel(t, 'reasoningNodeType', node.type)}
            </span>
          </div>

          {badge && (
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${badge.badgeClass}`}>
              {badge.text}
            </span>
          )}
        </div>

        {node.statement ? (
          <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
            {node.statement}
          </p>
        ) : null}
      </div>
    </div>
  );
};

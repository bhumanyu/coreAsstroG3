import { careerStatusLabel } from './careerStatusLabels';
import { careerFallback, type CareerTranslator } from './careerFallback';
export function careerCandidateLabels(enumT: CareerTranslator, careerT: CareerTranslator, status: string) {
  return {
    label: careerStatusLabel(enumT, 'careerExpressionQualification', status),
    explanation: careerFallback(careerT, 'career', 'presentation.candidate.' + status)
  };
}

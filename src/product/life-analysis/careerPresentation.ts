/** Keep C11 diagnostic sentences and serialized enum values in technical details. */
export function careerPresentation(value?: string): string | undefined {
  if (!value || /\b(?:[A-Z]+(?:_[A-Z]+)+|SUPPORT|CHALLENGE|MIXED|SUPPORTED|CHALLENGED|UNAVAILABLE|NEUTRAL)\b/.test(value)) {
    return undefined;
  }
  return value;
}

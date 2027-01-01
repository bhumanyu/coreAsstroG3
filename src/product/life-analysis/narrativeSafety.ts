/** Presentation-only defense in depth; structured producer metadata remains preferable. */
export function containsTechnicalIdentifier(value: string): boolean {
  return /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]*)+\b/.test(value)
    || /\b[a-zA-Z][a-zA-Z0-9]*(?:_[a-zA-Z0-9]+)+\b/.test(value)
    || /\b(?:rule|evidence|candidate|occurrence|source|derivedFrom)(?:Id|Ids|Key|Keys)\b/i.test(value)
    || /\b(?:ev|rule|evidence|candidate|occurrence)[-_:][a-z0-9_-]+\b/i.test(value)
    || /\b(?:C\d+[A-Z]?|CW-\d+)[_-][a-z0-9_-]*\b/i.test(value)
    || /\b(?:INSUFFICIENT_DATA|STRONGLY_SUPPORTED|NO_MATERIAL_TRIGGER|AVAILABLE|UNAVAILABLE|SUPPORTED|CHALLENGED|CONDITIONAL|PARTIAL|BLOCKED|UNKNOWN|MIXED|SUPPORT|CHALLENGE|NEUTRAL|CONFIRMS)\b/.test(value)
    || /^[A-Z][A-Z0-9_]*$/.test(value.trim());
}

/**
 * Temporary script heuristic, NOT language identification. A predominantly Latin
 * text can be French, and Devanagari can be Marathi or Sanskrit. Until producers
 * supply language metadata, these cannot be reliably distinguished.
 */
export function matchesNarrativeScript(value: string, language: string): boolean {
  const base = language.trim().toLowerCase().split(/[-_]/)[0];
  const letters = Array.from(value).filter(ch => /\p{L}/u.test(ch));
  if (!letters.length || !['en', 'hi'].includes(base)) return false;
  const script = base === 'hi' ? /\p{Script=Devanagari}/u : /\p{Script=Latin}/u;
  return letters.filter(ch => script.test(ch)).length / letters.length > 0.8;
}

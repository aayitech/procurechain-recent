import { type SiteLocale, translatePhrase } from './i18n';

// Fold typed and displayed French alike. Keep the original labels and queries intact.
export function searchText(value: string, locale: SiteLocale): string {
  const lower = value.toLowerCase();
  return locale === 'fr' ? lower.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'") : lower;
}

export function matchesFrenchLabel(label: string, needle: string): boolean {
  return searchText(translatePhrase(label, 'fr'), 'fr').includes(needle);
}

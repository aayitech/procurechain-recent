'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { translatePhrase } from '@/lib/i18n';
import type { NewsArticle } from '@/types/news';

type Pair = { sourceLanguage: string; targetLanguage: string };
type LocalTranslator = { translate(text: string): Promise<string>; destroy(): void };
type TranslatorFactory = {
  availability(pair: Pair): Promise<string>;
  create(pair: Pair): Promise<LocalTranslator>;
};

// Only translate the headlines and excerpts shown after ranking. Leave the
// shared news data, links, source names and search keywords in their original form.
export function useNewsCopy(stories: NewsArticle[], includeExcerpts: boolean) {
  const { locale } = useLanguage();
  const [recent, setRecent] = useState(() => new Map<string, string>());

  useEffect(() => {
    if (locale !== 'fr' || !stories.length) return;
    const api = (window as Window & { Translator?: TranslatorFactory }).Translator;
    if (!api) return;
    const unknown = new Set(stories.flatMap(s => includeExcerpts ? [s.title, s.description] : [s.title])
      .filter(text => text && translatePhrase(text, 'fr') === text));
    if (!unknown.size) return;

    let cancelled = false;
    const pair = { sourceLanguage: 'en', targetLanguage: 'fr' };
    async function translate(api: TranslatorFactory) {
      // Use an installed on-device language pair only. No downloads or external requests.
      if (await api.availability(pair) !== 'available' || cancelled) return;
      const translator = await api.create(pair);
      try {
        const copy = new Map<string, string>();
        for (const text of Array.from(unknown)) {
          if (cancelled) return;
          const result = await translator.translate(text);
          if (result.trim()) copy.set(text, result);
        }
        if (!cancelled) setRecent(copy);
      } finally {
        translator.destroy();
      }
    }
    void translate(api).catch(() => { /* Keep the publisher’s text if translation fails. */ });
    return () => { cancelled = true; };
  }, [stories, includeExcerpts, locale]);

  return (text: string) => {
    if (!text || locale === 'en') return text;
    const reviewed = translatePhrase(text, locale);
    return locale === 'fr' && reviewed === text ? recent.get(text) ?? text : reviewed;
  };
}

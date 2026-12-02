import { en, type TranslationSchema } from './en';

export type LocaleCode = 'en';

const dictionaries: Record<LocaleCode, TranslationSchema> = {
  en,
};

export const currentLocale: LocaleCode = 'en';

export function getTranslations(locale: LocaleCode = currentLocale): TranslationSchema {
  return dictionaries[locale] ?? en;
}

export { en };

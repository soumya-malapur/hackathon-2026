import { bn } from './locales/bn';
import { en } from './locales/en';
import { hi } from './locales/hi';
import { kn } from './locales/kn';
import { validateTranslations } from './validateTranslations';

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ (Kannada)' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা (Bengali)' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी (Hindi)' },
];

export const TRANSLATIONS = {
  en,
  kn,
  bn,
  hi,
};

if (import.meta?.env?.DEV) {
  validateTranslations(TRANSLATIONS);
}

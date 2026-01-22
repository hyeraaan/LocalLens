import { create } from 'zustand';
import { translations, Locale } from '@/lib/i18n';

interface LanguageState {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    t: (key: keyof typeof translations['en']) => string;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
    locale: 'ko', // Default to Korean as per user preference in this interaction
    setLocale: (locale) => set({ locale }),
    t: (key) => {
        const locale = get().locale;
        return translations[locale][key];
    }
}));

import { Button } from "@/components/ui/button";
import { useLanguageStore } from "@/store/useLanguageStore";
import { Globe } from "lucide-react";

export function LanguageToggle() {
    const { locale, setLocale } = useLanguageStore();

    const toggleLanguage = () => {
        setLocale(locale === 'en' ? 'ko' : 'en');
    };

    return (
        <Button variant="ghost" size="sm" onClick={toggleLanguage} style={{ width: 'auto' }}>
            <Globe style={{ marginRight: '0.5rem', width: '1rem', height: '1rem' }} />
            {locale === 'en' ? 'EN' : 'KO'}
        </Button>
    );
}

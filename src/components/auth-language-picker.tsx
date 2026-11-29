"use client";

import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGE_NATIVE_NAMES, normalizeLanguage } from "@/lib/translations";

export function AuthLanguagePicker() {
    const { language, languages, setLanguage, t } = useLanguage();

    return (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
            <label htmlFor="auth-language">{t.settings.language}</label>
            <select
                id="auth-language"
                className="h-9 rounded-md border border-input bg-background px-2 text-foreground"
                value={language}
                onChange={(event) => setLanguage(normalizeLanguage(event.target.value))}
            >
                {languages.map((code) => (
                    <option key={code} value={code} lang={code === "zh" ? "zh-CN" : code}>
                        {LANGUAGE_NATIVE_NAMES[code]}
                    </option>
                ))}
            </select>
        </div>
    );
}

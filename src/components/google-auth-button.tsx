"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { getProviders, signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import googleLogo from "./google-g.png";

export function GoogleAuthButton() {
    const { t, language } = useLanguage();
    const [available, setAvailable] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setError(new URLSearchParams(window.location.search).get("error"));
        getProviders()
            .then((providers) => setAvailable(Boolean(providers?.google)))
            .catch(() => setAvailable(false));
    }, []);

    const start = async () => {
        setPending(true);
        setError(null);
        try {
            await signIn("google", { callbackUrl: "/" }, { hl: language === "zh" ? "zh-CN" : language });
        } catch {
            setError("OAuthSignin");
            setPending(false);
        }
    };

    if (!available) return null;

    const message = error === "OAuthAccountNotLinked" ? t.auth.google.accountExists
        : error === "GoogleRegistrationClosed" ? t.auth.register.disabled
        : error && t.auth.google.failed;

    return (
        <div className="space-y-2">
            <Button type="button" variant="outline" className="w-full gap-2.5 border-[#747775] bg-white text-[#1f1f1f] hover:bg-gray-50 hover:text-[#1f1f1f]" onClick={start} disabled={pending}>
                <Image src={googleLogo} alt="" width={18} height={18} unoptimized />
                {t.auth.google.action}
            </Button>
            {message && <p role="alert" className="text-center text-sm text-red-500">{message}</p>}
        </div>
    );
}

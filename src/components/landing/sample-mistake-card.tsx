"use client";

import React, { useState } from "react";
import { Sparkles, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

type SampleTab = "mistake" | "diagnosis" | "practice";

export function SampleMistakeCard() {
    const { t } = useLanguage();
    const s = t.landing.sample;
    const [tab, setTab] = useState<SampleTab>("mistake");
    const [showAnswer, setShowAnswer] = useState(false);

    const sources = [s.source1, s.source2, s.source3, s.source4];

    return (
        <div className="sn-hatch">
            <div className="sn-card flex flex-col gap-4 p-5">
                <div className="flex items-center gap-3">
                    <span className="sn-bento-ico size-9">
                        <Sparkles className="size-[18px]" aria-hidden />
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold tracking-[-0.02em] text-[var(--sn-text)]">
                            {s.title}
                        </p>
                        <p className="truncate text-[12px] text-[var(--sn-faint)]">{s.meta}</p>
                    </div>
                    <span className="ml-auto flex shrink-0 items-center gap-1.5">
                        <span className="inline-flex items-center rounded-full border border-[var(--sn-brand-ink)]/40 bg-[var(--sn-brand-soft)] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--sn-brand-ink)]">
                            {s.aiBadge}
                        </span>
                        <span className="sn-kicker rounded-full border border-[var(--sn-line)] px-2 py-0.5">
                            {s.liveBadge}
                        </span>
                    </span>
                </div>

                <div
                    role="tablist"
                    aria-label={s.title}
                    className="grid grid-cols-3 gap-1.5 rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-1"
                >
                    {([
                        ["mistake", s.tabMistake],
                        ["diagnosis", s.tabDiagnosis],
                        ["practice", s.tabPractice],
                    ] as const).map(([key, label]) => {
                        const active = tab === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setTab(key)}
                                className={`h-8 rounded-[8px] px-2 text-[12px] font-semibold transition-colors cursor-pointer ${
                                    active
                                        ? "bg-[var(--sn-card)] text-[var(--sn-text)] shadow-[inset_0_1px_0_oklch(1_0_0/0.06)]"
                                        : "text-[var(--sn-faint)] hover:text-[var(--sn-muted)]"
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>

                {tab === "mistake" && (
                    <div className="flex flex-col gap-3">
                        <div className="rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-3.5">
                            <p className="sn-kicker">{s.problemLabel}</p>
                            <p className="sn-mono mt-1.5 text-[13.5px] font-semibold text-[var(--sn-text)]">
                                {s.problemText}
                            </p>
                        </div>
                        <div className="rounded-[11px] border border-[var(--sn-down)]/30 bg-[var(--sn-down-soft)]/45 p-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--sn-down)]">
                                    <AlertCircle className="size-3.5" aria-hidden />
                                    {s.wrongLabel}
                                </span>
                                <span className="rounded-full border border-[var(--sn-down)]/35 px-2 py-0.5 text-[11px] font-semibold text-[var(--sn-down)]">
                                    {s.wrongTag}
                                </span>
                            </div>
                            <p className="sn-mono mt-1.5 text-[13px] text-[var(--sn-text)]">{s.wrongText}</p>
                        </div>
                    </div>
                )}

                {tab === "diagnosis" && (
                    <div className="flex flex-col gap-3">
                        <div className="rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-3.5">
                            <p className="sn-kicker text-[var(--sn-warn)]">{s.diagnosisLabel}</p>
                            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--sn-muted)]">
                                {s.diagnosisText}
                            </p>
                        </div>
                        <div className="rounded-[11px] border border-[var(--sn-up)]/30 bg-[var(--sn-up-soft)]/40 p-3.5">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--sn-up)]">
                                <CheckCircle2 className="size-3.5" aria-hidden />
                                {s.solutionLabel}
                            </span>
                            <p className="sn-mono mt-1.5 text-[13px] font-semibold text-[var(--sn-text)]">
                                {s.solutionText}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="sn-kicker mr-1">{s.tagsLabel}:</span>
                            <span className="rounded-md border border-[var(--sn-brand-ink)]/35 bg-[var(--sn-brand-soft)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--sn-brand-ink)]">
                                {s.tag1}
                            </span>
                            <span className="rounded-md border border-[var(--sn-line)] bg-[var(--sn-canvas)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--sn-muted)]">
                                {s.tag2}
                            </span>
                        </div>
                    </div>
                )}

                {tab === "practice" && (
                    <div className="flex flex-col gap-3">
                        <div className="rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-3.5">
                            <p className="sn-kicker text-[var(--sn-brand-ink)]">{s.practicePromptLabel}</p>
                            <p className="sn-mono mt-1.5 text-[13.5px] font-semibold leading-relaxed text-[var(--sn-text)]">
                                {s.practicePrompt}
                            </p>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => setShowAnswer((v) => !v)}
                                className="sn-btn sn-btn-ghost h-8 px-3 text-[12px]"
                            >
                                {showAnswer ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
                                {showAnswer ? s.hideAnswer : s.revealAnswer}
                            </button>
                            <span className="sn-mono text-[11.5px] text-[var(--sn-faint)]">x² − 7x + 10 = 0</span>
                        </div>
                        {showAnswer && (
                            <div className="rounded-[11px] border border-[var(--sn-up)]/30 bg-[var(--sn-up-soft)]/40 p-3">
                                <p className="sn-mono text-[13px] font-semibold text-[var(--sn-up)]">
                                    {s.practiceAnswer}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                <div className="border-t border-[var(--sn-line)] pt-3">
                    <p className="sn-kicker">{s.sourcesLabel}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {sources.map((src) => (
                            <span
                                key={src}
                                className="rounded-md border border-[var(--sn-line)] px-1.5 py-0.5 text-[11px] text-[var(--sn-muted)]"
                            >
                                ↗ {src}
                            </span>
                        ))}
                    </div>
                </div>
                <p className="text-[12px] text-[var(--sn-faint)]">{s.footnote}</p>
            </div>
        </div>
    );
}

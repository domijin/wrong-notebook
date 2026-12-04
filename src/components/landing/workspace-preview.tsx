"use client";

import React, { useState } from "react";
import {
    BarChart3,
    BookOpen,
    Check,
    Printer,
    Sparkles,
    Plus,
    Languages,
    Sigma,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

type PreviewTab = "overview" | "notebook" | "practice" | "print";

export function WorkspacePreview() {
    const { t } = useLanguage();
    const ins = t.landing.inside;
    const [activeTab, setActiveTab] = useState<PreviewTab>("overview");
    const [drillCount, setDrillCount] = useState(1);

    const tabs: { id: PreviewTab; label: string; mono?: boolean }[] = [
        { id: "overview", label: ins.tabOverview },
        { id: "notebook", label: ins.tabNotebook, mono: true },
        { id: "practice", label: ins.tabPractice },
        { id: "print", label: ins.tabPrint },
    ];

    return (
        <div className="sn-chrome-frame">
            <div className="flex items-end gap-1 overflow-x-auto px-3 pt-2" role="tablist" aria-label={ins.kicker}>
                {tabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveTab(tab.id)}
                            className={`sn-chrome-tab ${active ? "is-active" : ""} ${tab.mono ? "sn-mono text-[12.5px]" : ""}`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
                <span
                    aria-hidden
                    className="mb-1 ml-1 grid size-7 flex-none place-items-center rounded-lg text-white/50"
                >
                    <Plus className="size-4" />
                </span>
            </div>

            <div className="flex flex-col gap-3 rounded-[15px] bg-[var(--sn-canvas)] p-3 md:p-4">
                {activeTab === "overview" && (
                    <>
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {[
                                { label: ins.previewCollected, value: "128", accent: "text-[var(--sn-text)]", icon: BookOpen },
                                { label: ins.previewMastered, value: "94", accent: "text-[var(--sn-up)]", icon: Check },
                                { label: ins.previewRate, value: "73.4%", accent: "text-[var(--sn-brand-ink)]", icon: BarChart3 },
                                { label: ins.previewStreak, value: "216", accent: "text-[var(--sn-text)]", icon: Sparkles },
                            ].map(({ label, value, accent, icon: Icon }) => (
                                <div key={label} className="sn-hatch">
                                    <div className="sn-card flex flex-col gap-2 p-3.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[12.5px] font-semibold text-[var(--sn-muted)]">{label}</span>
                                            <span className="sn-bento-ico size-7">
                                                <Icon className="size-3.5" aria-hidden />
                                            </span>
                                        </div>
                                        <p className={`sn-mono text-[24px] font-bold tracking-tight ${accent}`}>{value}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <section className="sn-hatch">
                            <div className="flex flex-wrap items-end justify-between gap-2 px-3 pt-2.5 pb-2">
                                <div>
                                    <h3 className="text-[15px] font-bold tracking-[-0.02em] text-[var(--sn-text)]">
                                        {ins.previewRecentTitle}
                                    </h3>
                                    <p className="text-[12.5px] text-[var(--sn-faint)]">{ins.previewRecentSub}</p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--sn-faint)]">
                                    <span className="sn-live-dot" aria-hidden />
                                    SQLite + Prisma
                                </span>
                            </div>
                            <div className="grid gap-3 p-1 md:grid-cols-2">
                                <div className="sn-card flex items-center justify-between gap-3 p-4">
                                    <div className="min-w-0">
                                        <p className="truncate text-[14px] font-semibold text-[var(--sn-text)]">
                                            {ins.previewItem1Title}
                                        </p>
                                        <p className="mt-1 truncate text-[12.5px] text-[var(--sn-faint)]">
                                            {ins.previewItem1Meta}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full border border-[var(--sn-warn)]/40 bg-[var(--sn-warn)]/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--sn-warn)]">
                                        {ins.previewItem1Status}
                                    </span>
                                </div>
                                <div className="sn-card flex items-center justify-between gap-3 p-4">
                                    <div className="min-w-0">
                                        <p className="truncate text-[14px] font-semibold text-[var(--sn-text)]">
                                            {ins.previewItem2Title}
                                        </p>
                                        <p className="mt-1 truncate text-[12.5px] text-[var(--sn-faint)]">
                                            {ins.previewItem2Meta}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full border border-[var(--sn-up)]/40 bg-[var(--sn-up-soft)]/50 px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--sn-up)]">
                                        {ins.previewItem2Status}
                                    </span>
                                </div>
                            </div>
                        </section>
                    </>
                )}

                {activeTab === "notebook" && (
                    <div className="grid gap-3 md:grid-cols-2">
                        <section className="sn-hatch">
                            <div className="sn-card flex h-full flex-col justify-between gap-4 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-[14.5px] font-bold text-[var(--sn-text)]">{ins.previewGeoTitle}</p>
                                        <p className="mt-0.5 text-[12.5px] text-[var(--sn-faint)]">{ins.previewGeoSub}</p>
                                    </div>
                                    <span className="rounded-full border border-[var(--sn-brand-ink)]/40 bg-[var(--sn-brand-soft)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--sn-brand-ink)]">
                                        {ins.previewGeoBadge}
                                    </span>
                                </div>
                                <div className="rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-3">
                                    <svg viewBox="0 0 320 130" className="h-[130px] w-full" aria-hidden>
                                        <line x1="20" y1="108" x2="300" y2="108" stroke="oklch(0.36 0.01 95)" strokeWidth="1" strokeDasharray="3 3" />
                                        <polygon points="155,20 55,108 265,108" fill="oklch(0.80 0.13 176 / 0.08)" stroke="oklch(0.85 0.12 176)" strokeWidth="1.8" />
                                        <line x1="105" y1="64" x2="210" y2="64" stroke="oklch(0.76 0.119 70)" strokeWidth="1.8" strokeDasharray="4 3" />
                                        <circle cx="155" cy="20" r="3.5" fill="oklch(0.85 0.12 176)" />
                                        <circle cx="55" cy="108" r="3.5" fill="oklch(0.85 0.12 176)" />
                                        <circle cx="265" cy="108" r="3.5" fill="oklch(0.85 0.12 176)" />
                                        <circle cx="105" cy="64" r="3.5" fill="oklch(0.76 0.119 70)" />
                                        <circle cx="210" cy="64" r="3.5" fill="oklch(0.76 0.119 70)" />
                                        <text x="163" y="23" fill="oklch(0.95 0.006 95)" fontSize="11">A</text>
                                        <text x="41" y="114" fill="oklch(0.95 0.006 95)" fontSize="11">B</text>
                                        <text x="271" y="114" fill="oklch(0.95 0.006 95)" fontSize="11">C</text>
                                        <text x="90" y="61" fill="oklch(0.76 0.119 70)" fontSize="11">D</text>
                                        <text x="216" y="61" fill="oklch(0.76 0.119 70)" fontSize="11">E</text>
                                    </svg>
                                </div>
                                <p className="text-[12.5px] text-[var(--sn-muted)]">{ins.previewGeoCaption}</p>
                            </div>
                        </section>

                        <section className="sn-hatch">
                            <div className="sn-card flex h-full flex-col justify-between gap-4 p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[var(--sn-text)]">
                                        <Sigma className="size-4 text-[var(--sn-brand-ink)]" aria-hidden />
                                        KaTeX
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sn-line)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sn-muted)]">
                                        <Languages className="size-3.5 text-[var(--sn-brand-ink)]" aria-hidden />
                                        EN / 中文 / ES
                                    </span>
                                </div>
                                <div className="space-y-2.5 rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-3.5">
                                    <p className="sn-mono text-[13px] text-[var(--sn-text)]">
                                        DE ∥ BC,  DE = ½ BC
                                    </p>
                                    <p className="sn-mono text-[12.5px] text-[var(--sn-muted)]">
                                        S(△ADE) : S(△ABC) = 1 : 4
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {["Geometry", "Similar Triangles", "Grade 9"].map((tag) => (
                                        <span
                                            key={tag}
                                            className="rounded-md border border-[var(--sn-line)] bg-[var(--sn-canvas)] px-2 py-0.5 text-[11.5px] text-[var(--sn-muted)]"
                                        >
                                            #{tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === "practice" && (
                    <section className="sn-hatch">
                        <div className="sn-card flex flex-col gap-4 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className="text-[15px] font-bold text-[var(--sn-text)]">{ins.previewPracticeTitle}</p>
                                    <p className="text-[12.5px] text-[var(--sn-faint)]">{ins.previewPracticeSub}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDrillCount((c) => (c % 3) + 1)}
                                    className="sn-btn sn-btn-primary h-9 px-3.5 text-[12.5px]"
                                >
                                    <Sparkles className="size-3.5" aria-hidden />
                                    {ins.previewPracticeAction} ({drillCount}/3)
                                </button>
                            </div>
                            <div className="rounded-[11px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] p-4">
                                <p className="sn-mono text-[13.5px] font-semibold text-[var(--sn-text)]">
                                    {drillCount === 1 && "1. Solve x² − 7x + 10 = 0 and verify with Vieta's formulas."}
                                    {drillCount === 2 && "2. Given x₁ + x₂ = 6 and x₁x₂ = 8, form the monic quadratic equation."}
                                    {drillCount === 3 && "3. Find k if x = 3 is a root of x² − kx + 12 = 0, then find the other root."}
                                </p>
                            </div>
                        </div>
                    </section>
                )}

                {activeTab === "print" && (
                    <section className="sn-hatch">
                        <div className="sn-card grid gap-4 p-4 md:grid-cols-2">
                            <div className="space-y-2.5">
                                <div className="flex items-center gap-2">
                                    <Printer className="size-4 text-[var(--sn-brand-ink)]" aria-hidden />
                                    <p className="text-[15px] font-bold text-[var(--sn-text)]">{ins.previewPrintTitle}</p>
                                </div>
                                <p className="text-[12.5px] text-[var(--sn-faint)]">{ins.previewPrintSub}</p>
                                <ul className="space-y-2 pt-1">
                                    {[
                                        [ins.previewPrintOpt1, false],
                                        [ins.previewPrintOpt2, false],
                                        [ins.previewPrintOpt3, true],
                                        [ins.previewPrintOpt4, true],
                                    ].map(([label, on]) => (
                                        <li
                                            key={label as string}
                                            className="flex items-center justify-between rounded-[9px] border border-[var(--sn-line)] bg-[var(--sn-canvas)] px-3 py-2 text-[12.5px] text-[var(--sn-muted)]"
                                        >
                                            <span>{label}</span>
                                            <span
                                                className={`sn-kicker rounded-full px-2 py-0.5 ${
                                                    on
                                                        ? "bg-[var(--sn-brand-soft)] text-[var(--sn-brand-ink)]"
                                                        : "border border-[var(--sn-line)] text-[var(--sn-faint)]"
                                                }`}
                                            >
                                                {on ? "ON" : "OFF"}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="rounded-[12px] border border-[var(--sn-line-strong)] bg-white p-4 text-zinc-900 shadow-sm">
                                <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                                    <span className="text-[12px] font-bold tracking-tight">Study Note · A4 Worksheet</span>
                                    <span className="sn-mono text-[10px] text-zinc-500">2026-12-03</span>
                                </div>
                                <div className="mt-3 space-y-2.5 text-[11.5px]">
                                    <div className="rounded border border-zinc-200 p-2.5">
                                        <p className="font-semibold">1. Solve: x² − 6x + 5 = 0</p>
                                        <p className="mt-1 text-[10.5px] text-zinc-500">#Quadratic Equations · #Factoring</p>
                                    </div>
                                    <div className="rounded border border-zinc-200 p-2.5">
                                        <p className="font-semibold">2. Solve: x² − 7x + 10 = 0</p>
                                        <p className="mt-1 text-[10.5px] text-zinc-500">#Quadratic Equations · #Vieta</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}

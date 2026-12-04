"use client";

import React from "react";
import Link from "next/link";
import {
    Camera,
    Sparkles,
    Tags,
    Printer,
    Sigma,
    SlidersHorizontal,
    BookOpen,
    GraduationCap,
    Users,
    HeartHandshake,
    Check,
    Minus,
    X,
    Lock,
    Globe,
    type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGE_NATIVE_NAMES, normalizeLanguage } from "@/lib/translations";
import { BrandMark } from "./brand-mark";
import { SampleMistakeCard } from "./sample-mistake-card";
import { WorkspacePreview } from "./workspace-preview";
import "./landing.css";

function SectionHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
    return (
        <div className="mb-8 max-w-2xl">
            <p className="sn-kicker text-[var(--sn-brand-ink)]">{kicker}</p>
            <h2 className="mt-2 text-[32px] font-bold leading-[1.1] tracking-[-0.04em] text-[var(--sn-text)] md:text-[40px]">
                {title}
            </h2>
            {sub && <p className="mt-3 text-[16px] leading-relaxed text-[var(--sn-muted)]">{sub}</p>}
        </div>
    );
}

function HatchIconCard({
    icon: Icon,
    title,
    children,
}: {
    icon: LucideIcon;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <div className="sn-hatch">
            <div className="sn-card flex h-full flex-col gap-3 p-5">
                <span className="sn-bento-ico size-9">
                    <Icon className="size-[18px]" aria-hidden />
                </span>
                <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--sn-text)]">{title}</h3>
                <div className="text-[14px] leading-relaxed text-[var(--sn-muted)]">{children}</div>
            </div>
        </div>
    );
}

type CellState = "yes" | "partial" | "no";

export function LandingPage({
    allowRegistration,
    isAuthenticated,
}: {
    allowRegistration: boolean;
    isAuthenticated: boolean;
}) {
    const { language, languages, setLanguage, t } = useLanguage();
    const l = t.landing;
    const brandName = t.app.appName || "Study Note";
    const startHref = isAuthenticated ? "/" : allowRegistration ? "/register" : "/login";

    const steps = [
        { icon: Camera, title: l.how.step1Title, body: l.how.step1Body },
        { icon: Tags, title: l.how.step2Title, body: l.how.step2Body },
        { icon: Printer, title: l.how.step3Title, body: l.how.step3Body },
    ];

    const useCases = [
        { icon: GraduationCap, title: l.useCases.card1Title, body: l.useCases.card1Body },
        { icon: HeartHandshake, title: l.useCases.card2Title, body: l.useCases.card2Body },
        { icon: Users, title: l.useCases.card3Title, body: l.useCases.card3Body },
    ];

    const compareCols = [l.compare.colPhotos, l.compare.colPaper, l.compare.colChat, l.compare.colUs];
    const compareRows: { label: string; cells: CellState[] }[] = [
        { label: l.compare.rowOrganized, cells: ["no", "partial", "no", "yes"] },
        { label: l.compare.rowDiagnosis, cells: ["no", "partial", "partial", "yes"] },
        { label: l.compare.rowPractice, cells: ["no", "no", "partial", "yes"] },
        { label: l.compare.rowPrint, cells: ["no", "no", "no", "yes"] },
    ];

    const bento = [
        { icon: Camera, title: l.inside.bento1Title, body: l.inside.bento1Body },
        { icon: Tags, title: l.inside.bento2Title, body: l.inside.bento2Body },
        { icon: Sparkles, title: l.inside.bento3Title, body: l.inside.bento3Body },
        { icon: Sigma, title: l.inside.bento4Title, body: l.inside.bento4Body },
        { icon: Printer, title: l.inside.bento5Title, body: l.inside.bento5Body },
        { icon: SlidersHorizontal, title: l.inside.bento6Title, body: l.inside.bento6Body },
    ];

    const renderCell = (state: CellState, isUs: boolean) => {
        if (state === "yes") {
            return (
                <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                        isUs
                            ? "bg-[var(--sn-brand-soft)] text-[var(--sn-brand-ink)]"
                            : "bg-[var(--sn-up-soft)]/50 text-[var(--sn-up)]"
                    }`}
                >
                    <Check className="size-3.5" aria-hidden />
                    {l.compare.yes}
                </span>
            );
        }
        if (state === "partial") {
            return (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sn-line)] px-2.5 py-0.5 text-[12px] text-[var(--sn-muted)]">
                    <Minus className="size-3.5" aria-hidden />
                    {l.compare.partial}
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 text-[12px] text-[var(--sn-faint)]">
                <X className="size-3.5 opacity-70" aria-hidden />
                {l.compare.no}
            </span>
        );
    };

    return (
        <div className="sn-landing">
            <header className="sticky top-0 z-40 border-b border-[var(--sn-line)]/50 bg-[var(--sn-page)]/85 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-3 sm:gap-5 sm:px-5">
                    <Link href="/" aria-label={brandName} className="shrink-0">
                        <BrandMark name={brandName} compact />
                    </Link>

                    <nav className="hidden items-center gap-1 md:flex">
                        <a href="#how" className="sn-nav-link">{l.nav.workflow}</a>
                        <a href="#use-cases" className="sn-nav-link">{l.nav.useCases}</a>
                        <a href="#inside" className="sn-nav-link">{l.nav.features}</a>
                    </nav>

                    <div className="ml-auto flex items-center gap-2">
                        {isAuthenticated ? (
                            <Link href="/" className="sn-btn sn-btn-primary h-9">
                                {l.nav.openWorkspace}
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="sn-btn h-9 px-3 text-[var(--sn-muted)] hover:bg-white/5 hover:text-[var(--sn-text)]"
                                >
                                    {l.nav.signIn}
                                </Link>
                                <Link href={startHref} className="sn-btn sn-btn-primary h-9">
                                    {l.nav.getStarted}
                                </Link>
                            </>
                        )}

                        <label className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--sn-line)] bg-[var(--sn-card)] px-2.5 text-[12.5px] font-semibold text-[var(--sn-muted)] hover:border-[var(--sn-line-strong)]">
                            <Globe className="size-3.5 text-[var(--sn-brand-ink)]" aria-hidden />
                            <span className="sr-only">{l.nav.languageLabel}</span>
                            <select
                                aria-label={l.nav.languageLabel}
                                value={language}
                                onChange={(e) => setLanguage(normalizeLanguage(e.target.value))}
                                className="cursor-pointer bg-transparent text-[var(--sn-text)] outline-none"
                            >
                                {languages.map((code) => (
                                    <option
                                        key={code}
                                        value={code}
                                        lang={code === "zh" ? "zh-CN" : code}
                                        className="bg-[#232220] text-[#f3f2ee]"
                                    >
                                        {LANGUAGE_NATIVE_NAMES[code]}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero */}
                <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 pt-14 md:pt-20 lg:grid-cols-[minmax(0,1fr)_420px]">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--sn-line)] bg-[var(--sn-card)] px-3 py-1 text-[12px] font-medium text-[var(--sn-muted)]">
                            <span className="sn-live-dot" aria-hidden />
                            <span>{l.hero.status}</span>
                        </div>

                        <h1 className="mt-6 text-[42px] font-bold leading-[1.03] tracking-[-0.05em] text-[var(--sn-text)] md:text-[62px]">
                            {l.hero.titleLine1}
                            <br />
                            {l.hero.titleLine2}
                        </h1>

                        <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[var(--sn-muted)]">
                            {l.hero.subtitle}
                        </p>

                        <ul className="mt-6 flex max-w-xl flex-wrap gap-x-5 gap-y-2.5 text-[14px] text-[var(--sn-muted)]">
                            <li className="flex items-center gap-2">
                                <Camera className="size-4 text-[var(--sn-brand-ink)]" aria-hidden />
                                {l.hero.proofOcr}
                            </li>
                            <li className="flex items-center gap-2">
                                <Sigma className="size-4 text-[var(--sn-brand-ink)]" aria-hidden />
                                {l.hero.proofMath}
                            </li>
                            <li className="flex items-center gap-2">
                                <Sparkles className="size-4 text-[var(--sn-brand-ink)]" aria-hidden />
                                {l.hero.proofPractice}
                            </li>
                            <li className="flex items-center gap-2">
                                <Printer className="size-4 text-[var(--sn-brand-ink)]" aria-hidden />
                                {l.hero.proofPrint}
                            </li>
                        </ul>

                        <div className="mt-8 flex flex-wrap items-center gap-2.5">
                            <Link href={startHref} className="sn-btn sn-btn-primary h-11 px-5 text-[15px]">
                                {isAuthenticated ? l.nav.openWorkspace : l.hero.ctaPrimary}
                            </Link>
                            <a href="#how" className="sn-btn sn-btn-ghost h-11 px-5 text-[15px]">
                                {l.hero.ctaSecondary}
                            </a>
                        </div>

                        <p className="mt-3.5 max-w-xl text-[13px] text-[var(--sn-faint)]">
                            {l.hero.providersNote}
                        </p>

                        <div className="mt-8 flex max-w-xl items-start gap-3 rounded-[14px] border border-[var(--sn-line)] bg-[var(--sn-card)] p-4 shadow-[inset_0_1px_0_oklch(1_0_0/0.05)]">
                            <span className="grid size-7 flex-none place-items-center rounded-full bg-[var(--sn-brand-soft)] text-[var(--sn-brand-ink)]">
                                <Lock className="size-3.5" aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <p className="sn-kicker text-[var(--sn-brand-ink)]">{l.hero.noticeKicker}</p>
                                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--sn-muted)]">
                                    {l.hero.noticeBody}
                                </p>
                            </div>
                        </div>
                    </div>

                    <SampleMistakeCard />
                </section>

                {/* How it works */}
                <section id="how" className="mx-auto mt-28 max-w-[1200px] scroll-mt-24 px-5">
                    <SectionHead kicker={l.how.kicker} title={l.how.title} sub={l.how.sub} />
                    <div className="grid gap-3 md:grid-cols-3">
                        {steps.map(({ icon, title, body }, i) => (
                            <HatchIconCard key={title} icon={icon} title={`${i + 1}. ${title}`}>
                                {body}
                            </HatchIconCard>
                        ))}
                    </div>
                    <div className="mt-3 flex items-start gap-3 rounded-[14px] border border-[var(--sn-line)] bg-[var(--sn-card)] p-4">
                        <BookOpen className="mt-0.5 size-4 flex-none text-[var(--sn-brand-ink)]" aria-hidden />
                        <p className="text-[14px] leading-relaxed text-[var(--sn-muted)]">
                            <span className="sn-kicker mr-2 rounded-full border border-[var(--sn-line-strong)] px-2 py-0.5 text-[var(--sn-brand-ink)]">
                                {l.how.noteBadge}
                            </span>
                            {l.how.noteBody}
                        </p>
                    </div>
                </section>

                {/* Use cases + comparison */}
                <section id="use-cases" className="mx-auto mt-28 max-w-[1200px] scroll-mt-24 px-5">
                    <SectionHead kicker={l.useCases.kicker} title={l.useCases.title} sub={l.useCases.sub} />
                    <div className="grid gap-3 md:grid-cols-3">
                        {useCases.map(({ icon, title, body }) => (
                            <HatchIconCard key={title} icon={icon} title={title}>
                                {body}
                            </HatchIconCard>
                        ))}
                    </div>

                    <div className="mt-14">
                        <SectionHead kicker={l.compare.kicker} title={l.compare.title} sub={l.compare.sub} />
                        <div className="sn-hatch">
                            <div className="sn-card overflow-x-auto">
                                <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">
                                    <thead>
                                        <tr className="border-b border-[var(--sn-line)]">
                                            <th className="px-5 py-3.5 font-semibold text-[var(--sn-faint)]" />
                                            {compareCols.map((col, idx) => (
                                                <th
                                                    key={col}
                                                    className={`px-4 py-3.5 font-bold ${
                                                        idx === 3 ? "text-[var(--sn-brand-ink)]" : "text-[var(--sn-muted)]"
                                                    }`}
                                                >
                                                    {col}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {compareRows.map((row) => (
                                            <tr key={row.label} className="border-b border-[var(--sn-line)]/70 last:border-b-0">
                                                <td className="px-5 py-3.5 font-semibold text-[var(--sn-text)]">{row.label}</td>
                                                {row.cells.map((cell, idx) => (
                                                    <td key={`${row.label}-${idx}`} className="px-4 py-3.5">
                                                        {renderCell(cell, idx === 3)}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Inside the workspace */}
                <section id="inside" className="mx-auto mt-28 max-w-[1200px] scroll-mt-24 px-5">
                    <SectionHead kicker={l.inside.kicker} title={l.inside.title} sub={l.inside.sub} />
                    <WorkspacePreview />
                    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {bento.map(({ icon, title, body }) => (
                            <HatchIconCard key={title} icon={icon} title={title}>
                                {body}
                            </HatchIconCard>
                        ))}
                    </div>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <Link href={startHref} className="sn-btn sn-btn-primary h-10 px-4 text-[14px]">
                            {isAuthenticated ? l.nav.openWorkspace : l.inside.ctaOpen}
                        </Link>
                        {!isAuthenticated && (
                            <Link href="/login" className="sn-btn sn-btn-ghost h-10 px-4 text-[14px]">
                                {l.nav.signIn}
                            </Link>
                        )}
                    </div>
                </section>
            </main>

            <footer className="mx-auto mt-24 flex max-w-[1200px] flex-col gap-6 border-t border-[var(--sn-line)] px-5 py-10 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-col gap-2">
                    <BrandMark name={brandName} />
                    <p className="text-[13px] text-[var(--sn-faint)]">{l.footer.tagline}</p>
                    <p className="text-[12px] text-[var(--sn-faint)]">
                        <a
                            href="https://github.com/wttwins/wrong-notebook"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-4 hover:text-[var(--sn-text)]"
                        >
                            {l.footer.attribution}
                        </a>
                    </p>
                </div>
                <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-semibold text-[var(--sn-muted)]">
                    <a href="#how" className="transition-colors hover:text-[var(--sn-text)]">
                        {l.footer.workflow}
                    </a>
                    <a href="#inside" className="transition-colors hover:text-[var(--sn-text)]">
                        {l.footer.features}
                    </a>
                    {isAuthenticated ? (
                        <Link href="/" className="transition-colors hover:text-[var(--sn-text)]">
                            {l.footer.workspace}
                        </Link>
                    ) : (
                        <>
                            <Link href="/login" className="transition-colors hover:text-[var(--sn-text)]">
                                {l.footer.signIn}
                            </Link>
                            {allowRegistration && (
                                <Link href="/register" className="transition-colors hover:text-[var(--sn-text)]">
                                    {l.footer.getStarted}
                                </Link>
                            )}
                        </>
                    )}
                </nav>
            </footer>
        </div>
    );
}

import React from "react";

export function BrandMark({ name, compact = false }: { name: string; compact?: boolean }) {
    return (
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap align-middle text-[14px] font-semibold text-[var(--sn-text)] sm:text-[15px]">
            <svg
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
            >
                <rect x="1" y="1" width="26" height="26" rx="7" fill="#1E2423" stroke="#313B39" strokeWidth="1.2" />
                <path
                    d="M8.5 8.5H16.5C18.1569 8.5 19.5 9.84315 19.5 11.5V19.5H10.5C9.39543 19.5 8.5 18.6046 8.5 17.5V8.5Z"
                    stroke="#47D9BB"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                />
                <path d="M12 12.2H16.2" stroke="#47D9BB" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M12 15.6H15" stroke="#8CEAD6" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="19.5" cy="8.5" r="2.1" fill="#47D9BB" />
            </svg>
            <span className={compact ? "hidden min-[400px]:inline" : undefined}>{name}</span>
        </span>
    );
}

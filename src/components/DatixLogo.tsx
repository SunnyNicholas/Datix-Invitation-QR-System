import React from "react";

/**
 * Datix Solution brand mark: an ascending bar chart with a growth arrow, in
 * the brand's teal/orange duotone. Drop-in replacement for the old Sparkles
 * icon wherever the app shows its own branding (as opposed to event/guest
 * content, which keeps its own design).
 */
export function DatixLogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="16" width="3.5" height="5" rx="1" fill="#2DD4BF" />
      <rect x="8.5" y="11" width="3.5" height="10" rx="1" fill="#FB923C" />
      <rect x="14" y="6" width="3.5" height="15" rx="1" fill="#2DD4BF" />
      <path
        d="M14.5 9L20 3.5M20 3.5H16M20 3.5V7.5"
        stroke="#FB923C"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

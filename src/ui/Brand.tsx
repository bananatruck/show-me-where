/** The mark: three lines of text on a proof sheet, the middle one highlighted. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <rect width="16" height="16" rx="3" style={{ fill: "var(--ink)" }} />
      <path d="M3.5 4.5h9M3.5 11.5h6" style={{ stroke: "var(--canvas)" }} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M3 8h10" style={{ stroke: "var(--mark-stripe)" }} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export const SOURCE_URL = "https://github.com/bananatruck/show-me-where";

export function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

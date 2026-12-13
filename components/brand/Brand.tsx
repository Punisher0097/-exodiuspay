// Exodiuspay symbol: three payment routes run round as concentric arcs (the bowl
// of a q) and converge into one signed exit — the tail. Works from 16px
// favicon to animated brand element.

const C = { x: 15, y: 15 };
const RADII = [11.5, 8, 4.5];
const START = 80; // degrees, clockwise from +x (svg y-down)
const SWEEP = 296;
export const TAIL_END = { x: 28.4, y: 28.4 };

const pt = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: C.x + r * Math.cos(a), y: C.y + r * Math.sin(a) };
};

export function routePaths() {
  return RADII.map((r) => {
    const s = pt(r, START);
    const e = pt(r, START + SWEEP);
    // round the bowl, then every route runs out to the same signed exit
    const t = pt(r, START + SWEEP + 26);
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 1 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)} Q ${t.x.toFixed(2)} ${t.y.toFixed(2)} ${TAIL_END.x} ${TAIL_END.y}`;
  });
}

export function Symbol({ size = 22, className = "", title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {routePaths().map((d, i) => (
        <path key={i} d={d} stroke="currentColor" strokeWidth={i === 0 ? 1.9 : 1.6} strokeLinecap="round" strokeLinejoin="round" opacity={1 - i * 0.18} />
      ))}
      <circle cx={TAIL_END.x} cy={TAIL_END.y} r={1.5} fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className = "", size = 20 }: { className?: string; size?: number }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label="Exodiuspay" role="img">
      <Symbol size={size + 2} />
      <span aria-hidden="true" className="font-semibold" style={{ fontSize: size, letterSpacing: "-0.045em", lineHeight: 1 }}>exodiuspay</span>
    </span>
  );
}

export const X_URL = "https://x.com/exodiuspay";

/** The X glyph, drawn as a plain shape (no badge or wordmark). */
export function XIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z" />
    </svg>
  );
}

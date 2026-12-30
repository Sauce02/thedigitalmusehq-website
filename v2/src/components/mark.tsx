/** The mark: a book opened all the way round, seen from above. The same form turns in the hero. */
export function Mark({ size = 30 }: { size?: number }) {
  const n = 16;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2,
          r = i % 2 ? 22 : 29,
          c = Math.cos(a),
          s = Math.sin(a),
          k = 9;
        const f = (x: number) => x.toFixed(1);
        return (
          <path
            key={i}
            d={`M${f(32 + c * 5)} ${f(32 + s * 5)}Q${f(32 + c * r * 0.6 - s * k * 0.5)} ${f(32 + s * r * 0.6 + c * k * 0.5)} ${f(32 + c * r)} ${f(32 + s * r)}`}
          />
        );
      })}
    </svg>
  );
}
export const Wordmark = () => (
  <span className="flex items-center gap-2 min-[381px]:gap-2.5">
    <Mark />
    <span className="font-display text-[1.3rem] min-[381px]:text-[1.45rem] leading-none tracking-tight whitespace-nowrap">
      <i>The</i> Digital Muse
    </span>
  </span>
);

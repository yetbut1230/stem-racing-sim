const PIECES = Array.from({ length: 28 }, (_, i) => i);
const COLORS = ['#16324F', '#0284C7', '#DC2626', '#F59E0B', '#059669'];

export function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="confetti-layer" aria-hidden="true">
      {PIECES.map((i) => {
        const left = ((i * 37) % 94) + 3;
        const delay = ((i * 73) % 600) / 1000;
        const duration = 1.6 + ((i * 19) % 10) * 0.14;
        const color = COLORS[i % COLORS.length];
        const rot = (i * 47) % 360;
        return (
          <span
            key={i}
            className="confetti-piece"
            style={{
              left: `${left}%`,
              backgroundColor: color,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              transform: `rotate(${rot}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}

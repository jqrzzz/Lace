import Image from "next/image";

// Keep the outlined lettering from the press kit. Each petal can be drawn
// independently, while the finished mark matches the original vector artwork.
function Rosette() {
  return (
    <svg viewBox="0 0 100 100" className="brand-rosette" aria-hidden="true" fill="none"
      stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`rotate(${30 * i} 50 50)`} style={{ animationDelay: `${i * 30}ms` }}>
          <path pathLength={1} strokeWidth="1.9" d="M50 43Q37 30 50 14Q63 30 50 43Z" />
          <path pathLength={1} strokeWidth="1.5" d="M50 43V24M42 20L39 10" />
          <circle cx="38" cy="6.5" r="1.7" fill="currentColor" stroke="none" />
        </g>
      ))}
      <circle cx="50" cy="50" r="7.3" strokeWidth="2" />
      <circle cx="50" cy="50" r="3" stroke="none" fill="currentColor" />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="brand-signature">
      <Rosette />
      <span className="brand-lettering">
        <Image src="/brand/lace-by-la-luz.svg" alt="Lace by La Luz" width={242} height={76} loading="eager" unoptimized />
      </span>
    </span>
  );
}

export function BrandIntro() {
  return (
    <div className="brand-intro" aria-hidden="true">
      <div className="intro-mark">
        <Brand />
      </div>
    </div>
  );
}

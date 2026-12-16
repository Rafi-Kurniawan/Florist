'use client';

const PETALS = [
  { left: '4%', size: 17, duration: '11s', delay: '0s', color: '#fda4af' },
  { left: '11%', size: 13, duration: '13.5s', delay: '3.1s', color: '#f9a8d4' },
  { left: '18%', size: 19, duration: '10.5s', delay: '1.6s', color: '#fecdd3' },
  { left: '27%', size: 15, duration: '12.8s', delay: '4.4s', color: '#fbcfe8' },
  { left: '36%', size: 14, duration: '14s', delay: '0.8s', color: '#fda4af' },
  { left: '46%', size: 18, duration: '11.8s', delay: '2.6s', color: '#fecdd3' },
  { left: '55%', size: 13, duration: '13.2s', delay: '5.2s', color: '#f9a8d4' },
  { left: '64%', size: 20, duration: '11.2s', delay: '1.9s', color: '#fda4af' },
  { left: '74%', size: 15, duration: '12.5s', delay: '3.7s', color: '#fbcfe8' },
  { left: '83%', size: 18, duration: '10.2s', delay: '0.5s', color: '#fecdd3' },
  { left: '91%', size: 14, duration: '13.8s', delay: '2.9s', color: '#f9a8d4' },
  { left: '96%', size: 16, duration: '11.5s', delay: '4.8s', color: '#fda4af' },
];

const SPARKLES = [
  { top: '18%', left: '16%', size: 16, delay: '0s', duration: '3.2s' },
  { top: '68%', left: '20%', size: 12, delay: '1.1s', duration: '2.8s' },
  { top: '24%', left: '82%', size: 18, delay: '0.6s', duration: '3.6s' },
  { top: '72%', left: '78%', size: 14, delay: '1.8s', duration: '3.0s' },
  { top: '42%', left: '10%', size: 12, delay: '2.2s', duration: '3.4s' },
  { top: '46%', left: '89%', size: 13, delay: '1.5s', duration: '2.9s' },
];

export default function HeroDecorations() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Ambient floating pastel blobs */}
      <div className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-rose-200/40 blur-3xl animate-blob" />
      <div
        className="absolute top-12 -right-16 w-80 h-80 rounded-full bg-pink-200/40 blur-3xl animate-blob"
        style={{ animationDelay: '2.5s' }}
      />
      <div
        className="absolute -bottom-20 left-1/3 w-72 h-72 rounded-full bg-amber-100/45 blur-3xl animate-blob"
        style={{ animationDelay: '5s' }}
      />

      {/* Twinkling soft floral sparkles */}
      {SPARKLES.map((sp, idx) => (
        <svg
          key={`sp-${idx}`}
          width={sp.size}
          height={sp.size}
          viewBox="0 0 24 24"
          fill="none"
          className="hidden sm:block absolute animate-twinkle"
          style={{
            top: sp.top,
            left: sp.left,
            animationDelay: sp.delay,
            animationDuration: sp.duration,
          }}
        >
          <path
            d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
            fill="#fb7185"
            fillOpacity="0.65"
          />
        </svg>
      ))}

      {/* Gentle falling petals */}
      {PETALS.map((petal, idx) => (
        <svg
          key={`petal-${idx}`}
          width={petal.size}
          height={petal.size}
          viewBox="0 0 24 24"
          fill="none"
          className="absolute -top-6 animate-petal"
          style={{
            left: petal.left,
            animationDuration: petal.duration,
            animationDelay: petal.delay,
          }}
        >
          <path
            d="M12 2C15.5 5.2 19 9.2 17.5 14.5C16.4 18.4 13.5 21 12 22C10.5 21 7.6 18.4 6.5 14.5C5 9.2 8.5 5.2 12 2Z"
            fill={petal.color}
            fillOpacity="0.72"
          />
        </svg>
      ))}
    </div>
  );
}

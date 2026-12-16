'use client';

const PETALS = [
  { left: '6%', size: 18, duration: '11s', delay: '0s', color: '#fda4af' },
  { left: '16%', size: 14, duration: '13s', delay: '2.2s', color: '#f9a8d4' },
  { left: '28%', size: 20, duration: '10.5s', delay: '4.1s', color: '#fecdd3' },
  { left: '44%', size: 15, duration: '14s', delay: '1.3s', color: '#fbcfe8' },
  { left: '62%', size: 19, duration: '11.5s', delay: '3.4s', color: '#fda4af' },
  { left: '76%', size: 14, duration: '12.5s', delay: '0.7s', color: '#f9a8d4' },
  { left: '88%', size: 18, duration: '10s', delay: '5s', color: '#fecdd3' },
  { left: '94%', size: 13, duration: '13.5s', delay: '2.8s', color: '#fbcfe8' },
];

export default function HeroDecorations() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      {/* Ambient floating pastel blobs */}
      <div className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-rose-200/45 blur-3xl animate-blob" />
      <div
        className="absolute top-12 -right-16 w-80 h-80 rounded-full bg-pink-200/45 blur-3xl animate-blob"
        style={{ animationDelay: '2.5s' }}
      />
      <div
        className="absolute -bottom-20 left-1/3 w-72 h-72 rounded-full bg-amber-100/50 blur-3xl animate-blob"
        style={{ animationDelay: '5s' }}
      />

      {/* Floating decorative floral icons on desktop edges */}
      <span className="hidden md:block absolute top-14 left-[9%] text-2xl opacity-70 animate-float">
        🌸
      </span>
      <span
        className="hidden md:block absolute bottom-14 left-[14%] text-xl opacity-65 animate-float-reverse"
        style={{ animationDelay: '1.2s' }}
      >
        🌷
      </span>
      <span
        className="hidden md:block absolute top-16 right-[10%] text-2xl opacity-70 animate-float-slow"
        style={{ animationDelay: '0.8s' }}
      >
        💐
      </span>
      <span
        className="hidden md:block absolute bottom-12 right-[14%] text-xl opacity-65 animate-float"
        style={{ animationDelay: '2s' }}
      >
        🎀
      </span>

      {/* Gentle falling petals */}
      {PETALS.map((petal, idx) => (
        <svg
          key={idx}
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
            fillOpacity="0.75"
          />
        </svg>
      ))}
    </div>
  );
}

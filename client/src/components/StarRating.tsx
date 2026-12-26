import { Star } from 'lucide-react';

export function StarRating({ stars, size = 14 }: { stars: number; size?: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${stars} star hotel`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={i < stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200 fill-slate-200'}
        />
      ))}
    </div>
  );
}

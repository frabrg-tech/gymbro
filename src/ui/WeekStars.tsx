const STAR = 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9 5.7 21.4 7 14.3 1.8 9.3l7.1-.9z'

/** One star per finished workout this week. */
export function WeekStars({ done, target }: { done: number; target: number }) {
  return (
    <div className="stars" role="img" aria-label={`${done} of ${target} workouts done this week`}>
      {Array.from({ length: Math.max(done, target) }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={i < done ? 'on' : undefined} style={{ animationDelay: `${i * 90}ms` }}><path d={STAR} /></svg>
      ))}
    </div>
  )
}

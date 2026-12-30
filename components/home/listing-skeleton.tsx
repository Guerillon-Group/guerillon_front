/** Même gabarit que RailCard, affiché pendant le chargement. */
export function RailCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      <div className="skeleton aspect-[20/19] w-full rounded-[20px]" />
      <div className="skeleton mt-3 h-4 w-3/4 rounded-md" />
      <div className="skeleton mt-2 h-4 w-1/2 rounded-md" />
      <div className="skeleton mt-3 h-4 w-2/5 rounded-md" />
    </div>
  )
}

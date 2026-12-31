'use client'

import { useState } from 'react'
import Image from 'next/image'

import { plural } from '@/lib/dashboard'
import { hasReviews, type Listing, type ListingReview } from '@/lib/properties'
import { formatDay } from '@/lib/stay'
import { ClampedText, outlineClass } from './clamped-text'

const VISIBLE = 3

export const ratingWord = (rating: number) =>
  rating >= 4.5 ? 'Excellent' : rating >= 4 ? 'Très bien' : rating >= 3 ? 'Bien' : ''

export function RatingBadge({ rating }: { rating: number }) {
  return (
    <span className="flex h-9 min-w-11 items-center justify-center rounded-[14px_14px_14px_0] bg-primary/10 px-2 text-base font-semibold text-primary tabular-nums">
      {rating.toFixed(1).replace('.', ',')}
    </span>
  )
}

export function Reviews({ listing }: { listing: Listing }) {
  const [open, setOpen] = useState(false)

  if (!hasReviews(listing)) {
    return (
      <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
        Personne n’a encore donné son avis sur ce bien. Seuls les voyageurs qui y ont réservé un séjour peuvent en laisser un.
      </p>
    )
  }

  const list = listing.reviewList ?? []
  const word = ratingWord(listing.rating)

  return (
    <>
      <div className="mt-4 flex items-center gap-3">
        <RatingBadge rating={listing.rating} />
        {word && <span className="text-base font-semibold text-primary">{word}</span>}
        <span className="text-[15px] text-muted-foreground">{listing.reviews} avis</span>
      </div>

      {list.length > 0 && (
        <>
          <dl aria-label="Répartition des notes" className="mt-6 grid max-w-sm gap-1.5">
            {[5, 4, 3, 2, 1].map((score) => {
              const count = list.filter((review) => Math.round(review.rating) === score).length
              return (
                <div key={score} className="flex items-center gap-3 text-sm">
                  <dt className="w-3 font-semibold tabular-nums">{score}</dt>
                  <dd className="flex flex-1 items-center gap-3">
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-primary/10" aria-hidden="true">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${(count / list.length) * 100}%` }} />
                    </span>
                    <span className="w-12 text-muted-foreground tabular-nums">{plural(count, 'avis', 'avis')}</span>
                  </dd>
                </div>
              )
            })}
          </dl>

          <ul className="mt-8 grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(open ? list : list.slice(0, VISIBLE)).map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </ul>
          {list.length > VISIBLE && (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`mt-6 ${outlineClass}`}>
              {open ? 'Réduire' : `Voir les ${list.length} avis`}
            </button>
          )}
        </>
      )}
    </>
  )
}

function ReviewCard({ review }: { review: ListingReview }) {
  return (
    <li className="flex h-full flex-col rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        {review.avatar ? (
          <Image src={review.avatar} alt="" width={96} height={96} className="size-12 rounded-full object-cover" />
        ) : (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground" aria-hidden="true">
            {review.author.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{review.author}</p>
          {review.date && <p className="text-sm text-muted-foreground">{formatDay(review.date)}</p>}
        </div>
        <RatingBadge rating={review.rating} />
      </div>
      {review.comment && (
        <ClampedText
          text={review.comment}
          clampClass="line-clamp-3"
          className="mt-3 text-[15px] leading-relaxed text-foreground"
          buttonClass="mt-2 h-9 cursor-pointer self-end rounded-lg px-2 text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30"
        />
      )}
    </li>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { HelpLayout } from '@/components/help/help-layout'
import { helpTopics } from '@/lib/help'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return helpTopics.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const topic = helpTopics.find((item) => item.slug === slug)
  return { title: `${topic?.title ?? 'Aide'} — MBIYO Real Estate`, description: topic?.summary }
}

export default async function HelpTopicPage({ params }: Props) {
  const { slug } = await params
  const topic = helpTopics.find((item) => item.slug === slug)
  if (!topic) notFound()

  return (
    <HelpLayout>
      <Link
        href="/aide"
        className="inline-flex h-11 items-center gap-2 rounded-lg text-[15px] font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        Aide
      </Link>
      <h1 className="mt-3 font-display text-[28px] leading-tight font-semibold tracking-tight md:text-[40px]">{topic.title}</h1>

      <div className="mt-8 grid gap-10 md:grid-cols-[240px_minmax(0,1fr)] md:gap-16">
        <nav aria-label="Questions de ce sujet" className="self-start md:sticky md:top-28">
          <ul className="border-l border-border">
            {topic.articles.map((article) => (
              <li key={article.id}>
                <a
                  href={`#${article.id}`}
                  className="flex min-h-11 items-center px-4 py-1.5 text-[15px] text-muted-foreground outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  {article.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-10">
          {topic.articles.map((article) => (
            <section key={article.id} id={article.id} className="scroll-mt-28">
              <h2 className="font-display text-xl font-semibold tracking-tight">{article.title}</h2>
              {article.body.map((paragraph) => (
                <p key={paragraph} className="mt-3 max-w-[66ch] text-base leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </HelpLayout>
  )
}

import Image from 'next/image'
import Link from 'next/link'

import { Reveal } from '@/components/reveal'

const featuredCities = [
  { name: 'Goma', province: 'Nord-Kivu', districts: 'Himbi, Lac Vert, Ndosho, Karisimbi', image: '/images/appartement-goma.png' },
  { name: 'Kinshasa', province: 'Kinshasa', districts: 'Gombe, Ngaliema, Kintambo', image: '/images/kinshasa-skyline.png' },
  { name: 'Bukavu', province: 'Sud-Kivu', districts: 'Ibanda, Muhungu, La Botte, Kadutu', image: '/images/studio-bukavu.png' },
  { name: 'Lubumbashi', province: 'Haut-Katanga', districts: 'Golf, Kampemba, Centre', image: '/images/duplex-kinshasa.png' },
]

export function CityGroupSection() {
  return (
    <section className="mx-auto w-full max-w-[1280px] px-4 pt-16 md:px-6 md:pt-20">
      <h2 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-foreground md:text-[40px]">
        Nos villes phares
      </h2>

      <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {featuredCities.map((city, index) => (
          <Reveal as="li" key={city.name} delay={index * 80}>
            <Link
              href={`/carte?q=${encodeURIComponent(city.name)}`}
              className="group relative flex h-[280px] flex-col justify-end overflow-hidden rounded-2xl p-4 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-[400px] lg:h-[500px]"
            >
              <Image
                src={city.image}
                alt=""
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <h3 className="relative text-xl font-semibold sm:text-[28px]">{city.name}</h3>
              <p className="relative mt-1 text-sm font-medium text-accent sm:text-base">{city.province}</p>
              <p className="relative mt-1.5 hidden text-sm text-white/85 sm:block">{city.districts}</p>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}

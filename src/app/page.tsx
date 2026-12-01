import { ScrollStory } from '@/components/hero/ScrollStory'
import { HomeAnchorScroll } from '@/components/sections/HomeAnchorScroll'
import { PracticesSection } from '@/components/sections/PracticesSection'
import { PublicationsTeaser } from '@/components/sections/PublicationsTeaser'
import { CasesTeaser } from '@/components/sections/CasesTeaser'
import { ContactsSection } from '@/components/sections/ContactsSection'
import { RecognitionTeaser } from '@/components/sections/RecognitionTeaser'
import { getFeaturedPublications } from '@/lib/content'

// Одностраничный сайт. Начало — scroll-story: единое видео-полотно, скролл
// чередует проматывание ролика и «полки покоя» (О нас · Компетенции · Партнёры).
// На мобилке/reduced-motion стори выключается — эти секции идут обычным потоком
// внутри ScrollStory. Дальше — обычные секции сайта.
export default function Home() {
  return (
    <main>
      {/* Доводка скролла при загрузке с якорем ниже стори (навбар/возврат с кейса) */}
      <HomeAnchorScroll />
      <ScrollStory />

      <PracticesSection />
      {/* Публикации — только переход: стопка, каталог и фильтры на /publications */}
      <PublicationsTeaser
        covers={getFeaturedPublications().flatMap((item) =>
          item.cover ? [{ src: item.cover, publisher: item.publisher }] : [],
        )}
      />
      {/* Кейсы — только переход: каталог всех дел на /cases */}
      <CasesTeaser />
      {/* Признание — только переход: рейтинги по годам на /recognition */}
      <RecognitionTeaser />
      <ContactsSection />
    </main>
  )
}

import type { Metadata } from 'next'
import { LegalDocPage } from '@/components/legal/LegalDocPage'
import { PERSONAL_DATA_CONSENT_DOC } from '@/constants/content/legal-docs'
import { SITE_URL } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Согласие на обработку персональных данных — Шумская и партнёры',
  description:
    'Текст согласия на обработку персональных данных, которое посетитель даёт при отправке заявки на сайте shumskaya.pro.',
  alternates: { canonical: `${SITE_URL}/personal-data-consent` },
}

export default function PersonalDataConsentPage() {
  return <LegalDocPage doc={PERSONAL_DATA_CONSENT_DOC} />
}

import { useTranslation } from 'react-i18next'

export function DashboardView() {
  const { t } = useTranslation('budgeting')
  return (
    <section>
      <h1>{t('dashboard.title')}</h1>
      <p>{t('dashboard.empty')}</p>
    </section>
  )
}

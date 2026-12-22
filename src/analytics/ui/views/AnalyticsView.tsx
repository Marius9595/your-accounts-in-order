import { useTranslation } from 'react-i18next'

export function AnalyticsView() {
  const { t } = useTranslation('analytics')
  return <h1>{t('title')}</h1>
}

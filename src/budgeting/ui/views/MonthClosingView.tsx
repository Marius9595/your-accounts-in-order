import { useTranslation } from 'react-i18next'

export function MonthClosingView() {
  const { t } = useTranslation('budgeting')
  return <h1>{t('monthClosing.title')}</h1>
}

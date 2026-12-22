import { useTranslation } from 'react-i18next'

export function AccountsCatalogView() {
  const { t } = useTranslation('budgeting')
  return <h1>{t('accountsCatalog.title')}</h1>
}

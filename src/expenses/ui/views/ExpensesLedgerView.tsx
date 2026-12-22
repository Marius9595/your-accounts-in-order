import { useTranslation } from 'react-i18next'

export function ExpensesLedgerView() {
  const { t } = useTranslation('expenses')
  return (
    <section>
      <h1>{t('title')}</h1>
      <p>{t('empty')}</p>
    </section>
  )
}

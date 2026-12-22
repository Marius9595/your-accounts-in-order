import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import commonEs from '../locales/es.json'
import commonEn from '../locales/en.json'
export type Locale = 'es' | 'en'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: {
      common: typeof commonEs
      budgeting: {
        dashboard: {
          title: string
          empty: string
          initialDescription: string
          initialError: string
          initializing: string
          start: string
          residualName: string
          loading: string
          error: string
          available: string
          income: string
          paid: string
          pending: string
          bankBalance: string
          bankExplanation: string
          overAllocated: string
          accounts: string
        }
        commitments: { title: string }
        accountsCatalog: { title: string }
        monthClosing: { title: string }
      }
      expenses: { title: string; empty: string }
      analytics: { title: string }
    }
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    es: {
      common: commonEs,
    },
    en: {
      common: commonEn,
    },
  },
  lng: 'es',
  fallbackLng: 'es',
  supportedLngs: ['es', 'en'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

export default i18n

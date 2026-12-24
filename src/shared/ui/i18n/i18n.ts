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
          savingsName: string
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
          manageAccounts: string
          negativeBalance: string
          closeMonth: string
          selectPeriod: string
          historical: string
          closedResult: string
          historicalBankUnavailable: string
          archived: string
          retry: string
          accountAvailable: string
          spentOfBudget: string
          progressLabel: string
          noProgress: string
          accountOverBudget: string
          ofInitial: string
          ofInitialOnly: string
          usedLabel: string
          bankShort: string
          accountsCount: string
          manageShort: string
          auto: string
          previousMonth: string
          nextMonth: string
          spentShort: string
        }
        commitments: {
          title: string
          loading: string
          loadError: string
          invalid: string
          saveError: string
          noBudget: string
          goToDashboard: string
          incomes: string
          totalIncome: string
          noIncomes: string
          newIncome: string
          name: string
          amount: string
          create: string
          save: string
          remove: string
          confirmRemove: string
          confirm: string
          cancel: string
          add: string
          edit: string
        }
        obligations: {
          title: string
          pendingTotal: string
          distribution: string
          fixed: string
          shortTerm: string
          mediumTerm: string
          longTerm: string
          filterHorizon: string
          filterStatus: string
          all: string
          pending: string
          paidStatus: string
          paid: string
          empty: string
          editor: string
          new: string
          type: string
          recurring: string
          installment: string
          remainingPayments: string
          remainingLiability: string
          create: string
          confirmRemove: string
          add: string
          pendingCount_one: string
          pendingCount_other: string
          ofTotal: string
          monthly: string
          installments_one: string
          installments_other: string
          paidToggle: string
          filterHorizonShort: string
          pendingPlural: string
          paidPlural: string
        }
        accountsCatalog: {
          title: string
          back: string
          loading: string
          loadError: string
          invalid: string
          saveError: string
          noBudget: string
          newAccount: string
          name: string
          limit: string
          create: string
          list: string
          residual: string
          savings: string
          active: string
          archived: string
          save: string
          archive: string
          reactivate: string
          heading: string
          add: string
          cancel: string
          move: string
          moveHint: string
          auto: string
          savingsBadge: string
          spentOf: string
          available: string
          edit: string
          nameOf: string
          limitOf: string
          assignedLabel: string
          autoHint: string
          savingsHint: string
          archivedHint: string
          distribution: {
            title: string
            initial: string
            assigned: string
            residual: string
            hint: string
            pending: string
            overAllocated: string
            invalid: string
            save: string
          }
        }
        monthClosing: {
          title: string
          back: string
          loading: string
          noBudget: string
          loadError: string
          period: string
          surplus: string
          surplusExplanation: string
          deficit: string
          deficitExplanation: string
          finished: string
          noneFinished: string
          released: string
          pending: string
          backupWarning: string
          backupLink: string
          acknowledge: string
          stale: string
          saveError: string
          refresh: string
          closing: string
          confirm: string
          success: string
          transition: string
          nextOpens: string
          clonesBudget: string
          fixedPending: string
        }
      }
      expenses: {
        title: string
        empty: string
        ledger: {
          loading: string
          loadError: string
          retry: string
          invalid: string
          saveError: string
          search: string
          accountFilter: string
          allAccounts: string
          periodFilter: string
          allPeriods: string
          currentPeriod: string
          archived: string
          searching: string
          empty: string
          noDescription: string
          unknownAccount: string
          historical: string
          edit: string
          delete: string
          save: string
          cancel: string
          confirmDelete: string
          confirm: string
          count_one: string
          count_other: string
          total: string
          month: string
          everything: string
          searchPlaceholder: string
          actions: string
        }
        quick: {
          open: string
          openShort: string
          title: string
          close: string
          loading: string
          loadError: string
          noBudget: string
          invalid: string
          saveError: string
          amount: string
          account: string
          chooseAccount: string
          date: string
          description: string
          period: string
          save: string
        }
      }
      analytics: {
        title: string
        loading: string
        error: string
        retry: string
        window: { label: string; months: string }
        calibration: {
          title: string
          description: string
          caption: string
          account: string
          allocated: string
          average: string
          observed: string
          monthCount: string
          historyNote: string
        }
        liquidity: {
          title: string
          description: string
          current: string
          empty: string
          caption: string
          released: string
          projected: string
          obligations: string
        }
        burnRate: {
          title: string
          description: string
          mismatch: string
          day: string
          spent: string
          current: string
          average: string
          nonPositive: string
          noHistory: string
          months: string
        }
        savings: {
          title: string
          description: string
          noBudget: string
          empty: string
          tableCaption: string
          month: string
          surplus: string
          rate: string
          noRate: string
          rateExplanation: string
        }
      }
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

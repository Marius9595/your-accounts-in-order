import { createContext, useContext, type PropsWithChildren } from 'react'

type Services = Record<string, never>

const ServicesContext = createContext<Services>({})

export function ServicesProvider({ children }: PropsWithChildren) {
  return <ServicesContext.Provider value={{}}>{children}</ServicesContext.Provider>
}

export function useServices(): Services {
  return useContext(ServicesContext)
}

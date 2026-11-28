import type { ReactNode } from 'react'
import { CasperContext } from './context'
import { useCasperBrain, type BrainOptions } from './useCasperBrain'

/** Wrap the page once. Render `<Casper />` anywhere inside, and call `useCasper()` to drive it. */
export function CasperProvider({ children, ...options }: BrainOptions & { children: ReactNode }) {
  const value = useCasperBrain(options)
  return <CasperContext.Provider value={value}>{children}</CasperContext.Provider>
}

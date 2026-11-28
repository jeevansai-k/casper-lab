import { createContext, useContext } from 'react'
import type { CasperApi, CasperBindings, CasperView } from './useCasperBrain'

export type CasperContextValue = { api: CasperApi; view: CasperView; bindings: CasperBindings }

export const CasperContext = createContext<CasperContextValue | null>(null)

function useCasperContext() {
  const value = useContext(CasperContext)
  if (!value) throw new Error('Casper: wrap the page in <CasperProvider>.')
  return value
}

/** Drive Casper from anywhere: `say`, `react`, `poke`, `lookAtElement`, `holdFace`… */
export function useCasper(): CasperApi & { view: CasperView } {
  const { api, view } = useCasperContext()
  return { ...api, view }
}

/** For the <Casper /> component only. */
export function useCasperInternals() {
  return useCasperContext()
}

import { createContext, useContext, useState, type ReactNode } from 'react';

export type Crumb = { label: string; to?: string };

const SetCrumbsContext = createContext<((crumbs: Crumb[] | null) => void) | null>(null);
const CrumbsContext = createContext<Crumb[] | null>(null);

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [crumbs, setCrumbs] = useState<Crumb[] | null>(null);
  return (
    <SetCrumbsContext.Provider value={setCrumbs}>
      <CrumbsContext.Provider value={crumbs}>{children}</CrumbsContext.Provider>
    </SetCrumbsContext.Provider>
  );
}

export function useSetCrumbs() {
  return useContext(SetCrumbsContext);
}

export function useCrumbs() {
  return useContext(CrumbsContext);
}

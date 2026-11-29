import type { ReactNode } from 'react';
import { Toast } from '@heroui/react';

/**
 * HeroUI's `Toast.Provider` is the toast region. Its children render once per
 * toast, so the app itself must stay a sibling or the page stays blank.
 */
export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Toast.Provider />
    </>
  );
}

export { toast } from '@heroui/react';

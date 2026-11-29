import type { ReactNode } from 'react';
import { useLayoutEffect, useRef } from 'react';

import { useSetCrumbs, type Crumb } from '../layout/chrome.js';

export type { Crumb };

export function PageHeader({
  title,
  description,
  actions,
  crumbs,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  crumbs?: Crumb[];
}) {
  const setCrumbs = useSetCrumbs();
  const trail = crumbs && crumbs.length > 0 ? crumbs : [{ label: title }];
  const trailKey = trail.map((crumb) => `${crumb.label}|${crumb.to ?? ''}`).join('>');
  const trailRef = useRef(trail);
  trailRef.current = trail;

  useLayoutEffect(() => {
    if (!setCrumbs) return;
    setCrumbs(trailRef.current);
    return () => setCrumbs(null);
  }, [setCrumbs, trailKey]);

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {title}
        </h1>
        {description ? <p className="max-w-2xl text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

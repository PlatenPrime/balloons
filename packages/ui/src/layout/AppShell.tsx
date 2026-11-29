import type { ReactNode } from 'react';
import { useState } from 'react';
import { Drawer } from '@heroui/react';
import { NavLink, Outlet } from 'react-router-dom';

import { Button } from '../primitives/Button.js';
import { ThemeToggle } from '../theme/ThemeToggle.js';

export type AppShellNavItem = {
  to: string;
  label: string;
  end?: boolean;
};

export function AppShell({
  productLabel,
  navItems,
  onLogout,
  children,
}: {
  productLabel: string;
  navItems: AppShellNavItem[];
  onLogout: () => void;
  children?: ReactNode;
}) {
  const [isNavOpen, setIsNavOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'block rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      isActive
        ? 'bg-accent/20 text-accent'
        : 'text-foreground/80 hover:bg-accent/10 hover:text-foreground',
    ].join(' ');

  const nav = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1" aria-label="Primary">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          {...(item.end === true ? { end: true } : {})}
          className={navLinkClass}
          onClick={() => onNavigate?.()}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-auto flex flex-col gap-2 border-t border-surface-border pt-3">
      <ThemeToggle />
      <Button variant="secondary" onClick={onLogout}>
        Log out
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen md:flex">
      <aside className="bb-glass sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-4 border-r border-surface-border p-4 md:flex">
        <div className="text-sm font-semibold tracking-wide text-foreground">{productLabel}</div>
        {nav()}
        {footer}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bb-glass sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-surface-border px-4 py-3 md:hidden">
          <span className="text-sm font-semibold tracking-wide text-foreground">
            {productLabel}
          </span>
          <Button
            variant="secondary"
            aria-label="Open navigation"
            aria-expanded={isNavOpen}
            onClick={() => setIsNavOpen(true)}
          >
            Menu
          </Button>
          <Drawer>
            <Drawer.Backdrop variant="blur" isOpen={isNavOpen} onOpenChange={setIsNavOpen}>
              <Drawer.Content placement="left">
                <Drawer.Dialog
                  className="bb-glass w-[min(100vw,18rem)] rounded-none border-r border-surface-border p-4"
                  aria-label="Navigation"
                >
                  <Drawer.Header className="mb-3 flex items-center justify-between gap-2 p-0">
                    <Drawer.Heading className="text-sm font-semibold">
                      {productLabel}
                    </Drawer.Heading>
                    <Drawer.CloseTrigger />
                  </Drawer.Header>
                  <Drawer.Body className="flex flex-1 flex-col gap-4 p-0">
                    {nav(() => setIsNavOpen(false))}
                    {footer}
                  </Drawer.Body>
                </Drawer.Dialog>
              </Drawer.Content>
            </Drawer.Backdrop>
          </Drawer>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}

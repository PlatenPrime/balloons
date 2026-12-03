import type { ComponentType, CSSProperties, ReactNode, SVGProps } from 'react';
import { useMemo, useState } from 'react';
import {
  ArrowRightArrowLeft,
  Box,
  ChartAreaStacked,
  ChartColumn,
  ChartLine,
  ChartPie,
  Clock,
  Cubes3,
  Database,
  FileArrowDown,
  HeartPulse,
  Layers,
  LayoutSideContentLeft,
  ScalesUnbalanced,
  Tag,
  Thunderbolt,
} from '@gravity-ui/icons';
import { Breadcrumbs, Drawer } from '@heroui/react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../primitives/Button.js';
import { ThemeToggle } from '../theme/ThemeToggle.js';
import { ChromeProvider, useCrumbs, type Crumb } from './chrome.js';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const ICONS: Record<string, IconComponent> = {
  '/sales': ChartLine,
  '/stock': ChartAreaStacked,
  '/statistics': ChartPie,
  '/comparison': ScalesUnbalanced,
  '/excel': FileArrowDown,
  '/konks': Cubes3,
  '/prods': Tag,
  '/skugrs': Layers,
  '/skus': Box,
  '/slices': Database,
  '/jobs': Clock,
  '/pack-flips': ArrowRightArrowLeft,
  '/band-spike': Thunderbolt,
  '/stock-bands': ChartColumn,
  '/health': HeartPulse,
};

const SIDEBAR_KEY = 'balloons.ui.sidebar';

export type AppShellNavItem = {
  to: string;
  label: string;
  end?: boolean;
  group?: string;
  /** CSS color for active mark; defaults to brand `--accent`. */
  accent?: string;
};

type NavGroup = { label: string; items: AppShellNavItem[] };

function groupNav(items: AppShellNavItem[]): NavGroup[] {
  const order: string[] = [];
  const grouped = new Map<string, AppShellNavItem[]>();
  for (const item of items) {
    const key = item.group ?? '';
    if (!grouped.has(key)) {
      grouped.set(key, []);
      order.push(key);
    }
    grouped.get(key)?.push(item);
  }
  return order.map((label) => ({ label, items: grouped.get(label) ?? [] }));
}

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

function writeCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
  } catch {
    // ignore restricted storage
  }
}

export type AppShellUser = {
  displayName: string;
  avatarUrl: string | null;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return '?';
  const second = parts[1];
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase();
}

function UserChip({ user }: { user: AppShellUser }) {
  const [broken, setBroken] = useState(false);
  const showImage = Boolean(user.avatarUrl) && !broken;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {showImage ? (
        <img
          src={user.avatarUrl ?? ''}
          alt=""
          className="size-7 rounded-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[10px] font-semibold text-foreground"
        >
          {initials(user.displayName)}
        </span>
      )}
      <span className="max-w-[10rem] truncate text-sm text-foreground">{user.displayName}</span>
    </span>
  );
}

export function AppShell({
  productLabel,
  navItems,
  onLogout,
  footerItem,
  user,
  children,
}: {
  productLabel: string;
  navItems: AppShellNavItem[];
  onLogout: () => void;
  footerItem?: AppShellNavItem;
  user?: AppShellUser;
  children?: ReactNode;
}) {
  return (
    <ChromeProvider>
      <ShellFrame
        productLabel={productLabel}
        navItems={navItems}
        onLogout={onLogout}
        {...(footerItem ? { footerItem } : {})}
        {...(user ? { user } : {})}
      >
        {children}
      </ShellFrame>
    </ChromeProvider>
  );
}

function ShellFrame({
  productLabel,
  navItems,
  onLogout,
  footerItem,
  user,
  children,
}: {
  productLabel: string;
  navItems: AppShellNavItem[];
  onLogout: () => void;
  footerItem?: AppShellNavItem;
  user?: AppShellUser;
  children?: ReactNode;
}) {
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const groups = useMemo(() => groupNav(navItems), [navItems]);
  const [brand, product] = productLabel.split('/').map((part) => part.trim());

  const nav = (onNavigate?: () => void, iconOnly = false) => (
    <NavList groups={groups} iconOnly={iconOnly} {...(onNavigate ? { onNavigate } : {})} />
  );

  const footer = (iconOnly = false) => (
    <div className="mt-auto flex flex-col gap-2 border-t border-[var(--border)] pt-3">
      {footerItem ? (
        <NavRow item={footerItem} iconOnly={iconOnly} onNavigate={() => setIsNavOpen(false)} />
      ) : null}
      <Button
        variant="secondary"
        aria-label={collapsed && iconOnly ? 'Expand sidebar' : 'Collapse sidebar'}
        className="hidden md:inline-flex"
        onClick={() => {
          setCollapsed((prev) => {
            const next = !prev;
            writeCollapsed(next);
            return next;
          });
        }}
      >
        <LayoutSideContentLeft className="size-4" />
        {iconOnly ? <span className="sr-only">Collapse sidebar</span> : 'Collapse'}
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={[
          'sticky top-0 hidden h-screen shrink-0 flex-col gap-4 border-r border-[var(--border)] bg-surface p-3 md:flex',
          collapsed ? 'w-16' : 'w-60',
        ].join(' ')}
      >
        <Brand brand={brand ?? productLabel} product={product} collapsed={collapsed} />
        {nav(undefined, collapsed)}
        {footer(collapsed)}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-[var(--border)] bg-background px-4">
          <Button
            variant="secondary"
            className="md:hidden"
            aria-label="Open navigation"
            aria-expanded={isNavOpen}
            onClick={() => setIsNavOpen(true)}
          >
            Menu
          </Button>
          <CrumbBar productLabel={brand ?? productLabel} navItems={navItems} />
          <div className="ml-auto flex items-center gap-2">
            {user ? <UserChip user={user} /> : null}
            <ThemeToggle />
            <Button variant="secondary" onClick={onLogout}>
              Log out
            </Button>
          </div>
          <Drawer>
            <Drawer.Backdrop isOpen={isNavOpen} onOpenChange={setIsNavOpen}>
              <Drawer.Content placement="left">
                <Drawer.Dialog
                  className="w-[min(100vw,18rem)] rounded-none border-r border-[var(--border)] p-4"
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
                    {footerItem ? (
                      <NavRow item={footerItem} onNavigate={() => setIsNavOpen(false)} />
                    ) : null}
                    {user ? <UserChip user={user} /> : null}
                    <Button variant="secondary" onClick={onLogout}>
                      Log out
                    </Button>
                  </Drawer.Body>
                </Drawer.Dialog>
              </Drawer.Content>
            </Drawer.Backdrop>
          </Drawer>
        </header>

        <main className="w-full flex-1 px-4 py-6 md:px-8 md:py-8">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}

function Brand({
  brand,
  product,
  collapsed,
}: {
  brand: string;
  product: string | undefined;
  collapsed: boolean;
}) {
  return (
    <div className="flex items-center gap-2 px-1">
      <span
        className="size-2.5 shrink-0 rounded-full dark:shadow-[0_0_12px_color-mix(in_oklch,var(--accent)_55%,transparent)]"
        style={{
          background:
            'linear-gradient(135deg, var(--accent), var(--chart-1) 45%, var(--chart-2) 100%)',
        }}
        aria-hidden
      />
      {collapsed ? (
        <span className="sr-only">{brand}</span>
      ) : (
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold tracking-tight text-foreground">
            {brand}
          </div>
          {product ? (
            <div className="truncate text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
              {product}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function NavList({
  groups,
  iconOnly,
  onNavigate,
}: {
  groups: NavGroup[];
  iconOnly: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-1 flex-col gap-4 overflow-y-auto" aria-label="Primary">
      {groups.map((group) => (
        <div key={group.label || 'menu'} className="flex flex-col gap-1">
          {group.label && !iconOnly ? (
            <div className="px-3 text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
              {group.label}
            </div>
          ) : null}
          {group.items.map((item) => (
            <NavRow
              key={item.to}
              item={item}
              iconOnly={iconOnly}
              {...(onNavigate ? { onNavigate } : {})}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}

function NavRow({
  item,
  iconOnly = false,
  onNavigate,
}: {
  item: AppShellNavItem;
  iconOnly?: boolean;
  onNavigate?: () => void;
}) {
  const Icon = ICONS[item.to] ?? ChartColumn;
  const accent = item.accent ?? 'var(--accent)';
  const accentVars = { '--nav-accent': accent } as CSSProperties;
  return (
    <NavLink
      to={item.to}
      {...(item.end === true ? { end: true } : {})}
      title={item.label}
      onClick={() => onNavigate?.()}
      style={accentVars}
      className={({ isActive }) =>
        [
          'flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
          iconOnly ? 'justify-center' : '',
          isActive
            ? 'bg-[color-mix(in_oklch,var(--nav-accent)_15%,transparent)] text-[var(--nav-accent)] dark:shadow-[inset_2px_0_0_var(--nav-accent),0_0_18px_color-mix(in_oklch,var(--nav-accent)_35%,transparent)]'
            : 'text-foreground/80 hover:bg-foreground/5 hover:text-foreground',
        ].join(' ')
      }
    >
      <Icon className="size-4 shrink-0" />
      {iconOnly ? <span className="sr-only">{item.label}</span> : item.label}
    </NavLink>
  );
}

function CrumbBar({
  productLabel,
  navItems,
}: {
  productLabel: string;
  navItems: AppShellNavItem[];
}) {
  const crumbs = useCrumbs();
  const location = useLocation();
  const navigate = useNavigate();
  const active = navItems.find(
    (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
  );
  const shown: Crumb[] =
    crumbs ??
    (active
      ? [...(active.group ? [{ label: active.group }] : []), { label: active.label }]
      : [{ label: productLabel }]);

  return (
    <Breadcrumbs className="min-w-0">
      {shown.map((crumb, index) => {
        const isLast = index === shown.length - 1;
        if (isLast || !crumb.to) {
          return <Breadcrumbs.Item key={`${crumb.label}-${index}`}>{crumb.label}</Breadcrumbs.Item>;
        }
        return (
          <Breadcrumbs.Item
            key={`${crumb.label}-${index}`}
            href={crumb.to}
            onClick={(event) => {
              event.preventDefault();
              void navigate(crumb.to ?? '/');
            }}
          >
            {crumb.label}
          </Breadcrumbs.Item>
        );
      })}
    </Breadcrumbs>
  );
}

import { Modal } from '@heroui/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { useContainerInfiniteScroll } from '../hooks/useContainerInfiniteScroll.js';
import { Button } from './Button.js';
import { TextInput } from './Field.js';

export type CatalogEntityOption = {
  value: string;
  title: string;
  imageUrl?: string;
};

function EntityThumb({ imageUrl, title }: { imageUrl?: string; title: string }) {
  if (imageUrl) {
    return (
      <span className="bb-entity-thumb h-7 w-7">
        <img src={imageUrl} alt="" loading="lazy" />
      </span>
    );
  }
  return (
    <span aria-hidden className="bb-entity-thumb h-7 w-7 text-[10px] font-medium text-muted">
      {title.slice(0, 1).toUpperCase() || '?'}
    </span>
  );
}

function OptionRow({
  option,
  selected,
  onSelect,
}: {
  option: CatalogEntityOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-surface-secondary ${
        selected ? 'bg-surface-secondary' : ''
      }`}
      onClick={onSelect}
    >
      <EntityThumb
        {...(option.imageUrl ? { imageUrl: option.imageUrl } : {})}
        title={option.title}
      />
      <span className="min-w-0 flex-1 truncate">{option.title}</span>
      {selected ? <span className="text-xs text-muted">✓</span> : null}
    </button>
  );
}

export function CatalogEntityDialog({
  label,
  dialogTitle,
  value,
  selectedTitle,
  selectedImageUrl,
  placeholder = 'Select…',
  clearOption,
  options,
  search,
  onSearchChange,
  hasNextPage,
  isLoading,
  isFetchingNextPage,
  onLoadMore,
  onSelect,
  disabled,
  emptyMessage = 'No results',
  footer,
}: {
  label: string;
  dialogTitle: string;
  value: string;
  selectedTitle?: string;
  selectedImageUrl?: string;
  placeholder?: string;
  /** Optional top row to clear selection (e.g. All rollup). */
  clearOption?: { value: string; title: string };
  options: CatalogEntityOption[];
  search: string;
  onSearchChange: (next: string) => void;
  hasNextPage: boolean;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onSelect: (value: string) => void;
  disabled?: boolean;
  emptyMessage?: string;
  footer?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const listRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useContainerInfiniteScroll({
    hasNextPage,
    isFetching: isFetchingNextPage || isLoading,
    fetchNextPage: onLoadMore,
    containerRef: listRef,
  });

  useEffect(() => {
    if (!open) return;
    if (!hasNextPage || isLoading || isFetchingNextPage) return;
    const root = listRef.current;
    if (!root) return;
    if (root.scrollHeight <= root.clientHeight + 8) onLoadMore();
  }, [open, options.length, hasNextPage, isLoading, isFetchingNextPage, onLoadMore]);

  const displayTitle = value
    ? (selectedTitle ?? value)
    : clearOption && value === clearOption.value
      ? clearOption.title
      : placeholder;
  const showClearSelected = Boolean(clearOption) && value === (clearOption?.value ?? '');

  return (
    <div className="flex min-w-40 flex-1 flex-col gap-1.5 text-sm">
      <span className="text-xs font-medium tracking-wide text-muted">{label}</span>
      <Button
        variant="secondary"
        disabled={disabled}
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="justify-start"
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {value && !showClearSelected ? (
            <EntityThumb
              {...(selectedImageUrl ? { imageUrl: selectedImageUrl } : {})}
              title={displayTitle}
            />
          ) : null}
          <span className="truncate">{displayTitle}</span>
        </span>
      </Button>

      <Modal>
        <Modal.Backdrop isOpen={open} onOpenChange={setOpen}>
          <Modal.Container>
            <Modal.Dialog className="max-w-md" aria-labelledby={titleId}>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading id={titleId}>{dialogTitle}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="flex flex-col gap-3">
                <TextInput
                  aria-label={`Search ${label}`}
                  placeholder="Search…"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  autoFocus
                />
                <div ref={listRef} className="h-72 overflow-y-auto rounded-md border border-border">
                  {clearOption ? (
                    <OptionRow
                      option={{ value: clearOption.value, title: clearOption.title }}
                      selected={value === clearOption.value}
                      onSelect={() => {
                        onSelect(clearOption.value);
                        setOpen(false);
                      }}
                    />
                  ) : null}
                  {options.map((option) => (
                    <OptionRow
                      key={option.value}
                      option={option}
                      selected={option.value === value}
                      onSelect={() => {
                        onSelect(option.value);
                        setOpen(false);
                      }}
                    />
                  ))}
                  {!isLoading && options.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted">{emptyMessage}</p>
                  ) : null}
                  {isLoading || isFetchingNextPage ? (
                    <p className="px-3 py-2 text-center text-xs text-muted">Loading…</p>
                  ) : null}
                  <div ref={bottomRef} className="h-8" />
                </div>
                {footer}
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}

export function CatalogEntityMultiDialog({
  label,
  dialogTitle,
  values,
  options,
  search,
  onSearchChange,
  hasNextPage,
  isLoading,
  isFetchingNextPage,
  onLoadMore,
  onChange,
  disabled,
  emptyMessage = 'No results',
}: {
  label: string;
  dialogTitle: string;
  values: string[];
  options: CatalogEntityOption[];
  search: string;
  onSearchChange: (next: string) => void;
  hasNextPage: boolean;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onChange: (next: string[]) => void;
  disabled?: boolean;
  emptyMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const listRef = useRef<HTMLDivElement | null>(null);
  const selected = new Set(values);
  const bottomRef = useContainerInfiniteScroll({
    hasNextPage,
    isFetching: isFetchingNextPage || isLoading,
    fetchNextPage: onLoadMore,
    containerRef: listRef,
  });

  useEffect(() => {
    if (!open) return;
    if (!hasNextPage || isLoading || isFetchingNextPage) return;
    const root = listRef.current;
    if (!root) return;
    if (root.scrollHeight <= root.clientHeight + 8) onLoadMore();
  }, [open, options.length, hasNextPage, isLoading, isFetchingNextPage, onLoadMore]);

  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange([...next]);
  }

  return (
    <div className="flex min-w-40 flex-1 flex-col gap-1.5 text-sm">
      <span className="text-xs font-medium tracking-wide text-muted">{label}</span>
      <Button
        variant="secondary"
        disabled={disabled}
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="justify-start"
      >
        <span className="truncate">
          {values.length === 0 ? 'Select…' : `${values.length} selected`}
        </span>
      </Button>

      <Modal>
        <Modal.Backdrop isOpen={open} onOpenChange={setOpen}>
          <Modal.Container>
            <Modal.Dialog className="max-w-md" aria-labelledby={titleId}>
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading id={titleId}>{dialogTitle}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="flex flex-col gap-3">
                <TextInput
                  aria-label={`Search ${label}`}
                  placeholder="Search…"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  autoFocus
                />
                <div ref={listRef} className="h-72 overflow-y-auto rounded-md border border-border">
                  {options.map((option) => {
                    const isSelected = selected.has(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-surface-secondary ${
                          isSelected ? 'bg-surface-secondary' : ''
                        }`}
                        onClick={() => toggle(option.value)}
                      >
                        <EntityThumb
                          {...(option.imageUrl ? { imageUrl: option.imageUrl } : {})}
                          title={option.title}
                        />
                        <span className="min-w-0 flex-1 truncate">{option.title}</span>
                        <span className="text-xs text-muted">{isSelected ? '✓' : ''}</span>
                      </button>
                    );
                  })}
                  {!isLoading && options.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-muted">{emptyMessage}</p>
                  ) : null}
                  {isLoading || isFetchingNextPage ? (
                    <p className="px-3 py-2 text-center text-xs text-muted">Loading…</p>
                  ) : null}
                  <div ref={bottomRef} className="h-8" />
                </div>
                <div className="flex justify-end">
                  <Button variant="primary" onClick={() => setOpen(false)}>
                    Done
                  </Button>
                </div>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}

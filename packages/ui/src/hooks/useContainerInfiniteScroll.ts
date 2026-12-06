import { useEffect, useRef, type RefObject } from 'react';

export function useContainerInfiniteScroll({
  hasNextPage,
  isFetching,
  fetchNextPage,
  containerRef,
  rootMargin = '200px',
  threshold = 0,
}: {
  hasNextPage: boolean;
  isFetching: boolean;
  fetchNextPage: () => void;
  containerRef: RefObject<HTMLElement | null>;
  rootMargin?: string;
  threshold?: number;
}) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    const el = bottomRef.current;
    if (!root || !el || !hasNextPage || isFetching) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) fetchNextPage();
      },
      { root, rootMargin, threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetching, fetchNextPage, containerRef, rootMargin, threshold]);

  return bottomRef;
}

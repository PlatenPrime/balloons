export function EntityLabelCell({
  title,
  imageUrl,
  fallback,
}: {
  title?: string;
  imageUrl?: string;
  fallback: string;
}) {
  const label = title?.trim() || fallback;
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {imageUrl ? (
        <span className="bb-entity-thumb h-6 w-6">
          <img src={imageUrl} alt="" />
        </span>
      ) : (
        <span className="bb-entity-thumb h-6 w-6 text-[10px] font-medium text-muted" aria-hidden>
          {label.slice(0, 1).toUpperCase() || '?'}
        </span>
      )}
      <span className="truncate">{label}</span>
    </span>
  );
}

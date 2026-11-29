import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { JobStatusBadge } from '../components/JobStatusBadge.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { useSliceJobPoll } from '../hooks/useSliceJobPoll.js';
import { formatApiError } from '../lib/apiError.js';
import { filterInvalidDayPoints, isInvalidSlicePoint } from '../lib/invalidPoints.js';
import {
  buildCorrectionsHref,
  dateInputToWireDay,
  parseSlicesSearch,
  wireDayToDateInput,
  writeSlicesSearch,
} from '../lib/urlSearch.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  Field,
  TextInput,
  TableShell,
  Th,
  Td,
} from '@balloons/ui';

export function SlicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { konk, day } = parseSlicesSearch(searchParams);
  const queryClient = useQueryClient();

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [editProductId, setEditProductId] = useState('');
  const [editStock, setEditStock] = useState('0');
  const [editPrice, setEditPrice] = useState('0');
  const [actionError, setActionError] = useState<string | null>(null);
  const [onlyInvalid, setOnlyInvalid] = useState(true);

  const metaQuery = useQuery({
    queryKey: ['slices', konk, day, 'meta'],
    queryFn: () => api.getDayMeta(konk, day),
  });

  const pointsQuery = useQuery({
    queryKey: ['slices', konk, day, 'points'],
    queryFn: () => api.listDayPoints(konk, day),
  });

  const invalidateDay = () => {
    void queryClient.invalidateQueries({ queryKey: ['slices', konk, day] });
  };

  const jobPoll = useSliceJobPoll(activeJobId, {
    onTerminal: invalidateDay,
  });

  const createJob = useMutation({
    mutationFn: (kind: 'slice.run' | 'compensation.run') =>
      kind === 'slice.run'
        ? api.createSliceJob({ kind: 'slice.run', konk, day })
        : api.createSliceJob({ kind: 'compensation.run', konk, day }),
    onSuccess: (job) => {
      setActionError(null);
      setActiveJobId(job.id);
      void queryClient.invalidateQueries({ queryKey: ['slice-jobs'] });
    },
    onError: (err) => {
      setActionError(formatApiError(err, 'Job create failed'));
    },
  });

  const cancelJob = useMutation({
    mutationFn: (id: string) => api.cancelSliceJob(id),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['slice-jobs'] });
    },
    onError: (err) => {
      setActionError(formatApiError(err, 'Cancel failed'));
    },
  });

  const putPoint = useMutation({
    mutationFn: () =>
      api.putPoint(konk, editProductId, {
        date: day,
        point: { stock: Number(editStock), price: Number(editPrice) },
      }),
    onSuccess: () => {
      setActionError(null);
      invalidateDay();
    },
    onError: (err) => {
      setActionError(formatApiError(err, 'putPoint failed'));
    },
  });

  const points = useMemo(() => {
    const items = pointsQuery.data?.items ?? [];
    return onlyInvalid ? filterInvalidDayPoints(items) : items;
  }, [pointsQuery.data?.items, onlyInvalid]);

  const meta = metaQuery.data;
  const packFlipsHref = buildCorrectionsHref('/pack-flips', {
    konk,
    dateFrom: day,
    dateTo: day,
    productIds: editProductId,
  });
  const bandSpikeHref = buildCorrectionsHref('/band-spike', {
    konk,
    dateFrom: day,
    dateTo: day,
    productIds: editProductId,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Day slices"
        description="Day monitor — run, invalid points, compensation, post-corrections"
        actions={
          <div className="flex flex-wrap gap-3">
            <Link className="text-sm text-accent underline" to={packFlipsHref}>
              Pack-flips
            </Link>
            <Link className="text-sm text-accent underline" to={bandSpikeHref}>
              Band-spike
            </Link>
            <Link className="text-sm text-accent underline" to="/stock-bands">
              Stock-bands
            </Link>
            <Link
              className="text-sm text-accent underline"
              to={`/jobs?konk=${encodeURIComponent(konk)}`}
            >
              Jobs →
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-end gap-3 bb-glass rounded-xl p-3">
        <Field label="Konk">
          <KonkNameSelect
            value={konk}
            onChange={(e) =>
              setSearchParams(writeSlicesSearch({ konk: e.target.value || konk, day }))
            }
          />
        </Field>
        <Field label="Day">
          <TextInput
            type="date"
            value={wireDayToDateInput(day)}
            onChange={(e) =>
              setSearchParams(
                writeSlicesSearch({
                  konk,
                  day: dateInputToWireDay(e.target.value || wireDayToDateInput(day)),
                }),
              )
            }
          />
        </Field>
        <Button
          variant="primary"
          disabled={createJob.isPending}
          onClick={() => createJob.mutate('slice.run')}
        >
          Run slice
        </Button>
        <Button disabled={createJob.isPending} onClick={() => createJob.mutate('compensation.run')}>
          Compensation
        </Button>
        {activeJobId ? (
          <Button
            variant="danger"
            disabled={cancelJob.isPending}
            onClick={() => cancelJob.mutate(activeJobId)}
          >
            Cancel job
          </Button>
        ) : null}
      </div>

      {actionError ? <Banner tone="error">{actionError}</Banner> : null}

      {activeJobId ? (
        <Banner tone={jobPoll.data?.status === 'failed' ? 'error' : 'info'}>
          Active job <span className="font-mono">{activeJobId}</span>{' '}
          {jobPoll.data ? <JobStatusBadge status={jobPoll.data.status} /> : '…'}
          {jobPoll.data?.error ? ` — ${jobPoll.data.error}` : ''}
        </Banner>
      ) : null}

      <section className="space-y-2 bb-glass rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground">Day meta</h2>
        <QueryState
          isLoading={metaQuery.isLoading}
          error={metaQuery.error}
          onRetry={() => void metaQuery.refetch()}
        >
          {meta === null ? (
            <p className="text-sm text-muted">No meta for this day yet</p>
          ) : meta ? (
            <dl className="grid gap-2 text-sm md:grid-cols-3">
              <div>
                <dt className="text-muted">Konk</dt>
                <dd className="font-mono">{meta.konkName}</dd>
              </div>
              <div>
                <dt className="text-muted">Date</dt>
                <dd className="font-mono text-xs">{meta.date}</dd>
              </div>
              <div>
                <dt className="text-muted">Stats</dt>
                <dd className="font-mono text-xs">
                  {meta.stats
                    ? `filled=${meta.stats.filled} invalid=${meta.stats.invalid} errors=${meta.stats.errorCount}`
                    : '—'}
                </dd>
              </div>
            </dl>
          ) : null}
        </QueryState>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Points</h2>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={onlyInvalid}
              onChange={(e) => setOnlyInvalid(e.target.checked)}
            />
            Only invalid
          </label>
        </div>

        <QueryState
          isLoading={pointsQuery.isLoading}
          error={pointsQuery.error}
          isEmpty={points.length === 0}
          emptyMessage={onlyInvalid ? 'No invalid points' : 'No points'}
          variant="table"
          onRetry={() => void pointsQuery.refetch()}
        >
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Product</Th>
                <Th>Stock</Th>
                <Th>Price</Th>
                <Th>Invalid</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {points.map((row) => {
                const invalid = isInvalidSlicePoint(row.point);
                return (
                  <tr
                    key={row.productId}
                    className={`border-t border-surface-border/60 ${invalid ? 'bg-red-50/40' : ''}`}
                  >
                    <Td className="font-mono text-xs">{row.productId}</Td>
                    <Td className="font-mono">{row.point.stock}</Td>
                    <Td className="font-mono">{row.point.price}</Td>
                    <Td>{String(invalid)}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={() => {
                            setEditProductId(row.productId);
                            setEditStock(String(row.point.stock));
                            setEditPrice(String(row.point.price));
                          }}
                        >
                          Edit
                        </Button>
                        <Link
                          className="text-xs text-accent underline"
                          to={buildCorrectionsHref('/pack-flips', {
                            konk,
                            productIds: row.productId,
                            dateFrom: day,
                            dateTo: day,
                          })}
                        >
                          Pack-flip
                        </Link>
                        <Link
                          className="text-xs text-accent underline"
                          to={buildCorrectionsHref('/band-spike', {
                            konk,
                            productIds: row.productId,
                            dateFrom: day,
                            dateTo: day,
                          })}
                        >
                          Band-spike
                        </Link>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>
        </QueryState>
      </section>

      <section className="space-y-3 bb-glass rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground">Post-correction (putPoint)</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="productId">
            <TextInput value={editProductId} onChange={(e) => setEditProductId(e.target.value)} />
          </Field>
          <Field label="stock">
            <TextInput value={editStock} onChange={(e) => setEditStock(e.target.value)} />
          </Field>
          <Field label="price">
            <TextInput value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
          </Field>
        </div>
        <Button
          variant="primary"
          disabled={!editProductId || putPoint.isPending}
          onClick={() => putPoint.mutate()}
        >
          Save point
        </Button>
      </section>
    </div>
  );
}

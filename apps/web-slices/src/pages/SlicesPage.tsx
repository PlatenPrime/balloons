import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { JobStatusBadge } from '../components/JobStatusBadge.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { useSliceJobPoll } from '../hooks/useSliceJobPoll.js';
import { formatApiError } from '../lib/apiError.js';
import { filterInvalidDayPoints, isInvalidSlicePoint } from '../lib/invalidPoints.js';
import { buildAnalyticsReportHref } from '../lib/siblingApp.js';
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
  ConfirmButton,
  Field,
  FormDrawer,
  Metric,
  MetricStrip,
  Tabs,
  TextInput,
  VirtualizedTable,
  toast,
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
  const [pointTab, setPointTab] = useState<'all' | 'invalid'>('invalid');
  const [isEditOpen, setEditOpen] = useState(false);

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
      toast('Slice job started', { description: job.id });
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
      toast('Slice job cancelled');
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
      setEditOpen(false);
      toast('Point saved');
      invalidateDay();
    },
    onError: (err) => {
      setActionError(formatApiError(err, 'putPoint failed'));
    },
  });

  const points = useMemo(() => {
    const items = pointsQuery.data?.items ?? [];
    return pointTab === 'invalid' ? filterInvalidDayPoints(items) : items;
  }, [pointsQuery.data?.items, pointTab]);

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
            <a
              className="text-sm text-accent underline"
              href={buildAnalyticsReportHref({ konk, day })}
              target="_blank"
              rel="noreferrer"
            >
              Analytics sales →
            </a>
            <a
              className="text-sm text-accent underline"
              href={buildAnalyticsReportHref({ konk, day, path: '/stock' })}
              target="_blank"
              rel="noreferrer"
            >
              Analytics stock →
            </a>
          </div>
        }
      />

      <div className="flex flex-wrap items-end gap-3 bb-panel rounded-xl p-3">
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
          <ConfirmButton
            label="Cancel job"
            title="Cancel this job?"
            description="The running slice job will stop. Points already written stay."
            confirmLabel="Cancel job"
            disabled={cancelJob.isPending}
            onConfirm={() => cancelJob.mutate(activeJobId)}
          />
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

      <QueryState
        isLoading={metaQuery.isLoading}
        error={metaQuery.error}
        onRetry={() => void metaQuery.refetch()}
      >
        {meta === null ? (
          <p className="text-sm text-muted">No meta for this day yet</p>
        ) : meta ? (
          <MetricStrip>
            <Metric label="Konk" value={meta.konkName} />
            <Metric label="Filled" value={meta.stats?.filled ?? '—'} />
            <Metric label="Invalid" value={meta.stats?.invalid ?? '—'} />
            <Metric label="Errors" value={meta.stats?.errorCount ?? '—'} />
          </MetricStrip>
        ) : null}
      </QueryState>

      <section className="space-y-3">
        <Tabs
          items={[
            { id: 'invalid', label: 'Invalid' },
            { id: 'all', label: 'All points' },
          ]}
          value={pointTab}
          onChange={(id) => setPointTab(id === 'all' ? 'all' : 'invalid')}
        />

        <QueryState
          isLoading={pointsQuery.isLoading}
          error={pointsQuery.error}
          isEmpty={points.length === 0}
          emptyMessage={pointTab === 'invalid' ? 'No invalid points' : 'No points'}
          variant="table"
          onRetry={() => void pointsQuery.refetch()}
        >
          <VirtualizedTable
            rows={points}
            getRowKey={(row) => row.productId}
            emptyMessage={pointTab === 'invalid' ? 'No invalid points' : 'No points'}
            rowClassName={(row) =>
              isInvalidSlicePoint(row.point) ? 'bg-red-50/40 dark:bg-red-950/30' : undefined
            }
            columns={[
              {
                id: 'productId',
                header: 'Product',
                width: '1.4fr',
                className: 'font-mono text-xs',
                cell: (row) => row.productId,
              },
              {
                id: 'stock',
                header: 'Stock',
                width: '0.7fr',
                numeric: true,
                cell: (row) => row.point.stock,
              },
              {
                id: 'price',
                header: 'Price',
                width: '0.7fr',
                numeric: true,
                cell: (row) => row.point.price,
              },
              {
                id: 'invalid',
                header: 'Invalid',
                width: '0.6fr',
                cell: (row) => String(isInvalidSlicePoint(row.point)),
              },
              {
                id: 'actions',
                header: '',
                width: '1.6fr',
                cell: (row) => (
                  <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button
                      onClick={() => {
                        setEditProductId(row.productId);
                        setEditStock(String(row.point.stock));
                        setEditPrice(String(row.point.price));
                        setEditOpen(true);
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
                ),
              },
            ]}
          />
        </QueryState>
      </section>

      <FormDrawer open={isEditOpen} onOpenChange={setEditOpen} title="Edit point">
        <div className="grid gap-3">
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
      </FormDrawer>
    </div>
  );
}

import { WebApiClientError, type excelJobSchema } from '@balloons/web-api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import {
  Banner,
  Button,
  Field,
  PageHeader,
  QueryState,
  TableShell,
  Td,
  TextSelect,
  Th,
} from '@balloons/ui';
import { api } from '../api/client.js';
import { ExcelKindForm } from '../components/ExcelKindForm.js';
import { JobStatusBadge } from '../components/JobStatusBadge.js';
import {
  EXCEL_KINDS,
  buildParamsForKind,
  defaultFormState,
  excelDownloadFilename,
  withDefaultSkuId,
  type ExcelFormState,
  type ExcelKind,
} from '../lib/excelParams.js';
import { excelJobPollIntervalMs, isTerminalExcelJobStatus } from '../lib/excelJobStatus.js';
import { catalogQueryOptions, excelListQueryOptions } from '../lib/queryDefaults.js';

type ExcelJob = z.infer<typeof excelJobSchema>;

async function downloadExcelFile(job: ExcelJob): Promise<void> {
  const res = await api.getExcelFile(job.id);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = excelDownloadFilename(job);
  a.click();
  URL.revokeObjectURL(url);
}

export function ExcelPage() {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<ExcelKind>('sku-one-sales');
  const [form, setForm] = useState<ExcelFormState>(() => defaultFormState());
  const [error, setError] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<string | null>(null);

  const skusQuery = useQuery({
    queryKey: ['catalog', 'skus'],
    queryFn: () => api.listSkus(),
    ...catalogQueryOptions,
  });

  const defaultSkuId = skusQuery.data?.items[0]?.id;

  useEffect(() => {
    if (!defaultSkuId) return;
    if (kind !== 'sku-one-sales' && kind !== 'sku-one-stock') return;
    setForm((prev) => (prev.skuId ? prev : { ...prev, skuId: defaultSkuId }));
  }, [defaultSkuId, kind]);

  const listQuery = useQuery({
    queryKey: ['excel-jobs'],
    queryFn: () => api.listExcelJobs(),
    refetchInterval: 2000,
    ...excelListQueryOptions,
  });

  const watchQuery = useQuery({
    queryKey: ['excel-jobs', watchId],
    queryFn: () => api.getExcelJob(watchId!),
    enabled: Boolean(watchId),
    refetchInterval: (q) => excelJobPollIntervalMs(q.state.data?.status),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const params = withDefaultSkuId(kind, buildParamsForKind(kind, form), defaultSkuId);
      return api.createExcelJob({ kind, params });
    },
    onSuccess: async (job) => {
      setError(null);
      setWatchId(job.id);
      await queryClient.invalidateQueries({ queryKey: ['excel-jobs'] });
    },
    onError: (err) => {
      setError(err instanceof WebApiClientError ? err.message : String(err));
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelExcelJob(id),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['excel-jobs'] });
    },
    onError: (err) => {
      setError(err instanceof WebApiClientError ? err.message : 'Cancel failed');
    },
  });

  const kinds = useMemo(() => EXCEL_KINDS, []);

  return (
    <div className="space-y-4">
      <PageHeader title="Excel jobs" description="CI kinds only · create, poll, download" />

      {error ? <Banner tone="error">{error}</Banner> : null}

      <div className="space-y-3 rounded-xl bb-glass p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
          <Field label="Kind">
            <TextSelect
              value={kind}
              onChange={(e) => {
                const next = e.target.value as ExcelKind;
                setKind(next);
                setForm(defaultFormState());
              }}
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </TextSelect>
          </Field>
          <div className="flex items-end">
            <Button
              variant="primary"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? 'Creating…' : 'Create job'}
            </Button>
          </div>
        </div>
        <ExcelKindForm kind={kind} value={form} onChange={setForm} />
      </div>

      {watchId && watchQuery.data ? (
        <Banner tone="info">
          Watching <span className="font-mono">{watchId}</span>{' '}
          <JobStatusBadge status={watchQuery.data.status} />
          {watchQuery.data.error ? ` — ${watchQuery.data.error}` : ''}
          {watchQuery.data.status === 'ready' ? (
            <>
              {' '}
              <Button
                onClick={() => {
                  void downloadExcelFile(watchQuery.data!).catch((err) => {
                    setError(err instanceof Error ? err.message : 'Download failed');
                  });
                }}
              >
                Download
              </Button>
            </>
          ) : null}
        </Banner>
      ) : null}

      <QueryState
        isLoading={listQuery.isLoading}
        error={listQuery.error}
        isEmpty={listQuery.data?.items.length === 0}
        emptyMessage="No excel jobs yet"
        variant="table"
        onRetry={() => void listQuery.refetch()}
      >
        {listQuery.data ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Id</Th>
                <Th>Kind</Th>
                <Th>Status</Th>
                <Th>Updated</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {listQuery.data.items.map((job) => (
                <tr key={job.id} className="border-t border-surface-border/60">
                  <Td className="font-mono text-xs">{job.id}</Td>
                  <Td className="font-mono text-xs">{job.kind}</Td>
                  <Td>
                    <JobStatusBadge status={job.status} />
                  </Td>
                  <Td className="font-mono text-xs">{job.updatedAt}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => setWatchId(job.id)}>Watch</Button>
                      {job.status === 'ready' ? (
                        <Button
                          onClick={() => {
                            void downloadExcelFile(job).catch((err) => {
                              setError(err instanceof Error ? err.message : 'Download failed');
                            });
                          }}
                        >
                          Download
                        </Button>
                      ) : null}
                      {!isTerminalExcelJobStatus(job.status) ? (
                        <Button
                          variant="danger"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(job.id)}
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : null}
      </QueryState>
    </div>
  );
}

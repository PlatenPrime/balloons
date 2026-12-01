import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { JobStatusBadge } from '../components/JobStatusBadge.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { useSliceJobPoll } from '../hooks/useSliceJobPoll.js';
import { formatApiError } from '../lib/apiError.js';
import { isTerminalSliceJobStatus } from '../lib/jobStatus.js';
import { parseJobsSearch, writeJobsSearch } from '../lib/urlSearch.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextSelect,
  TableShell,
  Th,
  Td,
  toast,
} from '@balloons/ui';

function jobPayload(job: { payload: unknown }): Record<string, unknown> | null {
  if (!job.payload || typeof job.payload !== 'object') return null;
  return job.payload as Record<string, unknown>;
}

function jobKonk(job: { payload: unknown }): string | undefined {
  const payload = jobPayload(job);
  const konk = payload?.konk;
  return typeof konk === 'string' ? konk : undefined;
}

function jobDay(job: { payload: unknown }): string | undefined {
  const payload = jobPayload(job);
  const day = payload?.day;
  return typeof day === 'string' ? day : undefined;
}

export function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseJobsSearch(searchParams);
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ['slice-jobs'],
    queryFn: () => api.listSliceJobs(),
    refetchInterval: 2000,
  });

  const selectedPoll = useSliceJobPoll(selectedId);

  const filtered = useMemo(() => {
    const items = listQuery.data?.items ?? [];
    return items.filter((job) => {
      if (filters.kind && job.kind !== filters.kind) return false;
      if (filters.konk) {
        const konk = jobKonk(job);
        if (konk !== filters.konk) return false;
      }
      return true;
    });
  }, [listQuery.data?.items, filters.kind, filters.konk]);

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.cancelSliceJob(id),
    onSuccess: async () => {
      setError(null);
      toast('Slice job cancelled');
      await queryClient.invalidateQueries({ queryKey: ['slice-jobs'] });
    },
    onError: (err) => {
      setError(formatApiError(err, 'Cancel failed'));
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Slice jobs"
        description="Poll & cancel slice / compensation / stock-band jobs"
        actions={
          <Link
            className="text-sm text-accent underline"
            to={filters.konk ? `/slices?konk=${encodeURIComponent(filters.konk)}` : '/slices'}
          >
            ← Day slices
          </Link>
        }
      />

      <div className="flex flex-wrap items-end gap-3 bb-panel rounded-xl p-3">
        <Field label="Kind">
          <TextSelect
            value={filters.kind ?? ''}
            onChange={(e) =>
              setSearchParams(
                writeJobsSearch({
                  ...(e.target.value ? { kind: e.target.value } : {}),
                  ...(filters.konk ? { konk: filters.konk } : {}),
                }),
              )
            }
          >
            <option value="">any</option>
            <option value="slice.run">slice.run</option>
            <option value="compensation.run">compensation.run</option>
            <option value="stock-band.batch-correct">stock-band.batch-correct</option>
          </TextSelect>
        </Field>
        <Field label="Konk">
          <KonkNameSelect
            allowEmpty
            value={filters.konk ?? ''}
            onChange={(e) =>
              setSearchParams(
                writeJobsSearch({
                  ...(filters.kind ? { kind: filters.kind } : {}),
                  ...(e.target.value ? { konk: e.target.value } : {}),
                }),
              )
            }
          />
        </Field>
      </div>

      {error ? <Banner tone="error">{error}</Banner> : null}

      {selectedId && selectedPoll.data ? (
        <Banner tone="info">
          Selected <span className="font-mono">{selectedId}</span>{' '}
          <JobStatusBadge status={selectedPoll.data.status} />
          {selectedPoll.data.error ? ` — ${selectedPoll.data.error}` : ''}
        </Banner>
      ) : null}

      <QueryState
        isLoading={listQuery.isLoading}
        error={listQuery.error}
        isEmpty={filtered.length === 0}
        emptyMessage="No slice jobs match filters"
        variant="table"
        onRetry={() => void listQuery.refetch()}
      >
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
            {filtered.map((job) => {
              const konk = jobKonk(job);
              const day = jobDay(job);
              return (
                <tr key={job.id} className="border-t border-surface-border/60">
                  <Td className="font-mono text-xs">{job.id}</Td>
                  <Td className="font-mono text-xs">{job.kind}</Td>
                  <Td>
                    <JobStatusBadge status={job.status} />
                  </Td>
                  <Td className="font-mono text-xs">{job.updatedAt}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => setSelectedId(job.id)}>Watch</Button>
                      {!isTerminalSliceJobStatus(job.status) ? (
                        <ConfirmButton
                          label="Cancel"
                          title="Cancel this job?"
                          description="The running job will stop. Work already written stays."
                          confirmLabel="Cancel job"
                          disabled={cancelMutation.isPending}
                          onConfirm={() => cancelMutation.mutate(job.id)}
                        />
                      ) : null}
                      {konk && day ? (
                        <Link
                          className="text-xs text-accent underline"
                          to={`/slices?konk=${encodeURIComponent(konk)}&day=${encodeURIComponent(day)}`}
                        >
                          Day
                        </Link>
                      ) : null}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      </QueryState>
    </div>
  );
}

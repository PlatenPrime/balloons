import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { formatApiError } from '../lib/apiError.js';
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

export function KonksPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const konksQuery = useQuery({
    queryKey: ['catalog', 'konks'],
    queryFn: () => api.listKonks(),
  });

  const createMutation = useMutation({
    mutationFn: () => api.seedKonk({ name, title, url }),
    onSuccess: async () => {
      setName('');
      setTitle('');
      setUrl('');
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'konks'] });
    },
    onError: (err) => {
      setError(formatApiError(err, 'Create failed'));
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Konks" description="Competitor catalog" />

      <QueryState
        isLoading={konksQuery.isLoading}
        error={konksQuery.error}
        isEmpty={konksQuery.data?.items.length === 0}
        emptyMessage="No konks yet — create one below"
        variant="table"
        onRetry={() => void konksQuery.refetch()}
      >
        {konksQuery.data ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Name</Th>
                <Th>Title</Th>
                <Th>URL</Th>
              </tr>
            </thead>
            <tbody>
              {konksQuery.data.items.map((konk) => (
                <tr key={konk.id} className="border-t border-surface-border/60">
                  <Td className="font-mono">
                    <Link className="text-foreground underline" to={`/konks/${konk.name}`}>
                      {konk.name}
                    </Link>
                  </Td>
                  <Td>{konk.title}</Td>
                  <Td className="font-mono text-xs">{konk.url || '—'}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : null}
      </QueryState>

      <section className="space-y-3 bb-glass rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground">Create konk</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Title">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="URL">
            <TextInput value={url} onChange={(e) => setUrl(e.target.value)} />
          </Field>
        </div>
        <Button
          variant="primary"
          disabled={!name || !title || createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Create
        </Button>
        {error ? <Banner tone="error">{error}</Banner> : null}
      </section>
    </div>
  );
}

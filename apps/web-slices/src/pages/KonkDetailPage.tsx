import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { ClientIngestPanel } from '../features/ingest/ClientIngestPanel.js';
import { formatApiError } from '../lib/apiError.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextInput,
  TextTextarea,
} from '@balloons/ui';

export function KonkDetailPage() {
  const { name = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [recountDays, setRecountDays] = useState('');
  const [error, setError] = useState<string | null>(null);

  const konkQuery = useQuery({
    queryKey: ['catalog', 'konks', name],
    queryFn: () => api.getKonk(name),
    enabled: Boolean(name),
  });

  useEffect(() => {
    if (!konkQuery.data) return;
    setTitle(konkQuery.data.title);
    setUrl(konkQuery.data.url);
    setImageUrl(konkQuery.data.imageUrl);
    setRecountDays(konkQuery.data.recountDays.join(', '));
  }, [konkQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const item = konkQuery.data!;
      return api.updateKonk(name, {
        id: item.id,
        name: item.name,
        title,
        url,
        imageUrl,
        recountDays: recountDays
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
      });
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'konks'] });
    },
    onError: (err) => setError(formatApiError(err, 'Save failed')),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteKonk(name),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'konks'] });
      void navigate('/konks');
    },
    onError: (err) => setError(formatApiError(err, 'Delete failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={konkQuery.data?.title ?? name}
        description={`Konk · ${name}`}
        actions={
          <div className="flex flex-wrap gap-3">
            <Link
              className="text-sm text-accent underline"
              to={`/slices?konk=${encodeURIComponent(name)}`}
            >
              Day slices
            </Link>
            <Link className="text-sm text-accent underline" to="/konks">
              ← Konks
            </Link>
          </div>
        }
      />

      <QueryState
        isLoading={konkQuery.isLoading}
        error={konkQuery.error}
        onRetry={() => void konkQuery.refetch()}
      >
        {konkQuery.data ? (
          <section className="space-y-3 bb-panel rounded-xl p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Name (immutable)">
                <TextInput value={konkQuery.data.name} disabled />
              </Field>
              <Field label="Title">
                <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="URL">
                <TextInput value={url} onChange={(e) => setUrl(e.target.value)} />
              </Field>
              <Field label="Image URL">
                <TextInput value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
              </Field>
              <div className="md:col-span-2">
                <Field label="Recount days (comma-separated)">
                  <TextTextarea
                    value={recountDays}
                    onChange={(e) => setRecountDays(e.target.value)}
                    rows={2}
                  />
                </Field>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                disabled={!title || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                Save
              </Button>
            </div>
            <section className="space-y-2 rounded-xl border border-danger/40 p-4">
              <h2 className="text-sm font-semibold text-danger">Danger zone</h2>
              <p className="text-sm text-muted">
                Deleting removes this konk from the local catalog.
              </p>
              <ConfirmButton
                label="Delete"
                title="Delete this konk?"
                description="This removes the konk from the local catalog and cannot be undone."
                confirmLabel="Delete"
                disabled={deleteMutation.isPending}
                onConfirm={() => deleteMutation.mutate()}
              />
            </section>
            {error ? <Banner tone="error">{error}</Banner> : null}
          </section>
        ) : null}
      </QueryState>

      {name ? <ClientIngestPanel konkName={name} /> : null}
    </div>
  );
}

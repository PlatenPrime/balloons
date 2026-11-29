import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { formatApiError } from '../lib/apiError.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextInput,
} from '@balloons/ui';

export function ProdDetailPage() {
  const { name = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['catalog', 'prods', name],
    queryFn: () => api.getProd(name),
    enabled: Boolean(name),
  });

  useEffect(() => {
    if (!query.data) return;
    setTitle(query.data.title);
    setImageUrl(query.data.imageUrl);
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const item = query.data!;
      return api.updateProd(name, {
        id: item.id,
        name: item.name,
        title,
        imageUrl,
      });
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'prods'] });
    },
    onError: (err) => setError(formatApiError(err, 'Save failed')),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteProd(name),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'prods'] });
      void navigate('/prods');
    },
    onError: (err) => setError(formatApiError(err, 'Delete failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={query.data?.title ?? name}
        description={`Prod · ${name}`}
        actions={
          <Link className="text-sm text-accent underline" to="/prods">
            ← Prods
          </Link>
        }
      />

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        {query.data ? (
          <section className="space-y-3 bb-panel rounded-xl p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Name (immutable)">
                <TextInput value={query.data.name} disabled />
              </Field>
              <Field label="Title">
                <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="Image URL">
                <TextInput value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
              </Field>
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
                Deleting removes this record from the local catalog.
              </p>
              <ConfirmButton
                label="Delete"
                title="Delete this record?"
                description="This removes it from the local catalog and cannot be undone."
                confirmLabel="Delete"
                disabled={deleteMutation.isPending}
                onConfirm={() => deleteMutation.mutate()}
              />
            </section>
            {error ? <Banner tone="error">{error}</Banner> : null}
          </section>
        ) : null}
      </QueryState>
    </div>
  );
}

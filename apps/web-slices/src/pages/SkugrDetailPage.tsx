import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { ProdNameSelect } from '../components/ProdNameSelect.js';
import { SkugrFillPanel } from '../features/skugr-fill/SkugrFillPanel.js';
import { formatApiError } from '../lib/apiError.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextInput,
  TextSelect,
  TextTextarea,
} from '@balloons/ui';

export function SkugrDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [konkName, setKonkName] = useState('');
  const [prodName, setProdName] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [isSliced, setIsSliced] = useState(true);
  const [skuIdsText, setSkuIdsText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['catalog', 'skugrs', id],
    queryFn: () => api.getSkugr(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!query.data) return;
    setKonkName(query.data.konkName);
    setProdName(query.data.prodName);
    setTitle(query.data.title);
    setUrl(query.data.url);
    setIsSliced(query.data.isSliced);
    setSkuIdsText(query.data.skuIds.join(', '));
  }, [query.data]);

  const skuIds = skuIdsText
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const saveMutation = useMutation({
    mutationFn: () =>
      api.updateSkugr(id, {
        id,
        konkName,
        prodName,
        title,
        url,
        isSliced,
        skuIds,
      }),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'skugrs'] });
    },
    onError: (err) => setError(formatApiError(err, 'Save failed')),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteSkugr(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'skugrs'] });
      void navigate('/skugrs');
    },
    onError: (err) => setError(formatApiError(err, 'Delete failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={query.data?.title ?? id}
        description="Skugr detail"
        actions={
          <Link className="text-sm text-accent underline" to="/skugrs">
            ← Skugrs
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
              <Field label="Id">
                <TextInput value={query.data.id} disabled />
              </Field>
              <Field label="isSliced">
                <TextSelect
                  value={isSliced ? 'true' : 'false'}
                  onChange={(e) => setIsSliced(e.target.value === 'true')}
                >
                  <option value="true">true</option>
                  <option value="false">false</option>
                </TextSelect>
              </Field>
              <Field label="Konk">
                <KonkNameSelect value={konkName} onChange={(e) => setKonkName(e.target.value)} />
              </Field>
              <Field label="Prod">
                <ProdNameSelect value={prodName} onChange={(e) => setProdName(e.target.value)} />
              </Field>
              <Field label="Title">
                <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="URL">
                <TextInput value={url} onChange={(e) => setUrl(e.target.value)} />
              </Field>
              <div className="md:col-span-2">
                <Field label="SKU ids (comma-separated)">
                  <TextTextarea
                    value={skuIdsText}
                    onChange={(e) => setSkuIdsText(e.target.value)}
                    rows={2}
                  />
                </Field>
              </div>
              {skuIds.length > 0 ? (
                <div className="md:col-span-2 flex flex-wrap gap-2 text-sm">
                  {skuIds.map((skuId) => (
                    <Link
                      key={skuId}
                      className="font-mono text-accent underline"
                      to={`/skus/${skuId}`}
                    >
                      {skuId}
                    </Link>
                  ))}
                </div>
              ) : null}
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
      {query.data ? (
        <SkugrFillPanel skugrId={query.data.id} konkName={konkName} sourceUrl={url} />
      ) : null}
    </div>
  );
}

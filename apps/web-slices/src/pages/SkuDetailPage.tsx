import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { KonkNameSelect } from '../components/KonkNameSelect.js';
import { ProdNameSelect } from '../components/ProdNameSelect.js';
import { formatApiError } from '../lib/apiError.js';
import {
  PageHeader,
  QueryState,
  Badge,
  Banner,
  Button,
  ConfirmButton,
  Field,
  TextInput,
  TextSelect,
} from '@balloons/ui';

export function SkuDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [konkName, setKonkName] = useState('');
  const [prodName, setProdName] = useState('');
  const [productId, setProductId] = useState('');
  const [artikul, setArtikul] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isInvalid, setIsInvalid] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['catalog', 'skus', id],
    queryFn: () => api.getSku(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!query.data) return;
    setKonkName(query.data.konkName);
    setProdName(query.data.prodName);
    setProductId(query.data.productId);
    setArtikul(query.data.artikul);
    setTitle(query.data.title);
    setUrl(query.data.url);
    setImageUrl(query.data.imageUrl);
    setIsInvalid(query.data.isInvalid);
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      api.updateSku(id, {
        id,
        konkName,
        prodName,
        productId,
        artikul,
        title,
        url,
        imageUrl,
        isInvalid,
      }),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'skus'] });
    },
    onError: (err) => setError(formatApiError(err, 'Save failed')),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteSku(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'skus'] });
      void navigate('/skus');
    },
    onError: (err) => setError(formatApiError(err, 'Delete failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title={query.data?.title ?? id}
        description="SKU detail"
        actions={
          <div className="flex flex-wrap gap-3">
            {query.data ? (
              <>
                <Link
                  className="text-sm text-accent underline"
                  to={`/slices?konk=${encodeURIComponent(query.data.konkName)}`}
                >
                  Day slices
                </Link>
                <Link
                  className="text-sm text-accent underline"
                  to={`/konks/${encodeURIComponent(query.data.konkName)}`}
                >
                  Ingest
                </Link>
              </>
            ) : null}
            <Link className="text-sm text-accent underline" to="/skus">
              ← Skus
            </Link>
          </div>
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
              <Field label="Invalid">
                <div className="flex items-center gap-2">
                  <TextSelect
                    value={isInvalid ? 'true' : 'false'}
                    onChange={(e) => setIsInvalid(e.target.value === 'true')}
                  >
                    <option value="false">false</option>
                    <option value="true">true</option>
                  </TextSelect>
                  <Badge tone={isInvalid ? 'red' : 'green'}>{String(isInvalid)}</Badge>
                </div>
              </Field>
              <Field label="Konk">
                <KonkNameSelect value={konkName} onChange={(e) => setKonkName(e.target.value)} />
              </Field>
              <Field label="Prod">
                <ProdNameSelect value={prodName} onChange={(e) => setProdName(e.target.value)} />
              </Field>
              <Field label="productId">
                <TextInput value={productId} onChange={(e) => setProductId(e.target.value)} />
              </Field>
              <Field label="Artikul">
                <TextInput value={artikul} onChange={(e) => setArtikul(e.target.value)} />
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
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                disabled={!title || !productId || saveMutation.isPending}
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

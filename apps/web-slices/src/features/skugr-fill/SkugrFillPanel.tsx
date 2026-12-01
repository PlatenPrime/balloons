import { WebApiClientError } from '@balloons/web-api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.js';
import { Banner, Button, Field, TextTextarea } from '@balloons/ui';
import { ExtensionBridgeError, requestExtensionFillCapture } from '../ingest/extensionBridge.js';

const apiBaseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export function SkugrFillPanel({
  skugrId,
  konkName,
  sourceUrl,
}: {
  skugrId: string;
  konkName: string;
  sourceUrl: string;
}) {
  const { canWrite } = useAuth();
  const queryClient = useQueryClient();
  const [html, setHtml] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const ingestMutation = useMutation({
    mutationFn: () =>
      api.ingestSkugrFill(konkName, {
        skugrId,
        html,
        sourceUrl,
      }),
    onSuccess: (result) => {
      if (result.ok) {
        setMessage(`Filled ${result.productCount} SKUs (${result.createdSkuIds.length} created)`);
        setHtml('');
        void queryClient.invalidateQueries({ queryKey: ['catalog', 'skugrs', skugrId] });
        void queryClient.invalidateQueries({ queryKey: ['catalog', 'skus'] });
      } else {
        setMessage(`${result.code}: ${result.message}`);
      }
    },
    onError: (err) => {
      setMessage(err instanceof WebApiClientError ? err.message : String(err));
    },
  });

  const captureMutation = useMutation({
    mutationFn: () =>
      requestExtensionFillCapture({
        konk: konkName,
        skugrId,
        sourceUrl,
        apiBaseUrl,
      }),
    onSuccess: (result) => {
      if (result.ok) {
        setMessage(`Captured fill: ${result.productCount} SKUs`);
        void queryClient.invalidateQueries({ queryKey: ['catalog', 'skugrs', skugrId] });
        void queryClient.invalidateQueries({ queryKey: ['catalog', 'skus'] });
      } else {
        setMessage(`${result.code}: ${result.message}`);
      }
    },
    onError: (err) => {
      if (err instanceof ExtensionBridgeError) {
        setMessage(`${err.code}: ${err.message}`);
        return;
      }
      setMessage(err instanceof Error ? err.message : String(err));
    },
  });

  if (!canWrite) return null;
  if (!sourceUrl.trim()) {
    return (
      <section className="bb-panel space-y-2 rounded-xl p-4">
        <h2 className="text-sm font-semibold">Skugr fill</h2>
        <p className="text-sm text-foreground/70">Set a listing URL to enable client fill.</p>
      </section>
    );
  }

  const busy = ingestMutation.isPending || captureMutation.isPending;
  const tone =
    message &&
    (message.includes('TIMEOUT') ||
      message.includes('EXTENSION') ||
      message.includes('NO_TOKEN') ||
      message.includes('MISMATCH') ||
      message.includes('FAILED') ||
      message.includes('PARSE'))
      ? 'error'
      : 'info';

  return (
    <section className="bb-panel space-y-3 rounded-xl p-4">
      <h2 className="text-sm font-semibold">Skugr fill (client)</h2>
      <p className="text-sm text-foreground/70">
        Capture or paste the competitor group page to populate{' '}
        <span className="font-mono">skuIds</span>.
      </p>
      {message ? <Banner tone={tone}>{message}</Banner> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={busy || !sourceUrl}
          onClick={() => captureMutation.mutate()}
        >
          {captureMutation.isPending ? 'Capturing…' : 'Capture via extension'}
        </Button>
      </div>
      <Field label="Paste HTML">
        <TextTextarea value={html} onChange={(e) => setHtml(e.target.value)} rows={6} />
      </Field>
      <Button disabled={busy || html.trim().length === 0} onClick={() => ingestMutation.mutate()}>
        {ingestMutation.isPending ? 'Ingesting…' : 'Ingest HTML'}
      </Button>
    </section>
  );
}

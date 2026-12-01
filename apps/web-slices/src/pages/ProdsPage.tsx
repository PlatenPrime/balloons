import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.js';
import { formatApiError } from '../lib/apiError.js';
import {
  PageHeader,
  QueryState,
  Banner,
  Button,
  Field,
  FormDrawer,
  TextInput,
  TableShell,
  Th,
  Td,
} from '@balloons/ui';

export function ProdsPage() {
  const { canWrite } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);

  const listQuery = useQuery({
    queryKey: ['catalog', 'prods'],
    queryFn: () => api.listProds(),
  });

  const createMutation = useMutation({
    mutationFn: () => api.seedProd({ name, title, imageUrl }),
    onSuccess: async () => {
      setName('');
      setTitle('');
      setImageUrl('');
      setError(null);
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['catalog', 'prods'] });
    },
    onError: (err) => setError(formatApiError(err, 'Create failed')),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Prods"
        description="Manufacturers and brands"
        actions={
          canWrite ? (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Create
            </Button>
          ) : undefined
        }
      />

      <QueryState
        isLoading={listQuery.isLoading}
        error={listQuery.error}
        isEmpty={listQuery.data?.items.length === 0}
        emptyMessage="No prods yet. Create the first manufacturer."
        variant="table"
        onRetry={() => void listQuery.refetch()}
      >
        {listQuery.data ? (
          <TableShell>
            <thead className="border-b border-surface-border bg-foreground/5">
              <tr>
                <Th>Name</Th>
                <Th>Title</Th>
              </tr>
            </thead>
            <tbody>
              {listQuery.data.items.map((prod) => (
                <tr key={prod.id} className="border-t border-surface-border/60">
                  <Td className="font-mono">
                    <Link className="underline" to={`/prods/${prod.name}`}>
                      {prod.name}
                    </Link>
                  </Td>
                  <Td>{prod.title}</Td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        ) : null}
      </QueryState>

      <FormDrawer open={isCreateOpen} onOpenChange={setCreateOpen} title="Create prod">
        <div className="grid gap-3">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Title">
            <TextInput value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Image URL">
            <TextInput value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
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
      </FormDrawer>
    </div>
  );
}

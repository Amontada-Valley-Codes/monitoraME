'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Archive, Pencil, Plus, RefreshCw, Repeat, ShieldAlert, Trash2, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/shared/components/states';
import { cn } from '@/lib/utils';
import { useAdminSession } from '../admin-session';
import { AdminPageHeader, AdminPageSkeleton } from '../components/admin-states';
import { canManageCompanies } from '../rules';
import { ArchiveProductDialog, PermanentlyDeleteProductDialog, ReplacePriceDialog, UnarchiveProductDialog } from './components/billing-confirmations';
import { AddPriceDialog, CreateProductDialog, EditProductDialog } from './components/billing-forms';
import { formatCents, intervalLabel } from './schemas';
import type { BillingPrice, BillingProduct } from './types';
import { useBilling } from './use-billing';

function Restricted({ message }: { message: string }) {
  return (
    <section role="alert" className="mx-auto mt-10 flex max-w-lg flex-col items-center gap-3 rounded-xl border bg-card p-10 text-center">
      <ShieldAlert className="size-8 text-destructive" aria-hidden />
      <h1 className="text-lg font-semibold">Acesso restrito a administradores</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button asChild variant="outline"><Link href="/admin">Voltar ao painel</Link></Button>
    </section>
  );
}

export default function BillingPage() {
  const { role, demo } = useAdminSession();
  if (!canManageCompanies(role)) return <Restricted message="A gestão de produtos e preços de billing é exclusiva do perfil Administrador." />;
  return <BillingCatalog demoSession={demo} />;
}

function BillingCatalog({ demoSession }: { demoSession: boolean }) {
  const billing = useBilling(demoSession);
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<BillingProduct | null>(null);
  const [addingPrice, setAddingPrice] = useState<BillingProduct | null>(null);
  const [archiving, setArchiving] = useState<BillingProduct | null>(null);
  const [unarchiving, setUnarchiving] = useState<BillingProduct | null>(null);
  const [deleting, setDeleting] = useState<BillingProduct | null>(null);
  const [replacing, setReplacing] = useState<{ product: BillingProduct; price: BillingPrice } | null>(null);

  const { state } = billing;
  if (state.status === 'error') return <Restricted message={state.message} />;

  const products = state.status === 'ready' ? state.products : [];
  const active = products.filter((product) => product.active);
  const archived = products.filter((product) => !product.active);
  const visible = tab === 'active' ? active : archived;

  return (
    <div className="mx-auto max-w-370">
      <AdminPageHeader title="Produtos e preços" description="Catálogo de billing usado na contratação dos planos.">
        <div className="flex flex-wrap items-center gap-2">
          {state.status === 'ready' && state.source === 'demo' && <Badge variant="secondary">Dados demonstrativos</Badge>}
          <Button variant="outline" className="h-9 min-h-9!" disabled={state.status === 'loading'} onClick={billing.reload}>
            <RefreshCw className={cn(state.status === 'loading' && 'animate-spin')} />
            Sincronizar
          </Button>
          <Button className="h-9 min-h-9!" disabled={state.status !== 'ready'} onClick={() => setCreating(true)}>
            <Plus />
            Novo produto
          </Button>
        </div>
      </AdminPageHeader>

      {state.status === 'loading' ? (
        <AdminPageSkeleton label="Carregando produtos de billing" />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar produtos">
            <Button variant={tab === 'active' ? 'default' : 'outline'} className="h-9 min-h-9!" aria-pressed={tab === 'active'} onClick={() => setTab('active')}>
              Ativos <span className="text-xs opacity-80">{active.length}</span>
            </Button>
            <Button variant={tab === 'archived' ? 'default' : 'outline'} className="h-9 min-h-9!" aria-pressed={tab === 'archived'} onClick={() => setTab('archived')}>
              Arquivados <span className="text-xs opacity-80">{archived.length}</span>
            </Button>
          </div>

          {visible.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {visible.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onEdit={() => setEditing(product)}
                  onAddPrice={() => setAddingPrice(product)}
                  onArchive={() => setArchiving(product)}
                  onUnarchive={() => setUnarchiving(product)}
                  onPermanentDelete={() => setDeleting(product)}
                  onReplace={(price) => setReplacing({ product, price })}
                />
              ))}
            </div>
          ) : (
            <Card className="p-6 shadow-none">
              <EmptyState
                title={tab === 'active' ? 'Nenhum produto ativo' : 'Nenhum produto arquivado'}
                description={tab === 'active' ? 'Crie um produto com o primeiro preço para oferecê-lo na contratação.' : 'Produtos arquivados são carregados pelo endpoint administrativo e podem ser restaurados ou removidos do cadastro local.'}
              />
            </Card>
          )}
        </div>
      )}

      <CreateProductDialog open={creating} onOpenChange={setCreating} onSubmit={billing.createProduct} />
      <EditProductDialog product={editing} onOpenChange={(open) => !open && setEditing(null)} onSubmit={(dto) => billing.updateProduct(editing!.id, dto)} />
      <AddPriceDialog key={addingPrice?.id ?? 'add-none'} product={addingPrice} onOpenChange={(open) => !open && setAddingPrice(null)} onSubmit={(dto) => billing.createPrice(addingPrice!.id, dto)} />
      <ReplacePriceDialog key={replacing?.price.id ?? 'replace-none'} target={replacing} onCancel={() => setReplacing(null)} onConfirm={(priceId, amountInCents) => billing.replacePrice(priceId, { amountInCents })} />
      <ArchiveProductDialog product={archiving} onCancel={() => setArchiving(null)} onConfirm={billing.archiveProduct} />
      <UnarchiveProductDialog product={unarchiving} onCancel={() => setUnarchiving(null)} onConfirm={billing.restoreProduct} />
      <PermanentlyDeleteProductDialog product={deleting} onCancel={() => setDeleting(null)} onConfirm={billing.permanentlyDeleteProduct} />
    </div>
  );
}

function ProductCard({ product, onEdit, onAddPrice, onArchive, onUnarchive, onPermanentDelete, onReplace }: {
  product: BillingProduct; onEdit: () => void; onAddPrice: () => void; onArchive: () => void; onUnarchive: () => void; onPermanentDelete: () => void; onReplace: (price: BillingPrice) => void;
}) {
  const prices = [...product.prices].sort((a, b) => Number(b.active) - Number(a.active));
  return (
    <Card className={cn('gap-0 overflow-hidden py-0 shadow-sm', !product.active && 'opacity-80')}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{product.name}</h2>
            <Badge variant="outline" className="font-mono">{product.code}</Badge>
            {product.active ? <Badge className="bg-success-soft text-success">Ativo</Badge> : <Badge variant="secondary">Arquivado</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{product.description}</p>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">{product.stripeProductId}</p>
        </div>
      </div>

      <ul className="divide-y" aria-label={`Preços de ${product.name}`}>
        {prices.map((price) => (
          <li key={price.id} className={cn('flex flex-wrap items-center gap-3 px-5 py-3 text-sm', !price.active && 'text-muted-foreground')}>
            <b className={cn('min-w-24 font-semibold tabular-nums', !price.active && 'font-normal line-through')}>{formatCents(price.amountInCents)}</b>
            <span>{intervalLabel[price.interval]} · {price.currency}</span>
            <Badge variant={price.active ? 'outline' : 'secondary'}>{price.active ? 'Ativo' : 'Inativo'}</Badge>
            {price.stripePriceId && <span className="ml-auto font-mono text-[11px]">{price.stripePriceId}</span>}
            {product.active && price.active && (
              <Button variant="ghost" size="sm" onClick={() => onReplace(price)}>
                <Repeat />
                Substituir valor
              </Button>
            )}
          </li>
        ))}
        {!prices.length && <li className="px-5 py-4 text-sm text-muted-foreground">Nenhum preço cadastrado.</li>}
      </ul>

      {product.active && (
        <div className="flex flex-wrap gap-2 border-t bg-muted/20 p-3">
          <Button variant="outline" className="h-9 min-h-9!" onClick={onAddPrice}><Plus />Adicionar preço</Button>
          <Button variant="outline" className="h-9 min-h-9!" onClick={onEdit}><Pencil />Editar</Button>
          <Button variant="ghost" className="ml-auto h-9 min-h-9! text-destructive hover:text-destructive" onClick={onArchive}><Archive />Arquivar</Button>
        </div>
      )}
      {!product.active && (
        <div className="flex flex-wrap gap-2 border-t bg-muted/20 p-3">
          <Button variant="outline" className="h-9 min-h-9!" onClick={onUnarchive}><Undo2 />Desarquivar</Button>
          <Button variant="ghost" className="ml-auto h-9 min-h-9! text-destructive hover:text-destructive" onClick={onPermanentDelete}><Trash2 />Excluir permanentemente</Button>
        </div>
      )}
    </Card>
  );
}

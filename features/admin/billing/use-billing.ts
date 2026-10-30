'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { apiBillingRepository, BillingApiError, type BillingRepository } from './billing-api';
import { createDemoBillingRepository } from './demo-billing';
import type { BillingPrice, BillingProduct, CreatePriceDto, CreateProductDto, ReplacePriceDto, UpdateProductDto } from './types';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; products: BillingProduct[]; source: 'api' | 'demo' };

export const upsertProduct = (products: BillingProduct[], product: BillingProduct) =>
  products.some((item) => item.id === product.id) ? products.map((item) => (item.id === product.id ? product : item)) : [...products, product];

const uniqueProducts = (products: BillingProduct[]) => [...new Map(products.map((product) => [product.id, product])).values()];

export const addPrice = (products: BillingProduct[], price: BillingPrice) =>
  products.map((item) => (item.id === price.productId ? { ...item, prices: [...item.prices.filter((entry) => entry.id !== price.id), price] } : item));

/** Aceita as duas respostas possíveis: o mesmo preço atualizado ou um novo preço que substitui o anterior. */
export const applyReplacedPrice = (products: BillingProduct[], previousId: string, price: BillingPrice) =>
  products.map((item) => {
    if (item.id !== price.productId) return item;
    if (price.id === previousId) return { ...item, prices: item.prices.map((entry) => (entry.id === price.id ? price : entry)) };
    return { ...item, prices: [...item.prices.map((entry) => (entry.id === previousId ? { ...entry, active: false } : entry)), price] };
  });

export const archiveLocally = (products: BillingProduct[], productId: string, returned: BillingProduct | null) =>
  products.map((item) => item.id !== productId ? item : {
    ...item,
    ...returned,
    active: false,
    prices: (returned?.prices.length ? returned.prices : item.prices).map((price) => ({ ...price, active: false })),
  });

const restoreLocally = (products: BillingProduct[], productId: string, returned: BillingProduct) =>
  products.map((item) => item.id !== productId ? item : {
    ...item,
    ...returned,
    active: true,
    prices: (returned.prices.length ? returned.prices : item.prices).map((price) => ({ ...price, active: true })),
  });

/**
 * Na sessão demonstrativa (desenvolvimento, sem login real) as rotas protegidas respondem 401:
 * nesse caso a tela usa o catálogo demonstrativo. Com sessão real, 401/403 bloqueiam a tela.
 */
export function useBilling(demoSession: boolean) {
  const demo = useMemo(() => createDemoBillingRepository(), []);
  const repository = useRef<BillingRepository>(apiBillingRepository);
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async (notify: boolean) => {
    setState({ status: 'loading' });
    try {
      const [active, archived] = await Promise.all([apiBillingRepository.listProducts(), apiBillingRepository.listArchivedProducts()]);
      repository.current = apiBillingRepository;
      setState({ status: 'ready', products: uniqueProducts([...active, ...archived]), source: 'api' });
      if (notify) toast.success('Catálogo sincronizado com a API.');
    } catch (error) {
      if (!demoSession) {
        setState({ status: 'error', message: error instanceof BillingApiError ? error.message : 'Não foi possível carregar os produtos e preços.' });
        return;
      }
      repository.current = demo;
      const [active, archived] = await Promise.all([demo.listProducts(), demo.listArchivedProducts()]);
      setState({ status: 'ready', products: uniqueProducts([...active, ...archived]), source: 'demo' });
      if (notify) toast.info('API de billing indisponível. Exibindo catálogo demonstrativo.');
    }
  }, [demo, demoSession]);

  useEffect(() => {
    // Sincronização inicial com a API externa.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(false);
  }, [load]);

  const update = (change: (products: BillingProduct[]) => BillingProduct[]) =>
    setState((current) => (current.status === 'ready' ? { ...current, products: change(current.products) } : current));

  /** Executa a operação e só altera a tela após a confirmação do servidor. Erros sobem para o formulário. */
  const run = async <T,>(action: () => Promise<T>, apply: (result: T) => void, success: string) => {
    const result = await action();
    apply(result);
    toast.success(success);
    return result;
  };

  return {
    state,
    reload: () => load(true),
    restoreProduct: (productId: string) => run(() => repository.current.restoreProduct(productId), (product) => update((list) => restoreLocally(list, productId, product)), 'Produto restaurado. Todos os preços associados foram reativados.'),
    permanentlyDeleteProduct: (productId: string) => run(() => repository.current.permanentlyDeleteProduct(productId), () => update((list) => list.filter((product) => product.id !== productId)), 'Produto removido do cadastro local.'),
    createProduct: (dto: CreateProductDto) => run(() => repository.current.createProduct(dto), (product) => update((list) => upsertProduct(list, product)), `Produto ${dto.name} criado com o primeiro preço.`),
    createPrice: (productId: string, dto: CreatePriceDto) => run(() => repository.current.createPrice(productId, dto), (price) => update((list) => addPrice(list, price)), 'Preço adicionado ao produto.'),
    updateProduct: (productId: string, dto: UpdateProductDto) => run(() => repository.current.updateProduct(productId, dto), (product) => update((list) => list.map((item) => (item.id === productId ? { ...item, ...product, prices: product.prices.length ? product.prices : item.prices } : item))), 'Produto atualizado.'),
    archiveProduct: (productId: string) => run(() => repository.current.archiveProduct(productId), (product) => update((list) => archiveLocally(list, productId, product)), 'Produto arquivado. Ele deixa de ser oferecido, mas o histórico é mantido.'),
    replacePrice: (priceId: string, dto: ReplacePriceDto) => run(() => repository.current.replacePrice(priceId, dto), (price) => update((list) => applyReplacedPrice(list, priceId, price)), 'Valor do preço substituído.'),
  };
}

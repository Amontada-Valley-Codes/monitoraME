import { BillingApiError, type BillingRepository } from './billing-api';
import type { BillingPrice, BillingProduct } from './types';

/** Catálogo demonstrativo, coerente com os planos exibidos no checkout. Não há integração real com o Stripe. */
const price = (id: string, productId: string, amountInCents: number, interval: BillingPrice['interval'] = 'month', active = true): BillingPrice => ({
  id, productId, stripePriceId: `price_demo_${id.slice(0, 8)}`, amountInCents, currency: 'BRL', interval, active,
});

export const billingDemoFixture: BillingProduct[] = [
  {
    id: '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e01', code: 'BASICO', stripeProductId: 'prod_demo_basico', name: 'Básico', active: true,
    description: 'Para quem está começando a transformar dados públicos em decisões.',
    prices: [price('7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f01', '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e01', 4900)],
  },
  {
    id: '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e02', code: 'PROFISSIONAL', stripeProductId: 'prod_demo_profissional', name: 'Profissional', active: true,
    description: 'Radar de oportunidades, carteira e alertas para a equipe comercial.',
    prices: [
      price('7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f02', '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e02', 12900, 'month', false),
      price('7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f03', '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e02', 9900),
      price('7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f04', '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e02', 99000, 'year'),
    ],
  },
  {
    id: '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e03', code: 'EMPRESARIAL', stripeProductId: 'prod_demo_empresarial', name: 'Empresarial', active: true,
    description: 'Governança e acompanhamento ampliado para estruturas maiores.',
    prices: [price('7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f05', '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e03', 19900)],
  },
  {
    id: '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e04', code: 'ANALYTICS', stripeProductId: 'prod_demo_analytics', name: 'Analytics', active: false,
    description: 'Acesso aos indicadores e análises do TCE-CE.',
    prices: [price('7a2d3b21-2c3d-4e4f-9a51-2b3c4d5e6f06', '6f1c2a10-1b2c-4d3e-8f40-1a2b3c4d5e04', 4990, 'month', false)],
  },
];

const uuid = () => crypto.randomUUID();

/** Simula as mesmas operações localmente. Substituir preço cria um novo e desativa o anterior. */
export function createDemoBillingRepository(latency = 300): BillingRepository {
  let products = JSON.parse(JSON.stringify(billingDemoFixture)) as BillingProduct[];
  const pause = () => new Promise((resolve) => setTimeout(resolve, latency));
  const find = (productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) throw new BillingApiError(404, 'Produto ou preço não encontrado. Atualize a lista.');
    return product;
  };
  const save = (product: BillingProduct) => {
    products = products.map((item) => (item.id === product.id ? product : item));
    return product;
  };

  return {
    async listProducts() { await pause(); return JSON.parse(JSON.stringify(products)); },
    async listArchivedProducts() { await pause(); return JSON.parse(JSON.stringify(products.filter((product) => !product.active))); },
    async createProduct(dto) {
      await pause();
      if (products.some((item) => item.code === dto.code)) throw new BillingApiError(409, 'Já existe um produto com este código.');
      const productId = uuid();
      const product: BillingProduct = { id: productId, code: dto.code, stripeProductId: `prod_demo_${productId.slice(0, 8)}`, name: dto.name, description: dto.description, active: true, prices: [price(uuid(), productId, dto.amountInCents)] };
      products = [...products, product];
      return product;
    },
    async createPrice(productId, dto) {
      await pause();
      const product = find(productId);
      const created = price(uuid(), productId, dto.amountInCents);
      save({ ...product, prices: [...product.prices, created] });
      return created;
    },
    async updateProduct(productId, dto) {
      await pause();
      return save({ ...find(productId), ...dto });
    },
    async archiveProduct(productId) {
      await pause();
      const product = find(productId);
      return save({ ...product, active: false, prices: product.prices.map((item) => ({ ...item, active: false })) });
    },
    async restoreProduct(productId) {
      await pause();
      const product = find(productId);
      return save({ ...product, active: true, prices: product.prices.map((item) => ({ ...item, active: true })) });
    },
    async permanentlyDeleteProduct(productId) {
      await pause();
      find(productId);
      products = products.filter((product) => product.id !== productId);
    },
    async replacePrice(priceId, dto) {
      await pause();
      const product = products.find((item) => item.prices.some((entry) => entry.id === priceId));
      const current = product?.prices.find((entry) => entry.id === priceId);
      if (!product || !current) throw new BillingApiError(404, 'Produto ou preço não encontrado. Atualize a lista.');
      const created = price(uuid(), product.id, dto.amountInCents, current.interval);
      save({ ...product, prices: [...product.prices.map((entry) => (entry.id === priceId ? { ...entry, active: false } : entry)), created] });
      return created;
    },
  };
}

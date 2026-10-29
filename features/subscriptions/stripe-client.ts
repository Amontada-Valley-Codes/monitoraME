import { loadStripe, type Stripe } from '@stripe/stripe-js';

export const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

let stripePromise: Promise<Stripe | null> | null = null;

/** Carrega o Stripe.js uma única vez e só quando a tela de pagamento é aberta. */
export const getStripe = () => (stripePromise ??= loadStripe(STRIPE_PUBLISHABLE_KEY));

/** Explicit build-time switch for the payment walkthrough. It never activates a subscription. */
export const PRESENTATION_PAYMENT_MODE = process.env.NEXT_PUBLIC_PRESENTATION_PAYMENT_MODE === 'true';

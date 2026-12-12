/** US standard shipping, shared by Checkout and single-veil projections. */
export const FREE_SHIPPING_CENTS = 7500;
export const STANDARD_SHIPPING_CENTS = 599;
export function deliveryCents(subtotal: number) {
  return subtotal >= FREE_SHIPPING_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
}

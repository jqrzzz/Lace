export function formatPrice(dollars: number): string {
  return `$${dollars.toFixed(2).replace(/\.00$/, "")}`;
}

export function cn(...classes: (string | false | undefined | null)[]): string {
  return classes.filter(Boolean).join(" ");
}

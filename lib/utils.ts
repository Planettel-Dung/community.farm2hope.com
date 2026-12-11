import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(
  price: string,
  currencyCode: string,
  minorUnit: number
): string | undefined {
  const amount = Number(price) / 10 ** minorUnit;

  if (!Number.isFinite(amount)) return undefined;

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(minorUnit)}`;
  }
}

export type Currency = 'INR' | 'USD';
export function minorUnits(value: string, currency: Currency): number | null;
export function displayMoney(amount: number, currency: Currency): string;

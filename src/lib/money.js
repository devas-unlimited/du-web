// Accept the original catalog's formatted prices and plain decimal admin input.
export function minorUnits(value, currency) {
  if (typeof value !== 'string' || !['INR', 'USD'].includes(currency)) return null;
  const text = value
    .trim()
    .replace(currency === 'INR' ? /^(₹|INR)\s*|\s*INR$/gi : /^(\$|USD)\s*|\s*USD$/gi, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.replace(/,/g, '').split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return amount >= 100 && amount <= 2147483647 ? amount : null;
}

export function displayMoney(amount, currency) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

export const displayLabel = '사용자 유지';
export function totalCents(lines) {
  let total = 0;
  for (const line of lines) {
    const quantity = line.quantity || 1;
    if (!Number.isSafeInteger(line.priceCents) || line.priceCents < 0 ||
        !Number.isSafeInteger(quantity) || quantity < 0) throw new Error('invalid line');
    total += line.priceCents * quantity;
    if (!Number.isSafeInteger(total)) throw new Error('overflow');
  }
  return total;
}

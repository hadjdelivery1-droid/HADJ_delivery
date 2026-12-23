export function cleanPhone(value: string): string {
  return value.replace(/[\s\-()]/g, '');
}

export function toE164(localPhone: string): string {
  const cleaned = cleanPhone(localPhone);
  if (cleaned.startsWith('+213')) return cleaned;
  if (cleaned.startsWith('213') && cleaned.length === 12) return `+${cleaned}`;
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `+213${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function toLocalPhone(e164Phone: string): string {
  const cleaned = cleanPhone(e164Phone);
  if (cleaned.startsWith('+213')) return `0${cleaned.slice(4)}`;
  if (cleaned.startsWith('213') && cleaned.length === 12) {
    return `0${cleaned.slice(3)}`;
  }
  return cleaned;
}

export function isValidLocalAlgerianPhone(phone: string): boolean {
  return /^(05|06|07)\d{8}$/.test(cleanPhone(phone));
}

export function isValidAlgerianPhone(phone: string): boolean {
  const cleaned = cleanPhone(phone);
  return (
    /^(05|06|07)\d{8}$/.test(cleaned) || /^\+213[567]\d{8}$/.test(cleaned)
  );
}

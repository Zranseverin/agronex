export function nationalPhone(value = '') {
  const text = String(value).trim();
  const digits = text.replace(/\D/g, '');
  if (digits.startsWith('00225')) return digits.slice(5);
  if (digits.startsWith('225') && (text.startsWith('+') || digits.length === 13)) return digits.slice(3);
  return digits;
}

export function internationalPhone(value) {
  const number = nationalPhone(value);
  return number ? `+225${number}` : '';
}

export const phoneOperators = {
  '07': { name: 'Orange CI', logo: '/operators/orange.svg' },
  '05': { name: 'MTN CI', logo: '/operators/mtn.svg' },
  '01': { name: 'Moov Africa CI', logo: '/operators/moov.jpg' },
};

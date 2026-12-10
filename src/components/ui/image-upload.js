export const imageTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon'];

export function validateImageUpload(value) {
  if (!(value instanceof File)) return true;
  if (!imageTypes.includes(value.type)) return 'Choisissez une image PNG, JPG, WebP, SVG ou ICO.';
  if (value.size > 2 * 1024 * 1024) return 'L’image ne doit pas dépasser 2 Mo.';
  return true;
}

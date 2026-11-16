const MAX_INITIALS = 2;

/** "Ricardo Ramírez" → "RR", "ana@mail.com" → "A". */
export function getInitials(name: string): string {
  const words = name.split('@')[0].trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, MAX_INITIALS)
    .map((word) => word[0].toUpperCase())
    .join('');
}

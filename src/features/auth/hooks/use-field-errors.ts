import { useState } from 'react';

/**
 * Decides when a field's validation error is shown: after the user leaves the field (blur) or
 * after the first submit attempt, so errors do not appear while the user is still typing.
 */
export function useFieldErrors<TField extends string>() {
  const [touched, setTouched] = useState<ReadonlySet<TField>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const touch = (field: TField) =>
    setTouched((current) => (current.has(field) ? current : new Set(current).add(field)));

  const visible = (field: TField, error: string | null): string | null =>
    submitted || touched.has(field) ? error : null;

  return { touch, visible, markSubmitted: () => setSubmitted(true) };
}

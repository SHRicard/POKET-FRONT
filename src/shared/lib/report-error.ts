/** Central place for errors that cannot be shown to the user (background work). */
export function reportError(scope: string, error: unknown): void {
  console.error(`[${scope}]`, error);
}

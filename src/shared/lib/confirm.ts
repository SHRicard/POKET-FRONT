/**
 * App dialogs (`confirm` / `notify`) as a tiny queue. The requests are rendered by `DialogHost`
 * (`shared/ui`), mounted once in the app providers, so every screen gets the same themed dialog
 * instead of the platform alert.
 */

export type DialogTone = 'default' | 'destructive' | 'info';

export interface DialogRequest {
  id: number;
  tone: DialogTone;
  title: string;
  message?: string;
  confirmLabel?: string;
  /** False for informational dialogs, which only have one button. */
  hasCancel: boolean;
  resolve: (accepted: boolean) => void;
}

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  destructive?: boolean;
}

type Listener = () => void;

let queue: readonly DialogRequest[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

function enqueue(request: Omit<DialogRequest, 'id'>) {
  queue = [...queue, { ...request, id: nextId++ }];
  emit();
}

/** Subscribe to queue changes (for `useSyncExternalStore`). */
export function subscribeDialogs(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Dialog currently on screen, or `null`. */
export function getCurrentDialog(): DialogRequest | null {
  return queue[0] ?? null;
}

/** Closes the current dialog with the user's answer and shows the next queued one. */
export function resolveDialog(id: number, accepted: boolean): void {
  const request = queue.find((item) => item.id === id);
  if (!request) return;
  queue = queue.filter((item) => item.id !== id);
  emit();
  request.resolve(accepted);
}

/** Asks the user to confirm an action. Resolves to `true` only when the action is accepted. */
export function confirm({ title, message, confirmLabel, destructive = false }: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    enqueue({
      tone: destructive ? 'destructive' : 'default',
      title,
      message,
      confirmLabel,
      hasCancel: true,
      resolve,
    });
  });
}

/** Informational dialog with a single button. */
export function notify(title: string, message?: string): void {
  enqueue({ tone: 'info', title, message, hasCancel: false, resolve: () => undefined });
}

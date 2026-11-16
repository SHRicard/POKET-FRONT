import { describe, expect, it } from '@jest/globals';

import { confirm, getCurrentDialog, notify, resolveDialog } from './confirm';

function current() {
  const dialog = getCurrentDialog();
  if (!dialog) throw new Error('expected a dialog on screen');
  return dialog;
}

describe('dialog queue', () => {
  it('resolves confirm with the answer and clears the dialog', async () => {
    const answer = confirm({ title: 'Delete?', destructive: true });
    const dialog = current();
    expect(dialog.tone).toBe('destructive');
    expect(dialog.hasCancel).toBe(true);

    resolveDialog(dialog.id, true);
    await expect(answer).resolves.toBe(true);
    expect(getCurrentDialog()).toBeNull();
  });

  it('treats cancel as false', async () => {
    const answer = confirm({ title: 'Sure?' });
    resolveDialog(current().id, false);
    await expect(answer).resolves.toBe(false);
  });

  it('shows queued dialogs one after the other', () => {
    notify('First');
    notify('Second', 'details');
    expect(current().title).toBe('First');
    expect(current().hasCancel).toBe(false);

    resolveDialog(current().id, true);
    expect(current().title).toBe('Second');
    resolveDialog(current().id, true);
    expect(getCurrentDialog()).toBeNull();
  });

  it('ignores unknown or already resolved ids', () => {
    notify('Only');
    const { id } = current();
    resolveDialog(id + 100, true);
    expect(current().id).toBe(id);
    resolveDialog(id, true);
    resolveDialog(id, true);
    expect(getCurrentDialog()).toBeNull();
  });
});

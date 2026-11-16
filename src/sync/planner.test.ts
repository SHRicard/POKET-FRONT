import { describe, expect, it } from '@jest/globals';

import type { DeviceFile } from '../devices/types';
import { detectAudioContainer, hasAudioHeader } from './audio-header';
import { mimeFromFileName, parseRecordedAt } from './filename';
import { InMemoryKeyValueStore, KeyValueSyncLedger, type SyncLedgerEntry } from './ledger';
import { planSync, selectFolders } from './planner';

const HARDWARE_ID = 'AA:BB';

const file = (folder: string, name: string, sizeBytes = 100): DeviceFile => ({ folder, name, sizeBytes });
const FILES = [
  file('2026-11-14', '20261114093000.mp3'),
  file('2026-11-14', '20261114151500.mp3'),
  file('2026-11-15', '20261115080501.mp3'),
  file('2026-11-15', '20261115174233.mp3'),
  file('2026-11-16', '20261116070000.mp3'),
];

const entry = (devicePath: string, state: SyncLedgerEntry['state']): SyncLedgerEntry => ({
  device_hardware_id: HARDWARE_ID,
  device_path: devicePath,
  size_bytes: 100,
  imported_at: '2026-11-16T00:00:00.000Z',
  recording_id: 'rec-1',
  state,
});

const names = (files: DeviceFile[]) => files.map((f) => f.name);

describe('planSync', () => {
  it('imports everything when nothing is known, newest first', () => {
    const plan = planSync({ files: FILES, ledgerEntries: [], localDevicePaths: [], remoteDevicePaths: [] });
    expect(names(plan.pending)).toEqual([
      '20261116070000.mp3',
      '20261115174233.mp3',
      '20261115080501.mp3',
      '20261114151500.mp3',
      '20261114093000.mp3',
    ]);
    expect(plan.skipped).toEqual([]);
  });

  it('filters each file through layers L0-L3', () => {
    const plan = planSync({
      files: FILES,
      ledgerEntries: [
        entry('2026-11-14/20261114093000.mp3', 'permanently_deleted'),
        entry('2026-11-14/20261114151500.mp3', 'imported'),
      ],
      localDevicePaths: ['2026-11-15/20261115080501.mp3'],
      remoteDevicePaths: ['2026-11-15/20261115174233.mp3'],
    });
    expect(names(plan.pending)).toEqual(['20261116070000.mp3']);
    expect(plan.skipped.map((skip) => [skip.file.name, skip.layer])).toEqual([
      ['20261114093000.mp3', 'L0_permanently_deleted'],
      ['20261114151500.mp3', 'L1_ledger'],
      ['20261115080501.mp3', 'L2_local'],
      ['20261115174233.mp3', 'L3_remote'],
    ]);
  });

  it('reports the lowest layer when several match (deleted wins over cloud)', () => {
    const path = '2026-11-14/20261114093000.mp3';
    const plan = planSync({
      files: [FILES[0]],
      ledgerEntries: [entry(path, 'permanently_deleted')],
      localDevicePaths: [path],
      remoteDevicePaths: [path],
    });
    expect(plan.pending).toEqual([]);
    expect(plan.skipped[0].layer).toBe('L0_permanently_deleted');
  });

  it('ignores duplicated listings of the same file', () => {
    const plan = planSync({
      files: [FILES[0], FILES[0]],
      ledgerEntries: [],
      localDevicePaths: [],
      remoteDevicePaths: [],
    });
    expect(plan.pending).toHaveLength(1);
  });
});

describe('selectFolders', () => {
  it('orders the most recent day first and applies the window', () => {
    const folders = ['2026-11-14', '2026-11-16', '2026-11-15', '2026-11-16'];
    expect(selectFolders(folders)).toEqual(['2026-11-16', '2026-11-15', '2026-11-14']);
    expect(selectFolders(folders, 2)).toEqual(['2026-11-16', '2026-11-15']);
  });
});

describe('KeyValueSyncLedger', () => {
  it('stores imported and permanently deleted entries per device', async () => {
    const store = new InMemoryKeyValueStore();
    const ledger = new KeyValueSyncLedger(store, () => new Date('2026-11-16T12:00:00Z'));
    const { state: _state, ...imported } = entry('2026-11-14/a.mp3', 'imported');

    await Promise.all([
      ledger.markImported(imported),
      ledger.markImported({ ...imported, device_path: '2026-11-14/b.mp3' }),
      ledger.markPermanentlyDeleted(HARDWARE_ID, '2026-11-14/c.mp3'),
    ]);
    expect(await ledger.get(HARDWARE_ID, '2026-11-14/a.mp3')).toMatchObject({ state: 'imported' });
    expect((await ledger.list(HARDWARE_ID)).map((e) => e.state).sort()).toEqual([
      'imported',
      'imported',
      'permanently_deleted',
    ]);
    expect(await ledger.list('other-device')).toEqual([]);

    // A new instance over the same store sees the same data (persistence).
    const reopened = new KeyValueSyncLedger(store);
    await reopened.markPermanentlyDeleted(HARDWARE_ID, '2026-11-14/a.mp3');
    expect(await reopened.get(HARDWARE_ID, '2026-11-14/a.mp3')).toMatchObject({
      state: 'permanently_deleted',
      recording_id: 'rec-1',
    });
    await reopened.remove(HARDWARE_ID, '2026-11-14/b.mp3');
    expect(await reopened.get(HARDWARE_ID, '2026-11-14/b.mp3')).toBeNull();
  });

  it('fails loudly on corrupt data instead of silently re-importing', async () => {
    const store = new InMemoryKeyValueStore();
    await store.setItem(`sync-ledger:v1:${HARDWARE_ID}`, '{not json');
    await expect(new KeyValueSyncLedger(store).list(HARDWARE_ID)).rejects.toThrow(/not valid JSON/);
  });
});

describe('parseRecordedAt', () => {
  it('parses both device naming schemes as UTC', () => {
    expect(parseRecordedAt('20261114093000.mp3')).toBe('2026-11-14T09:30:00.000Z');
    expect(parseRecordedAt('PH261115174233.opus')).toBe('2026-11-15T17:42:33.000Z');
    expect(parseRecordedAt('20260228235959.wav')).toBe('2026-02-28T23:59:59.000Z');
  });

  it('parses bare names as listed by the Pocket', () => {
    expect(parseRecordedAt('PH261123042155')).toBe('2026-11-23T04:21:55.000Z');
    expect(parseRecordedAt('20261019231440')).toBe('2026-10-19T23:14:40.000Z');
  });

  it('returns null for other names and impossible dates', () => {
    expect(parseRecordedAt('meeting.mp3')).toBeNull();
    expect(parseRecordedAt('20261114093000.m4a')).toBeNull();
    expect(parseRecordedAt('2026111409300.mp3')).toBeNull();
    expect(parseRecordedAt('20261340250000.mp3')).toBeNull();
    expect(parseRecordedAt('20260230120000.mp3')).toBeNull();
  });

  it('maps extensions to mime types', () => {
    expect(mimeFromFileName('20261114093000.mp3')).toBe('audio/mpeg');
    expect(mimeFromFileName('a.WAV')).toBe('audio/wav');
    expect(mimeFromFileName('a.opus')).toBe('audio/ogg');
    expect(mimeFromFileName('noext')).toBe('application/octet-stream');
  });
});

describe('audio header detection', () => {
  const ascii = (text: string) => Array.from(text, (c) => c.charCodeAt(0));
  const bytes = (...values: number[]) => Uint8Array.from(values);

  it('recognises the supported containers', () => {
    expect(detectAudioContainer(bytes(0xff, 0xfb, 0x90, 0x00))).toBe('mp3');
    expect(detectAudioContainer(bytes(...ascii('ID3'), 3, 0, 0, 0, 0, 0, 0))).toBe('mp3');
    expect(detectAudioContainer(bytes(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WAVE')))).toBe('wav');
    expect(detectAudioContainer(bytes(...ascii('OggS'), 0, 2))).toBe('ogg');
    expect(detectAudioContainer(bytes(...ascii('fLaC'), 0))).toBe('flac');
    expect(detectAudioContainer(bytes(0, 0, 0, 0x20, ...ascii('ftypM4A ')))).toBe('m4a');
  });

  it('rejects anything else', () => {
    expect(hasAudioHeader(bytes())).toBe(false);
    expect(hasAudioHeader(bytes(...ascii('MCU&SYNC&ERR')))).toBe(false);
    expect(hasAudioHeader(bytes(0xff, 0xff, 0xff, 0xff))).toBe(false); // invalid bitrate/rate
    expect(hasAudioHeader(bytes(0xff, 0x00, 0x90, 0x00))).toBe(false); // no frame sync
    expect(hasAudioHeader(bytes(...ascii('RIFF'), 0, 0, 0, 0, ...ascii('AVI ')))).toBe(false);
  });
});

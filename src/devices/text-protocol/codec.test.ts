import { describe, expect, it } from '@jest/globals';

import { decodeLine, encodeCommand, matchesPattern, withTerminator } from './codec';
import { POCKET_DIALECT, createDialect, formatDeviceTime } from './dialect';

describe('encodeCommand', () => {
  it('builds APP&CMD without arguments', () => {
    expect(encodeCommand(POCKET_DIALECT, 'BAT')).toBe('APP&BAT');
  });

  it('appends arguments with the separator', () => {
    expect(encodeCommand(POCKET_DIALECT, 'LIST', ['2026-11-14'])).toBe('APP&LIST&2026-11-14');
    expect(encodeCommand(POCKET_DIALECT, 'U', ['ssid', 'key'])).toBe('APP&U&ssid&key');
  });

  it('honours custom prefixes, separator and terminator', () => {
    const dialect = createDialect({ appPrefix: 'HOST', separator: '|', terminator: '\r\n' });
    const line = encodeCommand(dialect, 'BAT', ['1']);
    expect(line).toBe('HOST|BAT|1');
    expect(withTerminator(dialect, line)).toBe('HOST|BAT|1\r\n');
  });
});

describe('decodeLine', () => {
  it('splits tag and arguments', () => {
    expect(decodeLine(POCKET_DIALECT, 'MCU&BAT&82&1')).toMatchObject({
      raw: 'MCU&BAT&82&1',
      tag: 'BAT',
      args: ['82', '1'],
      isError: false,
      isPending: false,
      isEnd: false,
    });
  });

  it('ignores a trailing separator and line breaks', () => {
    expect(decodeLine(POCKET_DIALECT, 'MCU&SYNC&END&\r\n')).toMatchObject({
      tag: 'SYNC',
      args: ['END'],
      isEnd: true,
    });
  });

  it('detects &ERR frames, including those with a reason', () => {
    expect(decodeLine(POCKET_DIALECT, 'MCU&D&ERR')?.isError).toBe(true);
    expect(decodeLine(POCKET_DIALECT, 'MCU&UPL&ERR&BUSY')).toMatchObject({
      isError: true,
      args: ['ERR', 'BUSY'],
    });
    expect(decodeLine(POCKET_DIALECT, 'MCU&D')?.isError).toBe(false);
  });

  it('detects &PENDING and &END frames', () => {
    expect(decodeLine(POCKET_DIALECT, 'MCU&WIFIJ&PENDING')?.isPending).toBe(true);
    expect(decodeLine(POCKET_DIALECT, 'MCU&WSCAN&END')?.isEnd).toBe(true);
  });

  it('detects MCU&UNKNOWN and MCU&TIMEOUT', () => {
    expect(decodeLine(POCKET_DIALECT, 'MCU&UNKNOWN')?.isUnknownCommand).toBe(true);
    expect(decodeLine(POCKET_DIALECT, 'MCU&TIMEOUT')?.isDeviceTimeout).toBe(true);
    expect(decodeLine(POCKET_DIALECT, 'MCU&BAT&5')?.isUnknownCommand).toBe(false);
  });

  it('returns null for text that is not a device frame', () => {
    expect(decodeLine(POCKET_DIALECT, 'APP&BAT')).toBeNull();
    expect(decodeLine(POCKET_DIALECT, 'garbage')).toBeNull();
    expect(decodeLine(POCKET_DIALECT, 'MCU&')).toBeNull();
  });

  it('decodes frames of a custom dialect', () => {
    const dialect = createDialect({ devicePrefix: 'DEV', separator: '|', terminator: ';' });
    expect(decodeLine(dialect, 'DEV|BAT|50;')).toMatchObject({ tag: 'BAT', args: ['50'] });
    expect(decodeLine(dialect, 'MCU&BAT&50')).toBeNull();
  });
});

describe('matchesPattern', () => {
  const line = (raw: string) => {
    const decoded = decodeLine(POCKET_DIALECT, raw);
    if (!decoded) throw new Error(`not a frame: ${raw}`);
    return decoded;
  };

  it('matches by token prefix', () => {
    expect(matchesPattern(POCKET_DIALECT, line('MCU&LIST&a:1'), 'LIST')).toBe(true);
    expect(matchesPattern(POCKET_DIALECT, line('MCU&REC&ERR'), 'REC&ERR')).toBe(true);
    expect(matchesPattern(POCKET_DIALECT, line('MCU&REC&CALL'), 'REC&ERR')).toBe(false);
    expect(matchesPattern(POCKET_DIALECT, line('MCU&DIRS_SUM&2'), 'DIRS')).toBe(false);
  });
});

describe('dialect helpers', () => {
  it('formats device time in UTC following the pattern', () => {
    const date = new Date('2026-11-16T09:05:07Z');
    expect(formatDeviceTime(date, 'YYYYMMDDhhmmss')).toBe('20261116090507');
    expect(formatDeviceTime(date, 'YY-MM-DD hh:mm')).toBe('26-11-16 09:05');
  });

  it('overrides single command names without losing the rest', () => {
    const dialect = createDialect({ commands: { battery: { request: 'POWER' } } });
    expect(dialect.commands.battery).toEqual({ request: 'POWER', responses: ['BAT'] });
    expect(dialect.commands.mac.request).toBe('MAC');
  });

  it('rejects an invalid dialect', () => {
    expect(() => createDialect({ separator: '' })).toThrow(/separator/);
  });
});

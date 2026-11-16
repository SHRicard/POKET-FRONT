import type { DeviceFile } from '../types';
import type { TextDialect } from './dialect';

/** Path of a file as the device expects it in command arguments (format lives in the dialect). */
export function devicePathInDialect(
  dialect: TextDialect,
  file: Pick<DeviceFile, 'folder' | 'name'>,
): string {
  return `${file.folder}${dialect.formats.pathSeparator}${file.name}`;
}

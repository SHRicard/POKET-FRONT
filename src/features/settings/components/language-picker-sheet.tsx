import { OptionSheet, type SheetOption } from '@/shared/ui';

import { LANGUAGE_CODES, languageLabel } from '../model/languages';

interface LanguagePickerSheetProps {
  visible: boolean;
  title: string;
  selected?: string;
  /** Label of the `auto` option (its meaning depends on the context). */
  autoLabel?: string;
  onSelect: (language: string) => void;
  onClose: () => void;
}

export function LanguagePickerSheet({
  visible,
  title,
  selected,
  autoLabel,
  onSelect,
  onClose,
}: LanguagePickerSheetProps) {
  const options: SheetOption<string>[] = LANGUAGE_CODES.map((code) => ({
    value: code,
    label: languageLabel(code, autoLabel),
  }));
  return (
    <OptionSheet
      visible={visible}
      title={title}
      options={options}
      selected={selected}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}

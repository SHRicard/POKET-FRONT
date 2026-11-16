import { Mic } from '@/shared/icons';
import { useState } from 'react';

import { strings } from '@/shared/strings';
import { useTheme } from '@/shared/theme';
import { DraggableFloatingButton } from '@/shared/ui';

import { MicRecorderSheet } from './mic-recorder-sheet';

const ICON_SIZE = 26;
/** Starting height above the tab bar, clear of the chat composer and list footers. */
export const RECORD_BUTTON_LIFT = 96;

/**
 * Draggable record button over every tab. A tap opens the phone recorder.
 *
 * @public PHONE-MIC (hidden): only used by the commented-out button in `(tabs)/_layout.tsx`.
 */
export function FloatingRecordButton() {
  const theme = useTheme();
  const [isOpen, setOpen] = useState(false);

  return (
    <>
      <DraggableFloatingButton
        accessibilityLabel={strings.recordings.recordAction}
        accessibilityHint={strings.recordings.recordButtonHint}
        onPress={() => setOpen(true)}
        backgroundColor={theme.accent}
        initialLift={RECORD_BUTTON_LIFT}>
        <Mic color={theme.onAccent} size={ICON_SIZE} />
      </DraggableFloatingButton>
      <MicRecorderSheet visible={isOpen} onClose={() => setOpen(false)} />
    </>
  );
}

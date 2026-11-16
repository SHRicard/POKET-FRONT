import { StyleSheet, View } from 'react-native';

import { strings } from '@/shared/strings';
import { Spacing } from '@/shared/theme';
import { Sheet, SwitchRow, ThemedText } from '@/shared/ui';

interface ManageAccountsSheetProps {
  visible: boolean;
  /** Accounts that can be checked (the phone's ones plus any already checked). */
  accounts: readonly string[];
  profileEmail: string | null;
  isChecked: (account: string) => boolean;
  onChange: (account: string, checked: boolean) => void;
  onClose: () => void;
}

/** "Gestionar": one switch per account; only the checked ones are read. */
export function ManageAccountsSheet({
  visible,
  accounts,
  profileEmail,
  isChecked,
  onChange,
  onClose,
}: ManageAccountsSheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={strings.calendar.manageTitle}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
        {strings.calendar.manageHint}
      </ThemedText>
      <View>
        {accounts.map((account) => (
          <SwitchRow
            key={account}
            title={account}
            subtitle={account === profileEmail ? strings.calendar.profileAccount : undefined}
            value={isChecked(account)}
            onValueChange={(checked) => onChange(account, checked)}
          />
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hint: { paddingBottom: Spacing.two },
});

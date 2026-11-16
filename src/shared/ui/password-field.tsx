import { Eye, EyeOff, Lock } from '@/shared/icons';
import { useState } from 'react';

import { strings } from '@/shared/strings';
import { IconSize } from '@/shared/theme';

import { IconButton } from './icon-button';
import { TextField, type TextFieldProps } from './text-field';

type PasswordFieldProps = Omit<TextFieldProps, 'secureTextEntry' | 'trailing' | 'icon'>;

/** Text field for passwords with a show / hide toggle. */
export function PasswordField(props: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      icon={Lock}
      secureTextEntry={!isVisible}
      autoCapitalize="none"
      autoCorrect={false}
      trailing={
        <IconButton
          icon={isVisible ? EyeOff : Eye}
          size={IconSize.medium}
          color="textSecondary"
          accessibilityLabel={isVisible ? strings.common.hidePassword : strings.common.showPassword}
          onPress={() => setIsVisible((visible) => !visible)}
        />
      }
      {...props}
    />
  );
}

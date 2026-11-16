import { LogIn, Mail } from '@/shared/icons';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { strings } from '@/shared/strings';
import { PasswordField, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';
import { useSignIn } from '../hooks/use-auth-actions';
import { useFieldErrors } from '../hooks/use-field-errors';
import { validateEmail, validatePassword } from '../model/validation';

type LoginField = 'email' | 'password';

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<TextInputInstance>(null);
  const fieldErrors = useFieldErrors<LoginField>();
  const signIn = useSignIn();

  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    if (signIn.error) signIn.reset();
  };

  const submit = () => {
    fieldErrors.markSubmitted();
    if (emailError || passwordError || signIn.isLoading) return;
    void signIn.submit({ email: email.trim(), password });
  };

  return (
    <AuthLayout
      title={strings.auth.loginTitle}
      subtitle={strings.auth.loginSubtitle}
      submitLabel={strings.auth.loginAction}
      submitIcon={LogIn}
      onSubmit={submit}
      isLoading={signIn.isLoading}
      error={signIn.error}
      switchLabel={strings.auth.goToRegister}
      switchHref="/register">
      <TextField
        label={strings.auth.email}
        placeholder={strings.auth.emailPlaceholder}
        icon={Mail}
        value={email}
        onChangeText={edit(setEmail)}
        onBlur={() => fieldErrors.touch('email')}
        error={fieldErrors.visible('email', emailError)}
        invalid={signIn.error !== null}
        editable={!signIn.isLoading}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordField
        ref={passwordRef}
        label={strings.auth.password}
        placeholder={strings.auth.passwordPlaceholder}
        value={password}
        onChangeText={edit(setPassword)}
        onBlur={() => fieldErrors.touch('password')}
        error={fieldErrors.visible('password', passwordError)}
        invalid={signIn.error !== null}
        editable={!signIn.isLoading}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
    </AuthLayout>
  );
}

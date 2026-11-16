import { Mail, User, UserPlus } from '@/shared/icons';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { strings } from '@/shared/strings';
import { PasswordField, TextField } from '@/shared/ui';

import { AuthLayout } from '../components/auth-layout';
import { useSignUp } from '../hooks/use-auth-actions';
import { useFieldErrors } from '../hooks/use-field-errors';
import { validateEmail, validateFullName, validatePassword } from '../model/validation';

type RegisterField = 'fullName' | 'email' | 'password';

export function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const fieldErrors = useFieldErrors<RegisterField>();
  const signUp = useSignUp();

  const fullNameError = validateFullName(fullName);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    if (signUp.error) signUp.reset();
  };

  const submit = () => {
    fieldErrors.markSubmitted();
    if (fullNameError || emailError || passwordError || signUp.isLoading) return;
    void signUp.submit({ fullName: fullName.trim(), email: email.trim(), password });
  };

  return (
    <AuthLayout
      title={strings.auth.registerTitle}
      subtitle={strings.auth.registerSubtitle}
      submitLabel={strings.auth.registerAction}
      submitIcon={UserPlus}
      onSubmit={submit}
      isLoading={signUp.isLoading}
      error={signUp.error}
      switchLabel={strings.auth.goToLogin}
      switchHref="/login">
      <TextField
        label={strings.auth.fullName}
        placeholder={strings.auth.fullNamePlaceholder}
        icon={User}
        value={fullName}
        onChangeText={edit(setFullName)}
        onBlur={() => fieldErrors.touch('fullName')}
        error={fieldErrors.visible('fullName', fullNameError)}
        invalid={signUp.error !== null}
        editable={!signUp.isLoading}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <TextField
        ref={emailRef}
        label={strings.auth.email}
        placeholder={strings.auth.emailPlaceholder}
        icon={Mail}
        value={email}
        onChangeText={edit(setEmail)}
        onBlur={() => fieldErrors.touch('email')}
        error={fieldErrors.visible('email', emailError)}
        invalid={signUp.error !== null}
        editable={!signUp.isLoading}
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
        placeholder={strings.auth.newPasswordPlaceholder}
        value={password}
        onChangeText={edit(setPassword)}
        onBlur={() => fieldErrors.touch('password')}
        error={fieldErrors.visible('password', passwordError)}
        invalid={signUp.error !== null}
        editable={!signUp.isLoading}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
    </AuthLayout>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import {
  FACULTY_OPTIONS,
  LIMITS,
  registerSchema,
  type FacultyOption,
  type Gender,
  type RegisterInput,
} from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch, type Resolver } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api';
import {
  AppText,
  Button,
  Checkbox,
  Header,
  InfoBox,
  Input,
  PasswordRules,
  RadioGroup,
  Screen,
  Select,
} from '@/components';
import { sizes, spacing, textStyles } from '@/theme';
import { applyFieldErrors, errorMessage } from '@/utils/errors';

/** Form values: as the API body, except the dropdowns and radios start empty. */
type RegisterFormValues = Omit<RegisterInput, 'gender' | 'faculty' | 'termsAccepted'> & {
  gender?: Gender;
  faculty?: FacultyOption;
  facultyOther: string;
  termsAccepted: boolean;
};

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];
const facultyOptions = FACULTY_OPTIONS.map((f) => ({ value: f, label: f }));

const defaultValues: RegisterFormValues = {
  fullName: '',
  facultyOther: '',
  degreeProgramme: '',
  registrationNo: '',
  email: '',
  password: '',
  confirmPassword: '',
  termsAccepted: false,
};

/** Every field the API may send a per-field error for. */
const fieldNames = Object.keys(defaultValues).concat('gender', 'faculty');

/**
 * `/register` — Create Account.
 *
 * Register creates the account through our API, which creates the Asgardeo user; Asgardeo then
 * emails the verification link. Verifying before registering isn't possible, so the
 * Verify button checks the address and tells the student where the link will go;
 * "Resend link" is on the next screen.
 */
export default function Register() {
  const {
    control,
    handleSubmit,
    setError,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    defaultValues,
    // Validated with the API's own schema; the cast only covers the empty starting values.
    resolver: zodResolver(registerSchema) as unknown as Resolver<RegisterFormValues>,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [checkedEmail, setCheckedEmail] = useState<string | null>(null);

  // useWatch (not watch) so the React Compiler can memoise this component safely.
  const faculty = useWatch({ control, name: 'faculty' });
  const email = useWatch({ control, name: 'email' });

  const verifyEmail = async () => {
    const ok = await trigger('email');
    setCheckedEmail(ok ? email.trim().toLowerCase() : null);
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await api.auth.register(values as RegisterInput);
      const address = values.email.trim().toLowerCase();
      router.replace({ pathname: '/check-email', params: { email: address } });
    } catch (e) {
      if (!applyFieldErrors(e, setError, fieldNames)) setFormError(errorMessage(e));
    }
  });

  return (
    <Screen scroll header={<Header title="Create Account" onBack={() => router.back()} />}>
      <View style={styles.form}>
        <AppText variant="body" color="secondary">
          Register as a University of Colombo student
        </AppText>

        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <Input
              label="Full Name"
              required
              placeholder="Enter your full name"
              autoComplete="name"
              autoCapitalize="words"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              maxLength={LIMITS.fullNameMax}
              error={errors.fullName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="gender"
          render={({ field }) => (
            <RadioGroup
              label="Gender"
              required
              value={field.value}
              options={genderOptions}
              onChange={field.onChange}
              error={errors.gender?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="faculty"
          render={({ field }) => (
            <Select
              label="Faculty"
              required
              placeholder="Select your faculty"
              value={field.value}
              options={facultyOptions}
              onChange={field.onChange}
              error={errors.faculty?.message}
            />
          )}
        />
        {/* "Other" opens a text field. */}
        {faculty === 'Other' && (
          <Controller
            control={control}
            name="facultyOther"
            render={({ field }) => (
              <Input
                label="Your Faculty"
                required
                placeholder="e.g. Faculty of Graduate Studies"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                maxLength={LIMITS.facultyOtherMax}
                error={errors.facultyOther?.message}
              />
            )}
          />
        )}

        <Controller
          control={control}
          name="degreeProgramme"
          render={({ field }) => (
            <Input
              label="Degree Programme"
              required
              placeholder="e.g. Computer Science"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              maxLength={LIMITS.degreeProgrammeMax}
              error={errors.degreeProgramme?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="registrationNo"
          render={({ field }) => (
            <Input
              label="Student Registration Number"
              required
              placeholder="e.g. 2024CS086"
              autoCapitalize="characters"
              autoCorrect={false}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              maxLength={LIMITS.registrationNoMax}
              error={errors.registrationNo?.message}
            />
          )}
        />

        <View style={styles.emailRow}>
          <View style={styles.flex}>
            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <Input
                  label="University Email Address"
                  required
                  placeholder="e.g. 2024cs086@stu.ucsc.cmb.ac.lk"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  value={field.value}
                  onChangeText={(text) => {
                    field.onChange(text);
                    setCheckedEmail(null);
                  }}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  error={errors.email?.message}
                />
              )}
            />
          </View>
          {/* Lines up with the input box, under the label. */}
          <View style={styles.verify}>
            <Button label="Verify" size="default" fullWidth={false} onPress={verifyEmail} />
          </View>
        </View>
        <InfoBox>
          {checkedEmail
            ? `We'll send the verification link to ${checkedEmail} when you press Register. Click it to activate your account.`
            : 'Press Register to create your account. We will email a verification link to your University of Colombo address; you need to click it to activate your account.'}
        </InfoBox>

        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <View style={styles.password}>
              <Input
                label="Password"
                required
                placeholder="Create a password"
                secure
                autoComplete="new-password"
                textContentType="newPassword"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                maxLength={LIMITS.passwordMax}
                error={errors.password?.message}
              />
              <PasswordRules password={field.value} />
            </View>
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field }) => (
            <Input
              label="Confirm Password"
              required
              placeholder="Re-enter your password"
              secure
              autoComplete="new-password"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              maxLength={LIMITS.passwordMax}
              error={errors.confirmPassword?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="termsAccepted"
          render={({ field }) => (
            <Checkbox
              checked={field.value}
              onChange={field.onChange}
              error={errors.termsAccepted?.message}
            >
              I am registering as a University of Colombo student and I agree to the{' '}
              <AppText variant="body" color="link" onPress={() => router.push('/terms')}>
                Terms and Conditions
              </AppText>{' '}
              and{' '}
              <AppText variant="body" color="link" onPress={() => router.push('/privacy')}>
                Privacy Policy
              </AppText>
              .
            </Checkbox>
          )}
        />

        {formError && (
          <AppText variant="body" color="danger" align="center" accessibilityLiveRegion="polite">
            {formError}
          </AppText>
        )}
        <Button
          label="Register"
          size="large"
          trailingIcon="arrow-right"
          onPress={submit}
          loading={isSubmitting}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  emailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  flex: { flex: 1 },
  password: { gap: spacing.xs },
  // Label line + the Field gap, less half the button/input height difference, so the 44 px
  // button is centred on the 40 px input box beside it.
  verify: {
    marginTop: (textStyles.field.lineHeight ?? 0) + spacing.xs - (sizes.button - sizes.input) / 2,
  },
});

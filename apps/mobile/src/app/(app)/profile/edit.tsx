import { zodResolver } from '@hookform/resolvers/zod';
import { LIMITS, updateMeSchema, type Gender } from '@lostfind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '@/api';
import {
  ActionSheet,
  AppText,
  Avatar,
  Button,
  Header,
  InfoBox,
  Input,
  RadioGroup,
  Screen,
  type SheetAction,
} from '@/components';
import { useCurrentUser, useUpdateMe } from '@/queries';
import { spacing } from '@/theme';
import { applyFieldErrors, errorMessage } from '@/utils/errors';
import { PhotoPermissionError, isRemote, pickProfilePhoto, type PhotoSource } from '@/utils/photos';

type EditProfileValues = { fullName: string; gender: Gender };

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

/**
 * `/profile/edit` — Edit Profile.
 * Full name, gender and the profile photo can be changed. Faculty, degree programme,
 * registration number and email were checked at approval, so they are shown locked.
 */
export default function EditProfile() {
  const me = useCurrentUser();
  const updateMe = useUpdateMe();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EditProfileValues>({
    defaultValues: { fullName: me.fullName, gender: me.gender },
    resolver: zodResolver(updateMeSchema) as unknown as Resolver<EditProfileValues>,
  });

  /** The photo shown: unchanged (undefined), a new local file, or null for "removed". */
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const shownPhoto = photo === undefined ? me.photoUrl : photo;
  const [photoSheet, setPhotoSheet] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const choosePhoto = async (source: PhotoSource) => {
    setFormError(null);
    try {
      const uri = await pickProfilePhoto(source);
      if (uri) setPhoto(uri);
    } catch (e) {
      setFormError(
        e instanceof PhotoPermissionError ? e.message : 'Could not add the photo. Try again.',
      );
    }
  };

  const photoActions: SheetAction[] = [
    { label: 'Take photo', icon: 'camera', onPress: () => void choosePhoto('camera') },
    { label: 'Choose from gallery', icon: 'image', onPress: () => void choosePhoto('library') },
    // Only offered when there is a photo to remove.
    ...(shownPhoto
      ? [
          {
            label: 'Remove photo',
            icon: 'trash-2' as const,
            danger: true,
            onPress: () => setPhoto(null),
          },
        ]
      : []),
  ];

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      // A newly picked photo is uploaded first; null removes the photo; undefined leaves it.
      let photoUrl: string | null | undefined = photo;
      if (photo && !isRemote(photo)) photoUrl = (await api.uploads.uploadPhoto(photo)).url;
      await updateMe.mutateAsync({ ...values, ...(photoUrl !== undefined && { photoUrl }) });
      router.back();
    } catch (e) {
      if (!applyFieldErrors(e, setError, ['fullName', 'gender'])) setFormError(errorMessage(e));
    }
  });

  const faculty = me.faculty === 'Other' ? (me.facultyOther ?? 'Other') : me.faculty;

  return (
    <Screen
      scroll
      header={<Header title="Edit Profile" onBack={() => router.back()} />}
      footer={
        <>
          {formError && (
            <AppText variant="body" color="danger" align="center" accessibilityLiveRegion="polite">
              {formError}
            </AppText>
          )}
          <Button label="Save Changes" size="large" onPress={submit} loading={isSubmitting} />
        </>
      }
    >
      <View style={styles.form}>
        <View style={styles.photo}>
          <Avatar
            fullName={me.fullName}
            photoUrl={shownPhoto}
            size="lg"
            badge={{
              icon: 'camera',
              onPress: () => setPhotoSheet(true),
              accessibilityLabel: 'Change profile photo',
            }}
          />
          <Pressable
            onPress={() => setPhotoSheet(true)}
            accessibilityRole="button"
            hitSlop={spacing.xs}
          >
            <AppText variant="labelLarge" color="link">
              Upload Photo
            </AppText>
          </Pressable>
        </View>

        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <Input
              label="Full Name"
              required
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

        <AppText variant="field">Verified Details</AppText>
        <Input label="Faculty" value={faculty} onChangeText={noop} locked />
        <Input label="Degree Programme" value={me.degreeProgramme} onChangeText={noop} locked />
        <Input
          label="Student Registration Number"
          value={me.registrationNo}
          onChangeText={noop}
          locked
        />
        <Input label="University Email Address" value={me.email} onChangeText={noop} locked />
        <InfoBox>
          Faculty, degree programme, registration number and email were checked when your account
          was approved. To change them, contact your faculty admin.
        </InfoBox>
      </View>

      <ActionSheet
        visible={photoSheet}
        title="Profile photo"
        actions={photoActions}
        onClose={() => setPhotoSheet(false)}
      />
    </Screen>
  );
}

/** Locked fields never change, but Input requires a change handler. */
function noop() {}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  photo: { alignItems: 'center', gap: spacing.xs },
});

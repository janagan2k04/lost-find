import { zodResolver } from '@hookform/resolvers/zod';
import {
  CATEGORIES,
  FACULTY_OPTIONS,
  LIMITS,
  foundPostFormSchema,
  lostPostFormSchema,
  type Category,
  type CreatePostInput,
  type FacultyOption,
  type PostType,
} from '@lostfind/shared';
import { useState } from 'react';
import { Controller, useForm, useWatch, type Resolver } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api';
import {
  ActionSheet,
  AppText,
  Button,
  DateField,
  Field,
  Input,
  PhotoTile,
  Select,
  type IconName,
} from '@/components';
import { spacing } from '@/theme';
import { applyFieldErrors, errorMessage } from '@/utils/errors';
import { facultyLabel } from '@/utils/format';
import { PhotoPermissionError, isRemote, pickPostPhotos, type PhotoSource } from '@/utils/photos';

/**
 * Post Found Item, Post Lost Item and Edit Post,
 * which reuses them pre-filled.
 *
 * Validation uses the shared per-type schemas, the same rules the API applies. Photos are
 * resized when picked; local ones are uploaded on submit and replaced by their URLs.
 */

export type PostFormValues = {
  /**
   * Set from the `type` prop, never edited. The shared schemas require it, so it must be part of
   * the values they validate.
   */
  type?: PostType;
  title: string;
  category?: Category;
  categoryOther: string;
  /** Found posts only. */
  faculty?: FacultyOption;
  facultyOther: string;
  /** `YYYY-MM-DD`. */
  itemDate?: string;
  locationText: string;
  description: string;
  contactNumber: string;
  /** Local files picked on this phone, or URLs of photos already uploaded (when editing). */
  photoUrls: string[];
};

export const emptyPostForm: PostFormValues = {
  title: '',
  categoryOther: '',
  facultyOther: '',
  locationText: '',
  description: '',
  contactNumber: '',
  photoUrls: [],
};

/** Icon shown for each category in the dropdown and in the box. */
const categoryIcons: Record<Category, IconName> = {
  Wallet: 'wallet',
  Phone: 'smartphone',
  Keys: 'key-round',
  Books: 'book-open',
  'ID Card': 'id-card',
  Bag: 'backpack',
  Documents: 'file-text',
  Other: 'tag',
};
const categoryOptions = CATEGORIES.map((c) => ({ value: c, label: c, icon: categoryIcons[c] }));
const facultyOptions = FACULTY_OPTIONS.map((f) => ({ value: f, label: facultyLabel(f) }));

/** Field names the API may send per-field errors for. */
const fieldNames = Object.keys(emptyPostForm).concat('category', 'faculty', 'itemDate');

/** Wording that differs between the found and lost forms. */
const copy = {
  FOUND: {
    titlePlaceholder: 'e.g. Black Wallet',
    dateLabel: 'Date Found',
    locationLabel: 'Exact Location',
    locationPlaceholder: 'e.g. Arts canteen, near the cashier',
    descriptionPlaceholder: 'e.g. Black wallet with cards inside. Found near the canteen cashier.',
    descriptionMax: LIMITS.foundDescriptionMax,
  },
  LOST: {
    titlePlaceholder: 'e.g. iPhone 13, Black Wallet, Student ID Card',
    dateLabel: 'Date Lost',
    locationLabel: 'Location Details',
    locationPlaceholder: 'e.g. Arts canteen, near the cashier, Table 3',
    descriptionPlaceholder:
      'e.g. Blue wallet with zipper, contains student ID, some cards and cash.',
    descriptionMax: LIMITS.lostDescriptionMax,
  },
} as const;

type PostFormProps = {
  type: PostType;
  /** Pre-filled values for Edit Post. */
  defaultValues?: PostFormValues;
  submitLabel: string;
  /** Creates or updates the post. Throws ApiError on failure; field errors land on the fields. */
  onSubmit: (input: CreatePostInput) => Promise<unknown>;
};

export function PostForm({
  type,
  defaultValues = emptyPostForm,
  submitLabel,
  onSubmit,
}: PostFormProps) {
  const text = copy[type];
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PostFormValues>({
    defaultValues: { ...defaultValues, type },
    // The shared schemas describe the API body; the form values only differ in that the
    // dropdowns start empty. The cast tells react-hook-form to validate them with it as-is.
    resolver: zodResolver(
      type === 'FOUND' ? foundPostFormSchema : lostPostFormSchema,
    ) as unknown as Resolver<PostFormValues>,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // useWatch (not watch) so the React Compiler can memoise this component safely.
  const photos = useWatch({ control, name: 'photoUrls' });
  const category = useWatch({ control, name: 'category' });
  const faculty = useWatch({ control, name: 'faculty' });

  const addPhotos = async (source: PhotoSource) => {
    setPhotoError(null);
    try {
      const picked = await pickPostPhotos(source, LIMITS.photosMax - photos.length);
      if (picked.length) {
        setValue('photoUrls', [...photos, ...picked].slice(0, LIMITS.photosMax), {
          shouldValidate: !!errors.photoUrls,
        });
      }
    } catch (e) {
      setPhotoError(
        e instanceof PhotoPermissionError ? e.message : 'Could not add the photo. Try again.',
      );
    }
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      // Upload new photos first; photos kept from an earlier save already have URLs.
      const photoUrls = await Promise.all(
        values.photoUrls.map(async (uri) =>
          isRemote(uri) ? uri : (await api.uploads.uploadPhoto(uri)).url,
        ),
      );
      const common = {
        title: values.title,
        category: values.category!,
        // Only sent when "Other" is picked.
        categoryOther: values.category === 'Other' ? values.categoryOther : undefined,
        locationText: values.locationText,
        itemDate: values.itemDate!,
        description: values.description,
        contactNumber: values.contactNumber,
        photoUrls,
      };
      await onSubmit(
        type === 'FOUND'
          ? {
              ...common,
              type,
              faculty: values.faculty!,
              facultyOther: values.faculty === 'Other' ? values.facultyOther : undefined,
            }
          : { ...common, type },
      );
    } catch (e) {
      if (!applyFieldErrors(e, setError, fieldNames)) setFormError(errorMessage(e));
    }
  });

  // Five tiles: the photos so far, then "Add Photo" tiles for the free slots.
  const freeSlots = LIMITS.photosMax - photos.length;

  return (
    <View style={styles.form}>
      <Field
        label="Item Photos"
        // At least one photo is required on found posts only.
        required={type === 'FOUND'}
        aside={`Add up to ${LIMITS.photosMax} photos`}
        error={photoError ?? errors.photoUrls?.message}
      >
        <View style={styles.photoRow}>
          {photos.map((uri) => (
            <PhotoTile
              key={uri}
              uri={uri}
              onRemove={() =>
                setValue(
                  'photoUrls',
                  photos.filter((p) => p !== uri),
                  { shouldValidate: !!errors.photoUrls },
                )
              }
            />
          ))}
          {Array.from({ length: freeSlots }, (_, i) => (
            <PhotoTile key={`empty-${i}`} onAdd={() => setPhotoSheet(true)} />
          ))}
        </View>
      </Field>

      <Controller
        control={control}
        name="title"
        render={({ field }) => (
          <Input
            label="Item Title"
            required
            icon="pencil-line"
            placeholder={text.titlePlaceholder}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            maxLength={LIMITS.titleMax}
            showCounter
            error={errors.title?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="category"
        render={({ field }) => (
          <Select
            label="Category"
            required
            icon="tag"
            placeholder="Select item category"
            value={field.value}
            options={categoryOptions}
            onChange={field.onChange}
            error={errors.category?.message}
          />
        )}
      />
      {category === 'Other' && (
        <Controller
          control={control}
          name="categoryOther"
          render={({ field }) => (
            <Input
              label="Other Category"
              required
              icon="tag"
              placeholder="e.g. Umbrella"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              maxLength={LIMITS.categoryOtherMax}
              error={errors.categoryOther?.message}
            />
          )}
        />
      )}

      {type === 'FOUND' && (
        <>
          <Controller
            control={control}
            name="faculty"
            render={({ field }) => (
              <Select
                label="Faculty Found At"
                required
                icon="map-pin"
                placeholder="Select faculty"
                value={field.value}
                options={facultyOptions}
                onChange={field.onChange}
                error={errors.faculty?.message}
              />
            )}
          />
          {faculty === 'Other' && (
            <Controller
              control={control}
              name="facultyOther"
              render={({ field }) => (
                <Input
                  label="Other Faculty or Place"
                  required
                  icon="building-2"
                  placeholder="e.g. Main Library"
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
        </>
      )}

      <Controller
        control={control}
        name="itemDate"
        render={({ field }) => (
          <DateField
            label={text.dateLabel}
            required
            placeholder="Select date"
            value={field.value}
            onChange={field.onChange}
            error={errors.itemDate?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="locationText"
        render={({ field }) => (
          <Input
            label={text.locationLabel}
            required
            icon="map-pin"
            placeholder={text.locationPlaceholder}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            maxLength={LIMITS.locationMax}
            showCounter
            // The lost form draws a taller box for location details.
            multiline={type === 'LOST'}
            error={errors.locationText?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="description"
        render={({ field }) => (
          <Input
            label="Description"
            required
            icon="file-text"
            placeholder={text.descriptionPlaceholder}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            maxLength={text.descriptionMax}
            showCounter
            multiline
            error={errors.description?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="contactNumber"
        render={({ field }) => (
          <Input
            label="Your Contact Number"
            required
            icon="phone"
            placeholder="e.g. 077 123 4567"
            keyboardType="phone-pad"
            autoComplete="tel"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            helper='This number will be shown to interested users after they tap "Reveal Contact".'
            error={errors.contactNumber?.message}
          />
        )}
      />

      {formError && (
        <AppText variant="body" color="danger" align="center" accessibilityLiveRegion="polite">
          {formError}
        </AppText>
      )}
      <Button label={submitLabel} size="large" onPress={submit} loading={isSubmitting} />

      <ActionSheet
        visible={photoSheet}
        title="Add photo"
        onClose={() => setPhotoSheet(false)}
        actions={[
          { label: 'Take photo', icon: 'camera', onPress: () => void addPhotos('camera') },
          { label: 'Choose from gallery', icon: 'image', onPress: () => void addPhotos('library') },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  photoRow: { flexDirection: 'row', gap: spacing.xs },
});

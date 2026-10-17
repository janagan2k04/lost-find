import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { formatDate, fromIsoDate, toIsoDate } from '@/utils/format';
import { AppText } from './AppText';
import { Field, fieldBoxStyles } from './Field';
import { Icon } from './Icon';

type DateFieldProps = {
  label?: string;
  required?: boolean;
  placeholder?: string;
  /** `YYYY-MM-DD`, the format the shared schemas use. */
  value: string | undefined;
  onChange: (value: string) => void;
  /** Latest selectable date. Found / lost dates can't be in the future, so this defaults to today. */
  maximumDate?: Date;
  minimumDate?: Date;
  error?: string;
  helper?: string;
};

/** Date input (Date Found, Date Lost, filter range): Input look with calendar icons, opens the system date picker. */
export function DateField({
  label,
  required,
  placeholder = 'Select a date',
  value,
  onChange,
  maximumDate = new Date(),
  minimumDate,
  error,
  helper,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);

  const handleChange = (event: DateTimePickerEvent, date?: Date) => {
    // Android shows a dialog: close it on any result, and only save when the user pressed OK.
    setOpen(false);
    if (event.type === 'set' && date) onChange(toIsoDate(date));
  };

  return (
    <Field label={label} required={required} error={error} helper={helper}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: value ? formatDate(value) : placeholder }}
        style={[fieldBoxStyles.box, !!error && fieldBoxStyles.error]}
      >
        <Icon name="calendar" size="lg" />
        <AppText variant="input" color={value ? 'primary' : 'placeholder'} style={styles.value}>
          {value ? formatDate(value) : placeholder}
        </AppText>
        <Icon name="calendar" size="lg" />
      </Pressable>
      {open && (
        <DateTimePicker
          mode="date"
          value={value ? fromIsoDate(value) : new Date()}
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onChange={handleChange}
        />
      )}
    </Field>
  );
}

const styles = StyleSheet.create({
  value: { flex: 1 },
});

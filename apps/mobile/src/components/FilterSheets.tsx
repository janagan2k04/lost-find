import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { formatDate } from '@/utils/format';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { DateField } from './DateField';

/**
 * The sheets opened by the filter chips (Category, Faculty, Date, Status).
 * Built from BottomSheet, Checkbox, DateField and Button.
 *
 * Each sheet edits a draft copy and only reports it on Apply, so closing the sheet with the
 * scrim or the X leaves the filters as they were.
 */

/** Clear on the left, Apply on the right, at the bottom of every filter sheet. */
function SheetActions({ onClear, onApply }: { onClear: () => void; onApply: () => void }) {
  return (
    <View style={styles.actions}>
      <View style={styles.flex}>
        <Button label="Clear" variant="outline" onPress={onClear} />
      </View>
      <View style={styles.flex}>
        <Button label="Apply" onPress={onApply} />
      </View>
    </View>
  );
}

type MultiSelectSheetProps<T extends string> = {
  visible: boolean;
  title: string;
  options: readonly { value: T; label: string }[];
  /** The values applied now; the sheet starts from these each time it opens. */
  selected: readonly T[];
  onApply: (values: T[]) => void;
  onClose: () => void;
};

/** Pick any number of values (categories, faculties, statuses). None picked = no filter. */
export function MultiSelectSheet<T extends string>({
  visible,
  title,
  options,
  selected,
  onApply,
  onClose,
}: MultiSelectSheetProps<T>) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {/* Mounted only while open, so the draft starts from the applied values every time. */}
      {visible && (
        <MultiSelectBody
          options={options}
          selected={selected}
          onApply={onApply}
          onClose={onClose}
        />
      )}
    </BottomSheet>
  );
}

function MultiSelectBody<T extends string>({
  options,
  selected,
  onApply,
  onClose,
}: Omit<MultiSelectSheetProps<T>, 'visible' | 'title'>) {
  const [draft, setDraft] = useState<T[]>([...selected]);
  const toggle = (value: T, on: boolean) =>
    setDraft((d) => (on ? [...d, value] : d.filter((v) => v !== value)));

  return (
    <>
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {options.map((o) => (
          <Checkbox
            key={o.value}
            checked={draft.includes(o.value)}
            onChange={(on) => toggle(o.value, on)}
          >
            {o.label}
          </Checkbox>
        ))}
      </ScrollView>
      <SheetActions
        onClear={() => setDraft([])}
        onApply={() => {
          // Keep the options' order, whatever order they were ticked in.
          onApply(options.map((o) => o.value).filter((v) => draft.includes(v)));
          onClose();
        }}
      />
    </>
  );
}

type DateRange = { from?: string; to?: string };

type DateRangeSheetProps = {
  visible: boolean;
  title?: string;
  value: DateRange;
  onApply: (range: DateRange) => void;
  onClose: () => void;
};

/** From / To dates (`YYYY-MM-DD`). Either end may be left open. */
export function DateRangeSheet({
  visible,
  title = 'Date',
  value,
  onApply,
  onClose,
}: DateRangeSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {visible && <DateRangeBody value={value} onApply={onApply} onClose={onClose} />}
    </BottomSheet>
  );
}

function DateRangeBody({
  value,
  onApply,
  onClose,
}: Omit<DateRangeSheetProps, 'visible' | 'title'>) {
  const [draft, setDraft] = useState<DateRange>(value);
  // ISO dates compare correctly as strings.
  const invalid = !!draft.from && !!draft.to && draft.from > draft.to;

  return (
    <>
      <View style={styles.listContent}>
        <DateField
          label="From"
          placeholder="Any date"
          value={draft.from}
          onChange={(from) => setDraft((d) => ({ ...d, from }))}
        />
        <DateField
          label="To"
          placeholder="Any date"
          value={draft.to}
          onChange={(to) => setDraft((d) => ({ ...d, to }))}
          error={
            invalid && draft.from ? `Pick a date on or after ${formatDate(draft.from)}` : undefined
          }
        />
        <AppText variant="helper" color="secondary">
          Leave a date empty to keep that end of the range open.
        </AppText>
      </View>
      <SheetActions
        onClear={() => setDraft({})}
        onApply={() => {
          if (invalid) return;
          onApply(draft);
          onClose();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  listContent: { gap: spacing.md, paddingVertical: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.xs },
  flex: { flex: 1 },
});

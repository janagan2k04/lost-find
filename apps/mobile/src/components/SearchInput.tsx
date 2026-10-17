import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors, spacing, textStyles } from '@/theme';
import { fieldBoxStyles } from './Field';
import { Icon } from './Icon';

type SearchInputProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

/** 40 px search box with a search icon and a clear button (Manage Users). */
export function SearchInput({ value, onChangeText, placeholder = 'Search' }: SearchInputProps) {
  return (
    <View style={fieldBoxStyles.box}>
      <Icon name="search" size="lg" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.placeholder}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={placeholder}
        style={styles.input}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={spacing.xs}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Icon name="x" size="md" color="muted" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { ...textStyles.input, flex: 1, color: colors.text.primary, paddingVertical: spacing.xs },
});

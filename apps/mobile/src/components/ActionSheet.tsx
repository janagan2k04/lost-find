import { View } from 'react-native';
import { BottomSheet } from './BottomSheet';
import type { IconName } from './Icon';
import { ListRow } from './ListRow';

export type SheetAction = {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** Red text, e.g. "Remove photo". */
  danger?: boolean;
};

type ActionSheetProps = {
  visible: boolean;
  title: string;
  actions: SheetAction[];
  onClose: () => void;
};

/**
 * A short list of choices in a bottom sheet, e.g. "Take photo / Choose from gallery /
 * Remove photo" when adding a photo. The sheet closes before the action runs.
 */
export function ActionSheet({ visible, title, actions, onClose }: ActionSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <View>
        {actions.map((action, i) => (
          <ListRow
            key={action.label}
            icon={action.icon}
            label={action.label}
            tone={action.danger ? 'danger' : 'default'}
            divider={i < actions.length - 1}
            onPress={() => {
              onClose();
              action.onPress();
            }}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

import type { Category } from '@lostfind/shared';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { illustration as c, radius, sizes } from '@/theme';
import { Icon, type IconName } from './Icon';

/** The 8 illustrations in Design System → Item Thumbnail. */
export type ThumbnailKind =
  'wallet' | 'keys' | 'bottle' | 'idCard' | 'bag' | 'calculator' | 'headphones' | 'glasses';

export const thumbnailKinds: ThumbnailKind[] = [
  'wallet',
  'keys',
  'bottle',
  'idCard',
  'bag',
  'calculator',
  'headphones',
  'glasses',
];

/**
 * Category → illustration. Phone, Books, Documents and Other have no illustration in the
 * design yet (phase-0-guide step 8), so they show a category icon on a neutral tile.
 */
const byCategory: Record<Category, ThumbnailKind | IconName> = {
  Wallet: 'wallet',
  Keys: 'keys',
  'ID Card': 'idCard',
  Bag: 'bag',
  Phone: 'smartphone',
  Books: 'book-open',
  Documents: 'file-text',
  Other: 'tag',
};

const bgByKind: Record<ThumbnailKind, string> = {
  wallet: c.bg.wallet,
  keys: c.bg.keys,
  bottle: c.bg.bottle,
  idCard: c.bg.idCard,
  bag: c.bg.bag,
  calculator: c.bg.calculator,
  headphones: c.bg.headphones,
  glasses: c.bg.glasses,
};

type ItemThumbnailProps =
  | { kind: ThumbnailKind; category?: never; size?: number }
  | { category: Category; kind?: never; size?: number };

/** 108 × 108 tile shown on item cards when a post has no photo. */
export function ItemThumbnail({ kind, category, size = sizes.thumbnail }: ItemThumbnailProps) {
  const resolved = kind ?? byCategory[category!];
  const isIllustration = (thumbnailKinds as string[]).includes(resolved);

  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor: isIllustration ? bgByKind[resolved as ThumbnailKind] : c.bg.neutral,
        },
      ]}
      accessibilityRole="image"
      accessibilityLabel={category ?? kind}
    >
      {isIllustration ? (
        <Svg width={size} height={size} viewBox="0 0 108 108">
          <Illustration kind={resolved as ThumbnailKind} />
        </Svg>
      ) : (
        <Icon name={resolved as IconName} size="default" color="muted" />
      )}
    </View>
  );
}

/** Simple flat drawings on a 108 × 108 canvas, matching the design's style. */
function Illustration({ kind }: { kind: ThumbnailKind }) {
  switch (kind) {
    case 'wallet':
      return (
        <>
          <Rect x={18} y={30} width={72} height={50} rx={8} fill={c.ink} />
          <Rect x={52} y={42} width={38} height={26} rx={6} fill={c.inkDeep} />
          <Circle cx={61} cy={55} r={3} fill={c.inkSoft} />
        </>
      );
    case 'keys':
      return (
        <>
          <Circle cx={54} cy={26} r={11} stroke={c.inkSoft} strokeWidth={4} fill="none" />
          <Circle cx={44} cy={50} r={9} fill={c.ink} />
          <Rect x={41} y={56} width={6} height={32} fill={c.ink} />
          <Rect x={47} y={74} width={6} height={4} fill={c.ink} />
          <Rect x={47} y={82} width={4} height={4} fill={c.ink} />
          <Circle cx={66} cy={48} r={9} fill={c.metal} />
          <Rect x={63} y={54} width={6} height={30} fill={c.metal} />
          <Rect x={69} y={70} width={6} height={4} fill={c.metal} />
          <Rect x={69} y={78} width={4} height={4} fill={c.metal} />
        </>
      );
    case 'bottle':
      return (
        <>
          <Rect x={45} y={12} width={18} height={10} rx={2} fill={c.inkDeep} />
          <Rect x={47} y={20} width={14} height={8} fill={c.bottleBlue} />
          <Rect x={38} y={26} width={32} height={72} rx={10} fill={c.bottleBlue} />
          <Rect x={46} y={38} width={4} height={44} rx={2} fill={c.bottleBlueLight} />
        </>
      );
    case 'idCard':
      return (
        <>
          <Rect x={14} y={28} width={80} height={54} rx={6} fill={c.white} stroke={c.cardLine} />
          <Path d="M14 34a6 6 0 0 1 6-6h68a6 6 0 0 1 6 6v6H14z" fill={c.cardBlue} />
          <Circle cx={32} cy={56} r={6} fill={c.metal} />
          <Path d="M22 74a10 8 0 0 1 20 0z" fill={c.metal} />
          <Rect x={50} y={52} width={34} height={4} rx={2} fill={c.cardLine} />
          <Rect x={50} y={62} width={26} height={4} rx={2} fill={c.cardLine} />
          <Rect x={50} y={72} width={18} height={4} rx={2} fill={c.cardLine} />
        </>
      );
    case 'bag':
      return (
        <>
          <Path
            d="M40 40v-8a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v8"
            stroke={c.inkDeep}
            strokeWidth={5}
            fill="none"
          />
          <Rect x={18} y={40} width={72} height={50} rx={7} fill={c.inkDeep} />
          <Line x1={18} y1={60} x2={90} y2={60} stroke={c.inkSoft} strokeWidth={2} />
          <Rect x={49} y={56} width={10} height={8} rx={1} fill={c.metal} />
        </>
      );
    case 'calculator':
      return (
        <>
          <Rect x={30} y={12} width={48} height={84} rx={6} fill={c.inkSoft} />
          <Rect x={36} y={18} width={36} height={16} rx={2} fill={c.screenGreen} />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2].map((col) => (
              <Rect
                key={`${row}-${col}`}
                x={37 + col * 12}
                y={42 + row * 12}
                width={9}
                height={8}
                rx={1.5}
                fill={row === 0 && col === 2 ? c.keyAmber : c.white}
              />
            )),
          )}
        </>
      );
    case 'headphones':
      return (
        <>
          <Path d="M28 66V56a26 26 0 0 1 52 0v10" stroke={c.ink} strokeWidth={8} fill="none" />
          <Rect x={22} y={60} width={14} height={26} rx={6} fill={c.ink} />
          <Rect x={72} y={60} width={14} height={26} rx={6} fill={c.ink} />
        </>
      );
    case 'glasses':
      return (
        <>
          <Circle cx={38} cy={58} r={14} stroke={c.inkDeep} strokeWidth={5} fill="none" />
          <Circle cx={70} cy={58} r={14} stroke={c.inkDeep} strokeWidth={5} fill="none" />
          <Path d="M50 56q4-5 8 0" stroke={c.inkDeep} strokeWidth={4} fill="none" />
          <Line x1={24} y1={56} x2={12} y2={46} stroke={c.inkDeep} strokeWidth={4} />
          <Line x1={84} y1={56} x2={96} y2={46} stroke={c.inkDeep} strokeWidth={4} />
        </>
      );
  }
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  House,
  Image,
  Info,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  PencilLine,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Smartphone,
  Tag,
  Trash2,
  TriangleAlert,
  User,
  UserCheck,
  UserX,
  Wallet,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { colors, sizes, type IconColor } from '@/theme';

/**
 * Every icon the app may use, keyed by its Lucide name.
 * The first block is the Design System icon set; the rest are used by the admin
 * screens (shield-check, user-check, user-x, graduation-cap, building-2, check),
 * the item categories (smartphone, book-open) and the state components.
 * Limiting the map keeps screens from pulling in random icons.
 */
const icons = {
  // Design System → Icons
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'log-in': LogIn,
  user: User,
  mail: Mail,
  lock: Lock,
  'eye-off': EyeOff,
  eye: Eye,
  info: Info,
  'map-pin': MapPin,
  calendar: Calendar,
  house: House,
  'file-text': FileText,
  bell: Bell,
  pencil: Pencil,
  'pencil-line': PencilLine,
  'trash-2': Trash2,
  plus: Plus,
  x: X,
  camera: Camera,
  tag: Tag,
  phone: Phone,
  wallet: Wallet,
  settings: Settings,
  'circle-help': CircleHelp,
  'log-out': LogOut,
  'circle-check': CircleCheck,
  image: Image,
  search: Search,
  'sliders-horizontal': SlidersHorizontal,
  // Admin screens
  'shield-check': ShieldCheck,
  'shield-off': ShieldOff,
  'user-check': UserCheck,
  'user-x': UserX,
  'graduation-cap': GraduationCap,
  'building-2': Building2,
  check: Check,
  // Item categories without a design-system icon
  smartphone: Smartphone,
  'book-open': BookOpen,
  // State components
  'triangle-alert': TriangleAlert,
  'wifi-off': WifiOff,
  'refresh-cw': RefreshCw,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
export type IconSize = keyof typeof sizes.icon;

type IconProps = {
  name: IconName;
  /** xs 14 · sm 16 · md 18 · lg 20 · xl 22 · default 24 (Design System → Icons). */
  size?: IconSize;
  color?: IconColor;
};

/** Lucide icon with the design system's 2 px stroke and colour tokens. */
export function Icon({ name, size = 'default', color = 'default' }: IconProps) {
  const LucideComponent = icons[name];
  return <LucideComponent size={sizes.icon[size]} color={colors.icon[color]} strokeWidth={2} />;
}

/** All icon names, for the gallery. */
export const iconNames = Object.keys(icons) as IconName[];

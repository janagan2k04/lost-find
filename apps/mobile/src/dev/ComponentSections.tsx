import {
  CATEGORIES,
  FACULTY_OPTIONS,
  LIMITS,
  type AdminUser,
  type Category,
  type FacultyOption,
  type Gender,
  type PendingRegistration,
} from '@lostfind/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  Avatar,
  Badge,
  BottomNav,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  CountPill,
  DateField,
  EmptyState,
  ErrorState,
  FilterChip,
  Header,
  Input,
  ItemCard,
  ItemThumbnail,
  ListRow,
  LoadingState,
  Logo,
  OfflineBanner,
  PhotoTile,
  RadioGroup,
  RegistrationCard,
  RoleBadge,
  SearchInput,
  Select,
  Tabs,
  Toggle,
  UserCard,
  thumbnailKinds,
  type ButtonVariant,
  type IconName,
  type TabKey,
} from '@/components';
import { colors, sizes, spacing } from '@/theme';
import { Example, GallerySection } from './GallerySection';

/** Gallery section 6: every component in every variant and state. */

const noop = () => {};
const variants: ButtonVariant[] = ['primary', 'outline', 'danger'];
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const sampleRegistration: PendingRegistration = {
  id: 'demo-reg',
  fullName: 'Kavindu Perera',
  registrationNo: '2024/CS/112',
  degreeProgramme: 'B.Sc. in Computer Science',
  email: '2024cs112@stu.ucsc.cmb.ac.lk',
  faculty: 'UCSC',
  facultyOther: null,
  requestedAt: hoursAgo(2),
};

const sampleUser: AdminUser = {
  id: 'demo-user',
  fullName: 'Nimal Fernando',
  email: '2023cs041@stu.ucsc.cmb.ac.lk',
  faculty: 'UCSC',
  registrationNo: '2023/CS/041',
  role: 'STUDENT',
  photoUrl: null,
};

/** Icon shown next to each category in the category Select. */
const categoryIcons: Record<Category, IconName> = {
  Wallet: 'wallet',
  Phone: 'smartphone',
  Keys: 'tag',
  Books: 'book-open',
  'ID Card': 'user',
  Bag: 'tag',
  Documents: 'file-text',
  Other: 'tag',
};

export function ButtonSection() {
  return (
    <GallerySection title="Button">
      {variants.map((variant) => (
        <Example key={variant} label={`${variant} · default / disabled / loading`}>
          <Button label="Button" variant={variant} trailingIcon="arrow-right" onPress={noop} />
          <Button
            label="Button"
            variant={variant}
            trailingIcon="arrow-right"
            onPress={noop}
            disabled
          />
          <Button label="Button" variant={variant} onPress={noop} loading />
        </Example>
      ))}
      <Example label="large (welcome screen)">
        <Button label="Sign In" size="large" trailingIcon="log-in" onPress={noop} />
        <Button label="Register" size="large" variant="outline" onPress={noop} />
      </Example>
      <Example label="small (Promote / Revoke)">
        <View style={styles.row}>
          <Button label="Promote" size="small" variant="outline" onPress={noop} />
          <Button label="Revoke" size="small" variant="danger" onPress={noop} />
        </View>
      </Example>
      <Example label="leading icon (Reject / Approve / Reveal Contact)">
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button label="Reject" variant="danger" leadingIcon="x" onPress={noop} />
          </View>
          <View style={styles.flex}>
            <Button label="Approve" leadingIcon="check" onPress={noop} />
          </View>
        </View>
        <Button label="Reveal Contact" leadingIcon="phone" onPress={noop} />
      </Example>
    </GallerySection>
  );
}

export function FormSection() {
  const [title, setTitle] = useState('Black Wallet');
  const [empty, setEmpty] = useState('');
  const [password, setPassword] = useState('secret123');
  const [description, setDescription] = useState(
    'Black wallet with cards inside. Found near the canteen cashier.',
  );
  const [gender, setGender] = useState<Gender | undefined>('MALE');
  const [faculty, setFaculty] = useState<FacultyOption | undefined>();
  const [category, setCategory] = useState<Category | undefined>('Wallet');
  const [date, setDate] = useState<string | undefined>('2026-09-28');
  const [agreed, setAgreed] = useState(false);

  return (
    <GallerySection title="Input and form fields">
      <Input
        label="Label"
        required
        icon="pencil-line"
        placeholder="Placeholder"
        value={empty}
        onChangeText={setEmpty}
      />
      <Input
        label="Item Title (filled, with counter)"
        required
        icon="pencil-line"
        value={title}
        onChangeText={setTitle}
        maxLength={LIMITS.titleMax}
        showCounter
      />
      <Input
        label="Your Contact Number (error)"
        required
        icon="phone"
        value="071 234"
        onChangeText={noop}
        error="Enter a 10-digit number starting with 0"
      />
      <Input
        label="Helper text"
        icon="phone"
        value="071 234 5678"
        onChangeText={noop}
        helper="This number will be shown to interested users."
      />
      <Input
        label="Password"
        required
        placeholder="At least 8 characters"
        value={password}
        onChangeText={setPassword}
        secure
      />
      <Input
        label="Description (multiline)"
        required
        icon="file-text"
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={LIMITS.foundDescriptionMax}
        showCounter
      />
      <Input
        label="Locked (not editable)"
        icon="lock"
        value="2024cs086@stu.ucsc.cmb.ac.lk"
        onChangeText={noop}
        editable={false}
      />
      <RadioGroup
        label="Gender"
        required
        value={gender}
        onChange={setGender}
        options={[
          { value: 'MALE', label: 'Male' },
          { value: 'FEMALE', label: 'Female' },
          { value: 'OTHER', label: 'Other' },
        ]}
      />
      <Select
        label="Faculty"
        required
        placeholder="Select your faculty"
        value={faculty}
        onChange={setFaculty}
        options={FACULTY_OPTIONS.map((f) => ({ value: f, label: f }))}
      />
      <Select
        label="Category"
        required
        icon="tag"
        value={category}
        onChange={setCategory}
        options={CATEGORIES.map((c) => ({ value: c, label: c, icon: categoryIcons[c] }))}
      />
      <DateField label="Date Found" required value={date} onChange={setDate} />
      <Checkbox checked={agreed} onChange={setAgreed}>
        I am registering as a University of Colombo student and I agree to the{' '}
        <AppText variant="body" color="link">
          Terms and Conditions
        </AppText>
        .
      </Checkbox>
    </GallerySection>
  );
}

export function DisplaySection() {
  const [photos, setPhotos] = useState<string[]>(['https://picsum.photos/seed/lostfind1/400/400']);
  const [toggleOn, setToggleOn] = useState(true);
  const [toggleOff, setToggleOff] = useState(false);
  const [tab, setTab] = useState<'found' | 'lost'>('found');

  return (
    <GallerySection title="Badge, photo tile, toggle, chips, tabs">
      <Example label="Badge">
        <View style={styles.row}>
          <Badge status="ACTIVE" />
          <Badge status="RETURNED" />
          <Badge status="FOUND" />
        </View>
      </Example>
      <Example label="PhotoTile (filled with remove, empty)">
        <View style={styles.row}>
          {Array.from({ length: LIMITS.photosMax }, (_, i) => (
            <PhotoTile
              key={i}
              uri={photos[i]}
              onRemove={() => setPhotos((p) => p.filter((_, j) => j !== i))}
              onAdd={() =>
                setPhotos((p) => [
                  ...p,
                  `https://picsum.photos/seed/lostfind${p.length + 2}/400/400`,
                ])
              }
            />
          ))}
        </View>
      </Example>
      <Example label="Toggle (on, off)">
        <View style={styles.row}>
          <Toggle value={toggleOn} onValueChange={setToggleOn} accessibilityLabel="Demo on" />
          <Toggle value={toggleOff} onValueChange={setToggleOff} accessibilityLabel="Demo off" />
        </View>
      </Example>
      <Example label="FilterChip (default, active with count)">
        <View style={styles.wrapRow}>
          <FilterChip label="Category" onPress={noop} />
          <FilterChip label="Faculty" onPress={noop} count={2} />
          <FilterChip label="Date" onPress={noop} />
          <FilterChip label="Status" onPress={noop} count={1} />
        </View>
      </Example>
      <Example label="Tabs">
        <Tabs
          items={[
            { key: 'found', label: 'Found Items' },
            { key: 'lost', label: 'Lost Items' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </Example>
      <Example label="CountPill, RoleBadge, Avatar">
        <View style={styles.rowCenter}>
          <CountPill count={12} />
          <RoleBadge label="Faculty Admin - UCSC" />
          <Avatar fullName="Nimal Fernando" />
          <Avatar fullName="Rajkumar Janagan" size="lg" />
          <Avatar
            fullName="Rajkumar Janagan"
            size="lg"
            badge={{ icon: 'pencil', onPress: noop, accessibilityLabel: 'Edit profile' }}
          />
        </View>
      </Example>
      <Example label="SearchInput">
        <SearchDemo />
      </Example>
    </GallerySection>
  );
}

function SearchDemo() {
  const [q, setQ] = useState('');
  return (
    <SearchInput
      value={q}
      onChangeText={setQ}
      placeholder="Search by name, email or registration number"
    />
  );
}

export function NavigationSection() {
  const tabs: TabKey[] = ['home', 'my-posts', 'notifications', 'profile'];
  return (
    <GallerySection title="Bottom nav, header, logo">
      {tabs.map((t) => (
        <BottomNav key={t} active={t} onPress={noop} hasUnread />
      ))}
      <Header title="Manage Users" onBack={noop} safeTop={false} />
      <Logo />
      <Logo size="welcome" />
    </GallerySection>
  );
}

export function CardSection() {
  return (
    <GallerySection title="Item thumbnail and cards">
      <Example label="ItemThumbnail (8 illustrations)">
        <View style={styles.wrapRow}>
          {thumbnailKinds.map((kind) => (
            <ItemThumbnail key={kind} kind={kind} size={sizes.avatar.lg} />
          ))}
        </View>
      </Example>
      <Example label="Categories without an illustration (placeholder)">
        <View style={styles.wrapRow}>
          {(['Phone', 'Books', 'Documents', 'Other'] as Category[]).map((c) => (
            <ItemThumbnail key={c} category={c} size={sizes.avatar.lg} />
          ))}
        </View>
      </Example>
      <Example label="ItemCard (thumbnail, photo)">
        <ItemCard
          onPress={noop}
          post={{
            type: 'FOUND',
            title: 'Black Wallet',
            status: 'ACTIVE',
            faculty: 'Arts',
            facultyOther: null,
            locationText: 'Arts canteen, near the cashier',
            itemDate: '2026-09-28',
            description: 'Lost my black wallet with cards inside near the canteen.',
            thumbnailUrl: null,
            category: 'Wallet',
          }}
        />
        <ItemCard
          onPress={noop}
          post={{
            type: 'LOST',
            title: 'Samsung Phone',
            status: 'FOUND',
            faculty: null,
            facultyOther: null,
            locationText: 'Lecture hall S104',
            itemDate: '2026-09-20',
            description: 'Blue Samsung phone with a cracked screen protector.',
            thumbnailUrl: 'https://picsum.photos/seed/lostfind7/400/400',
            category: 'Phone',
          }}
        />
      </Example>
      <Example label="RegistrationCard (faculty admin, super admin)">
        <RegistrationCard registration={sampleRegistration} onApprove={noop} onReject={noop} />
        <RegistrationCard
          registration={sampleRegistration}
          showFaculty
          onApprove={noop}
          onReject={noop}
          approving
        />
      </Example>
      <Example label="UserCard (promote, revoke)">
        <UserCard user={sampleUser} action="promote" onAction={noop} />
        <UserCard user={{ ...sampleUser, role: 'FACULTY_ADMIN' }} action="revoke" onAction={noop} />
      </Example>
      <Example label="ListRow group (profile, settings)">
        <ListRowDemo />
      </Example>
    </GallerySection>
  );
}

function ListRowDemo() {
  const [push, setPush] = useState(true);
  return (
    <>
      <Card padding="none">
        <ListRow icon="user-check" label="Pending Registrations" count={12} onPress={noop} />
      </Card>
      <Card padding="none">
        <ListRow icon="lock" label="Change Password" onPress={noop} divider />
        <ListRow icon="settings" label="Settings" onPress={noop} divider />
        <ListRow
          icon="bell"
          label="Push Notifications"
          toggle={{ value: push, onValueChange: setPush }}
          divider
        />
        <ListRow icon="info" label="Version" value="1.0.0" />
      </Card>
      <Card padding="none">
        <ListRow icon="log-out" label="Log Out" tone="danger" onPress={noop} />
      </Card>
    </>
  );
}

export function DialogAndStateSection() {
  const [dialog, setDialog] = useState<'promote' | 'reject' | null>(null);
  return (
    <GallerySection title="Dialogs and states">
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button label="Promote dialog" variant="outline" onPress={() => setDialog('promote')} />
        </View>
        <View style={styles.flex}>
          <Button label="Reject dialog" variant="danger" onPress={() => setDialog('reject')} />
        </View>
      </View>
      <ConfirmDialog
        visible={dialog === 'promote'}
        icon="shield-check"
        title="Promote to Faculty Admin?"
        message="Nimal Fernando will be able to approve registrations and remove posts in UCSC."
        confirmLabel="Promote"
        onConfirm={() => setDialog(null)}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        visible={dialog === 'reject'}
        icon="user-x"
        tone="danger"
        title="Reject this registration?"
        message="Kavindu Perera will be told by email that the request was rejected. They can register again."
        confirmLabel="Reject"
        onConfirm={() => setDialog(null)}
        onCancel={() => setDialog(null)}
      />
      <Example label="EmptyState">
        <View style={styles.stateBox}>
          <EmptyState
            icon="user-check"
            title="No pending registrations"
            message="New student requests from your faculty will appear here."
          />
        </View>
      </Example>
      <Example label="LoadingState">
        <View style={styles.stateBox}>
          <LoadingState />
        </View>
      </Example>
      <Example label="ErrorState">
        <View style={styles.stateBox}>
          <ErrorState onRetry={noop} />
        </View>
      </Example>
      <Example label="OfflineBanner">
        <OfflineBanner />
      </Example>
    </GallerySection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
  stateBox: {
    height: sizes.thumbnail * 2,
    borderWidth: sizes.hairline,
    borderStyle: 'dashed',
    borderColor: colors.border.dashed,
  },
});

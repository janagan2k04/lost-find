import type {
  AccountStatus,
  Category,
  FacultyOption,
  Gender,
  NotificationType,
  PostStatus,
  PostType,
  Role,
} from '@lostfind/shared';
import { toIsoDate } from '@/utils/format';

/**
 * Seed data for the mock API: enough to reach every screen state.
 * Dates are relative to "now", so the data always looks recent.
 */

/** A user as the mock stores it (the server's `users` row, without anything Asgardeo owns). */
export type MockUser = {
  id: string;
  fullName: string;
  gender: Gender;
  email: string;
  faculty: FacultyOption;
  facultyOther: string | null;
  degreeProgramme: string;
  registrationNo: string;
  photoUrl: string | null;
  role: Role;
  status: AccountStatus;
  pushEnabled: boolean;
  /** When the email was verified and the registration entered the approval queue. */
  requestedAt: string;
};

/** A post as the mock stores it. `contactNumber` is stored but never returned by list / get. */
export type MockPost = {
  id: string;
  type: PostType;
  ownerId: string;
  title: string;
  category: Category;
  categoryOther: string | null;
  faculty: FacultyOption | null;
  facultyOther: string | null;
  locationText: string;
  itemDate: string;
  description: string;
  contactNumber: string;
  status: PostStatus;
  photoUrls: string[];
  createdAt: string;
};

export type MockNotification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const daysAgoDate = (days: number) => toIsoDate(new Date(Date.now() - days * DAY));
const photo = (seed: number) => `https://picsum.photos/seed/lostfind${seed}/800/600`;

/** Builds a user with sensible defaults. */
function user(
  id: string,
  fullName: string,
  email: string,
  faculty: FacultyOption,
  registrationNo: string,
  extra: Partial<MockUser> = {},
): MockUser {
  return {
    id,
    fullName,
    gender: 'MALE',
    email,
    faculty,
    facultyOther: null,
    degreeProgramme: 'B.Sc. in Computer Science',
    registrationNo,
    photoUrl: null,
    role: 'STUDENT',
    status: 'APPROVED',
    pushEnabled: true,
    requestedAt: ago(90 * DAY),
    ...extra,
  };
}

/**
 * Ids of the users the dev switcher signs in as, one per role.
 * Admins are students with a normal university email (PLAN.md section 3), so both
 * admin roles sign in as Rajkumar; the switcher sets his role (see sessionUser).
 */
export const SIGNED_IN_USER_BY_ROLE: Record<Role, string> = {
  STUDENT: 'u-nimal',
  FACULTY_ADMIN: 'u-rajkumar',
  SUPER_ADMIN: 'u-rajkumar',
};

export const fixtureUsers: MockUser[] = [
  // Admins. Rajkumar is the UCSC faculty admin and, when the switcher picks it, the super admin.
  user('u-rajkumar', 'Rajkumar Janagan', '2024cs086@stu.ucsc.cmb.ac.lk', 'UCSC', '2024/CS/086', {
    role: 'FACULTY_ADMIN',
  }),
  user('u-dilani', 'Dilani Wijesinghe', '2022a0311@stu.cmb.ac.lk', 'Arts', '2022/A/0311', {
    role: 'FACULTY_ADMIN',
    gender: 'FEMALE',
    degreeProgramme: 'B.A. in English',
  }),

  // Approved students (the default student, Nimal, owns several posts)
  user('u-nimal', 'Nimal Fernando', '2023cs041@stu.ucsc.cmb.ac.lk', 'UCSC', '2023/CS/041'),
  user('u-kasun', 'Kasun Senanayake', '2023s19877@stu.cmb.ac.lk', 'Science', '2023/S/19877', {
    degreeProgramme: 'B.Sc. in Physical Science',
  }),
  user('u-ishara', 'Ishara Pathirana', '2022a0764@stu.cmb.ac.lk', 'Arts', '2022/A/0764', {
    gender: 'FEMALE',
    degreeProgramme: 'B.A. in Economics',
  }),
  user('u-fathima', 'Fathima Nusra', '2023l0158@stu.cmb.ac.lk', 'Law', '2023/L/0158', {
    gender: 'FEMALE',
    degreeProgramme: 'LL.B.',
  }),
  user('u-pasindu', 'Pasindu Dissanayake', '2024t0231@stu.cmb.ac.lk', 'Technology', '2024/T/0231', {
    degreeProgramme: 'B.Tech. in Engineering Technology',
  }),
  user('u-vithya', 'Vithya Rajendran', '2023m0412@stu.cmb.ac.lk', 'Medical', '2023/M/0412', {
    gender: 'FEMALE',
    degreeProgramme: 'MBBS',
  }),

  // Pending approval (Pending Registrations), across several faculties
  user('u-kavindu', 'Kavindu Perera', '2024cs112@stu.ucsc.cmb.ac.lk', 'UCSC', '2024/CS/112', {
    status: 'PENDING_APPROVAL',
    requestedAt: ago(2 * HOUR),
  }),
  user('u-sanduni', 'Sanduni Nanayakkara', '2024s20481@stu.cmb.ac.lk', 'Science', '2024/S/20481', {
    status: 'PENDING_APPROVAL',
    gender: 'FEMALE',
    degreeProgramme: 'B.Sc. in Physical Science',
    requestedAt: ago(3 * HOUR),
  }),
  user('u-arun', 'Arun Kumaran', '2024a1093@stu.cmb.ac.lk', 'Arts', '2024/A/1093', {
    status: 'PENDING_APPROVAL',
    degreeProgramme: 'B.A. in Economics',
    requestedAt: ago(6 * HOUR),
  }),
  user('u-tharindu', 'Tharindu Silva', '2024cs203@stu.ucsc.cmb.ac.lk', 'UCSC', '2024/CS/203', {
    status: 'PENDING_APPROVAL',
    requestedAt: ago(20 * HOUR),
  }),
  user(
    'u-hasini',
    'Hasini Wickramasinghe',
    '2024mf0312@stu.cmb.ac.lk',
    'Management and Finance',
    '2024/MF/0312',
    {
      status: 'PENDING_APPROVAL',
      gender: 'FEMALE',
      degreeProgramme: 'B.B.A. in Accounting',
      requestedAt: ago(1 * DAY),
    },
  ),
  user('u-dinithi', 'Dinithi Jayasinghe', '2024is018@stu.ucsc.cmb.ac.lk', 'UCSC', '2024/IS/018', {
    status: 'PENDING_APPROVAL',
    gender: 'FEMALE',
    degreeProgramme: 'B.Sc. in Information Systems',
    requestedAt: ago(2 * DAY),
  }),

  // Not in the approval queue: email not verified yet, and a rejected registration
  user('u-unverified', 'Saman Kumara', '2024n0099@stu.cmb.ac.lk', 'Nursing', '2024/N/0099', {
    status: 'PENDING_EMAIL',
    degreeProgramme: 'B.Sc. in Nursing',
  }),
  user('u-rejected', 'Test Account', '2024x0001@stu.cmb.ac.lk', 'Science', '2024/S/0001', {
    status: 'REJECTED',
  }),
];

/** [category, title, description, location, faculty] templates for found posts. */
const foundTemplates: [Category, string, string, string, FacultyOption][] = [
  [
    'Wallet',
    'Black Wallet',
    'Black wallet with cards inside. Found near the canteen cashier.',
    'Arts canteen, near the cashier',
    'Arts',
  ],
  [
    'Keys',
    'Keys',
    'Two keys with a black keychain found near the parking area.',
    'Science faculty car park',
    'Science',
  ],
  [
    'ID Card',
    'Student ID Card',
    'University ID card found on a bench outside the library.',
    'Main library entrance',
    'UCSC',
  ],
  [
    'Phone',
    'Samsung Phone',
    'Blue Samsung phone with a cracked screen protector.',
    'Lecture hall S104',
    'Science',
  ],
  [
    'Bag',
    'Black Backpack',
    'Black backpack with a laptop sleeve, no laptop inside.',
    'Law faculty common room',
    'Law',
  ],
  [
    'Books',
    'Calculus Textbook',
    'Stewart Calculus, 8th edition, name written inside the cover.',
    'UCSC lab 2',
    'UCSC',
  ],
  [
    'Documents',
    'Lab Report File',
    'Blue file with printed lab reports.',
    'Medical faculty lobby',
    'Medical',
  ],
  [
    'Other',
    'Umbrella',
    'Black umbrella found near the library entrance.',
    'Library entrance',
    'UCSC',
  ],
  [
    'Wallet',
    'Brown Purse',
    'Small brown purse with some coins.',
    'Nursing faculty canteen',
    'Nursing',
  ],
  [
    'Keys',
    'Bike Key',
    'Single bike key with a red tag.',
    'Technology faculty bike rack',
    'Technology',
  ],
  [
    'ID Card',
    'Library Card',
    'Library membership card.',
    'Management faculty auditorium',
    'Management and Finance',
  ],
  ['Phone', 'iPhone', 'iPhone in a clear case.', 'Arts faculty washroom corridor', 'Arts'],
  ['Bag', 'Laptop Bag', 'Grey laptop bag, empty.', 'UCSC ground floor', 'UCSC'],
];

/** Templates for lost posts (no faculty). */
const lostTemplates: [Category, string, string, string][] = [
  [
    'Wallet',
    'Black Wallet',
    'Lost my black wallet with cards inside near the canteen.',
    'Arts canteen or UCSC',
  ],
  [
    'Phone',
    'Redmi Phone',
    'Black Redmi phone, lock screen shows a cat.',
    'Between Science faculty and the gym',
  ],
  ['Keys', 'House Keys', 'Three keys on a blue ring.', 'Main library or the car park'],
  ['ID Card', 'Student ID', 'My student ID card, name Kasun Senanayake.', 'Science faculty'],
  ['Bag', 'Gym Bag', 'Small black gym bag.', 'University gym'],
  [
    'Books',
    'Lecture Notes',
    'Spiral notebook with organic chemistry notes.',
    'Science faculty lecture halls',
  ],
  ['Documents', 'Birth Certificate Copy', 'Photocopy in a plastic sleeve.', 'Exam division'],
  ['Other', 'Water Bottle', 'Blue steel water bottle with stickers.', 'UCSC lab 3'],
];

const ownersFound = [
  'u-nimal',
  'u-kasun',
  'u-ishara',
  'u-nimal',
  'u-fathima',
  'u-pasindu',
  'u-vithya',
];
// Rajkumar (the admin) owns a couple too: admins use the student features as well.
const ownersLost = ['u-kasun', 'u-nimal', 'u-ishara', 'u-fathima', 'u-nimal', 'u-rajkumar'];

function buildPosts(): MockPost[] {
  const posts: MockPost[] = [];

  // Nimal's wallet: found, Wallet, Arts, Arts canteen.
  posts.push({
    id: 'p-nimal-wallet',
    type: 'FOUND',
    ownerId: 'u-nimal',
    title: 'Black Wallet',
    category: 'Wallet',
    categoryOther: null,
    faculty: 'Arts',
    facultyOther: null,
    locationText: 'Arts canteen, near the cashier',
    itemDate: daysAgoDate(1),
    description: 'Found a black wallet in the Arts canteen near the cashier. Contains some cards.',
    contactNumber: '071 234 5678',
    status: 'ACTIVE',
    photoUrls: [photo(1), photo(2)],
    createdAt: ago(20 * HOUR),
  });

  // 24 more found posts, spread over ~2 months, every category and both statuses.
  for (let i = 0; i < 24; i++) {
    const [category, title, description, locationText, faculty] =
      foundTemplates[i % foundTemplates.length]!;
    const days = 2 + i * 2.4;
    posts.push({
      id: `p-found-${i + 1}`,
      type: 'FOUND',
      ownerId: ownersFound[i % ownersFound.length]!,
      title,
      category,
      categoryOther: category === 'Other' ? title : null,
      faculty,
      facultyOther: null,
      locationText,
      itemDate: daysAgoDate(Math.round(days)),
      description,
      contactNumber: `07${(i % 8) + 1} ${String(100 + i).padStart(3, '0')} ${String(4000 + i * 37).slice(0, 4)}`,
      status: i % 4 === 3 ? 'RETURNED' : 'ACTIVE',
      photoUrls: i % 3 === 0 ? [photo(10 + i)] : [],
      createdAt: ago((days - 0.5) * DAY),
    });
  }

  // 15 lost posts.
  for (let i = 0; i < 15; i++) {
    const [category, title, description, locationText] = lostTemplates[i % lostTemplates.length]!;
    const days = 1 + i * 3.7;
    posts.push({
      id: `p-lost-${i + 1}`,
      type: 'LOST',
      ownerId: ownersLost[i % ownersLost.length]!,
      title,
      category,
      categoryOther: category === 'Other' ? title : null,
      faculty: null,
      facultyOther: null,
      locationText,
      itemDate: daysAgoDate(Math.round(days)),
      description,
      contactNumber: `07${(i % 8) + 1} ${String(500 + i).padStart(3, '0')} ${String(6000 + i * 53).slice(0, 4)}`,
      status: i % 5 === 4 ? 'FOUND' : 'ACTIVE',
      photoUrls: i % 4 === 0 ? [photo(50 + i)] : [],
      createdAt: ago((days - 0.3) * DAY),
    });
  }
  return posts;
}

export const fixturePosts: MockPost[] = buildPosts();

/** Notifications for the three signed-in users; some read, some unread. */
export const fixtureNotifications: MockNotification[] = [
  {
    id: 'n-1',
    userId: 'u-nimal',
    type: 'ACCOUNT_APPROVED',
    title: 'Account Approved',
    body: 'Your account has been approved by your faculty admin. You can now use the Lost Find system.',
    readAt: ago(20 * HOUR),
    createdAt: ago(1 * DAY),
  },
  {
    id: 'n-2',
    userId: 'u-nimal',
    type: 'GENERAL',
    title: 'Welcome to Lost Find',
    body: 'Post found items and search for lost ones across the University of Colombo.',
    readAt: null,
    createdAt: ago(23 * HOUR),
  },
  {
    id: 'n-3',
    userId: 'u-nimal',
    type: 'GENERAL',
    title: 'Keep your posts up to date',
    body: 'Mark a post as Returned once the item is back with its owner.',
    readAt: null,
    createdAt: ago(2 * HOUR),
  },
  {
    id: 'n-4',
    userId: 'u-rajkumar',
    type: 'ROLE_PROMOTED',
    title: 'You are now a Faculty Admin',
    body: 'You can approve student registrations for UCSC.',
    readAt: null,
    createdAt: ago(5 * DAY),
  },
  {
    id: 'n-5',
    userId: 'u-rajkumar',
    type: 'ACCOUNT_APPROVED',
    title: 'Account Approved',
    body: 'Your account has been approved. You can now use the Lost Find system.',
    readAt: ago(30 * DAY),
    createdAt: ago(31 * DAY),
  },
];

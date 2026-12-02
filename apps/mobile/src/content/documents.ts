import type { DocumentSection } from '@/components';

/**
 * Text of the About, Terms and Conditions and Privacy Policy screens.
 *
 * DRAFT. The team (and the university, for
 * the legal pages) must review it before release. Change the text here, not in the screens.
 */

export const documentsUpdated = 'Draft, last updated 26 Oct 2026';

export const aboutSections: DocumentSection[] = [
  {
    heading: 'Lost Find',
    paragraphs: [
      'Lost Find is an Android lost-and-found app for the University of Colombo: students, academic staff and non-academic staff. Post an item you found on campus so its owner can get it back, or post something you lost so others can tell you if they find it.',
    ],
  },
  {
    heading: 'How it works',
    paragraphs: [
      'Register with your University of Colombo email address. After you verify the address, an admin from your faculty checks your details and approves your account. Then sign in with your email and password; you get a notification in the app when your account is approved.',
      'Browse found and lost items, filter them by category, faculty, date and status, and open a post to see its details. Tap "Reveal Contact" to see the phone number of the person who posted it.',
      'When an item is back with its owner, mark your post as Returned (found items) or Found (lost items). The Notifications tab keeps you up to date on your account and posts.',
    ],
  },
  {
    heading: 'Help',
    paragraphs: [
      'For problems with your account, contact the admin of your faculty or contact janagan2k04@gmail.com.',
    ],
  },
  {
    heading: 'Developed by',
    paragraphs: ['Rajkumar Janagan, University of Colombo School of Computing (UCSC).'],
    links: [{ label: 'github.com/janagan2k04', url: 'https://github.com/janagan2k04' }],
  },
];

export const termsSections: DocumentSection[] = [
  {
    heading: 'Who can use Lost Find',
    paragraphs: [
      'Lost Find is only for students, academic staff and non-academic staff of the University of Colombo. You must register with your own University email address and give correct details. Accounts are approved by faculty admins, who may reject a registration that does not look genuine.',
    ],
  },
  {
    heading: 'Your account',
    paragraphs: [
      'Your account is for you only. Keep your password secret and do not share your account. Passwords must be 8 to 30 characters long and contain at least one number, one uppercase letter and one lowercase letter.',
      'After several wrong passwords in a row your account is locked for a while to protect it. You can reset your password with "Forgot Password?" on the Sign In screen.',
      'For security you may be asked to sign in again from time to time, and always after you change your password.',
    ],
  },
  {
    heading: 'Your posts',
    paragraphs: [
      'Only post items that you have really found or lost. Describe them honestly, and do not include other people’s personal information in the title, description or photos.',
      'Keep your posts up to date: mark a post as Returned or Found once the item is back with its owner, and delete posts that are no longer needed.',
      'Admins may remove posts or accounts that break these terms.',
    ],
  },
  {
    heading: 'Contact numbers',
    paragraphs: [
      'The contact number you add to a post is shown to signed-in users who tap "Reveal Contact" on it. Use these numbers only to return or recover the item. Collecting numbers for any other purpose is not allowed, and reveals are logged.',
    ],
  },
  {
    heading: 'Handing items over',
    paragraphs: [
      'Lost Find helps people find each other; it does not hold items. Check that the person claiming an item is its owner, for example by asking them to describe it, and meet in a public place on campus. The University is not responsible for items exchanged through the app.',
    ],
  },
];

export const privacySections: DocumentSection[] = [
  {
    heading: 'What we store',
    paragraphs: [
      'Your full name, gender, faculty, degree programme, registration number, University email address and, if you add one, your profile photo.',
      'The posts you create: title, category, faculty, location, date, description, photos and the contact number you enter.',
      'A record of who revealed the contact number of which post, to prevent misuse.',
      'Notifications about your account and posts, shown in the app.',
    ],
  },
  {
    heading: 'Your password and sign-in',
    paragraphs: [
      'Your account’s sign-in is run by Asgardeo, an identity service from WSO2. Asgardeo keeps your email address, name and password (stored in a protected, hashed form), checks your password when you sign in, and sends the verification email and password reset codes.',
      'You type your password into the Lost Find app, which sends it straight to Asgardeo over a secure connection. Lost Find’s own servers never receive or store your password, and the app does not save it on your phone. After you sign in, the app keeps a sign-in token in your phone’s secure storage so you stay signed in; logging out deletes it.',
    ],
  },
  {
    heading: 'Where your data is kept',
    paragraphs: [
      'Your profile, posts and notifications are kept in Lost Find’s database, and photos in its photo storage, both run by cloud providers on behalf of the project. Account emails come from Asgardeo; approval and rejection emails come from Lost Find.',
    ],
  },
  {
    heading: 'Who can see what',
    paragraphs: [
      'Signed-in users can see your posts and the name and faculty of the person who posted them. Your contact number is only shown to a signed-in user who taps "Reveal Contact" on your post.',
      'Faculty admins see the registration details of people from their own faculty so they can approve them. The super admin can see all accounts.',
    ],
  },
  {
    heading: 'Your choices',
    paragraphs: [
      'You can change your name, gender and profile photo in Edit Profile, change your password in Change Password, and delete your posts at any time. To change your faculty, degree programme, registration number or email, contact your faculty admin.',
      'If your registration is rejected, your sign-in account is deleted from Asgardeo, so you can register again with the same address.',
    ],
  },
];

import type { DocumentSection } from '@/components';

/**
 * Text of the About, Terms and Conditions and Privacy Policy screens.
 *
 * DRAFT. The team (and the university, for
 * the legal pages) must review it before release. Change the text here, not in the screens.
 */

export const documentsUpdated = 'Draft, last updated 12 Oct 2026';

export const aboutSections: DocumentSection[] = [
  {
    heading: 'Lost Find',
    paragraphs: [
      'Lost Find is the lost-and-found app for students of the University of Colombo. Post an item you found on campus so its owner can get it back, or post something you lost so others can tell you if they find it.',
    ],
  },
  {
    heading: 'How it works',
    paragraphs: [
      'Register with your University of Colombo email address. After you verify the address, an admin from your faculty checks your details and approves your account.',
      'Browse found and lost items, filter them by category, faculty, date and status, and open a post to see its details. Tap "Reveal Contact" to see the phone number of the person who posted it.',
      'When an item is back with its owner, mark your post as Returned (found items) or Found (lost items).',
    ],
  },
  {
    heading: 'Help',
    paragraphs: [
      'For problems with your account, such as a wrong faculty or registration number, contact the admin of your faculty.',
    ],
  },
];

export const termsSections: DocumentSection[] = [
  {
    heading: 'Who can use Lost Find',
    paragraphs: [
      'Lost Find is only for students and staff of the University of Colombo. You must register with your own University email address and give correct details. Accounts are approved by faculty admins, who may reject a registration that does not look genuine.',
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
    ],
  },
  {
    heading: 'Your password',
    paragraphs: [
      'Sign-in is handled by Asgardeo, the university’s identity service. Lost Find never sees or stores your password.',
    ],
  },
  {
    heading: 'Who can see what',
    paragraphs: [
      'Signed-in users can see your posts and the name and faculty of the person who posted them. Your contact number is only shown to a signed-in user who taps "Reveal Contact" on your post.',
      'Faculty admins see the registration details of students from their own faculty so they can approve them. The super admin can see all accounts.',
    ],
  },
  {
    heading: 'Your choices',
    paragraphs: [
      'You can change your name, gender and profile photo in Edit Profile, and delete your posts at any time. To change your faculty, degree programme, registration number or email, contact your faculty admin.',
    ],
  },
];

# Lost-Find System

**Lost Find** is an Android lost-and-found app for the University of Colombo. When someone loses or finds an item on campus, they post it in the app, so the owner and the finder can find each other quickly, without notice boards or group chats.

## Who can use it

Lost Find is for everyone at the University of Colombo who has a university email address (ending in `.cmb.ac.lk`):

- **Students**
- **Academic staff:** lecturers, instructors and researchers
- **Non-academic staff:** administrative, technical and support staff

Every new account is checked and approved by an admin before it can use the app, so only real members of the university can see posts and contact details.

### Roles

| Role | What they can do |
|---|---|
| **User** | Post lost and found items, browse and filter posts, reveal a poster's contact number, manage their own posts |
| **Faculty admin** | Everything a user can do, plus approve or reject new registrations from their own faculty |
| **Super admin** | Everything a faculty admin can do, for every faculty, plus promote users to faculty admin and revoke that role |

## Features

- **Post a found item:** category, faculty, exact location, date found, description and at least one photo.
- **Post a lost item:** category, location, date lost, description and optional photos.
- **Browse and filter:** separate Found Items and Lost Items lists, filtered by category, faculty, date and status.
- **Item details:** photos, description, details, and who posted the item and their faculty.
- **Reveal Contact:** the poster's phone number is never shown in lists or details. It appears only when someone presses Reveal Contact, and every reveal is logged and rate-limited.
- **Manage your posts:** edit, delete, or mark as **Returned** (found items) or **Found** (lost items). A closed post can't be made active again.
- **Notifications:** account approved, role changes and general notices.
- **Profile and settings:** profile photo, change password, push notification setting, terms and privacy policy.
- **Admin tools:** pending registrations (approve or reject) and user management (promote or revoke faculty admins).

## Accounts and sign-in (Asgardeo)

Sign-in is handled by **[Asgardeo](https://wso2.com/asgardeo/)**, WSO2's hosted identity service. The app never stores or checks passwords itself.

| Asgardeo handles | Our API and database handle |
|---|---|
| Passwords (stored and hashed securely) | The `.cmb.ac.lk` email rule |
| The email verification link | Registration details (name, faculty, and so on) |
| Sign-in on Asgardeo's hosted login page (OAuth 2.0 + PKCE) | Admin approval of each new account |
| Forgot password and change password | Roles (user, faculty admin, super admin) and faculty scoping |
| Access and refresh tokens, optional MFA | Checking role and ownership on every request |

How it works:

1. **Register:** the user fills in the Register screen in the app. The API checks the details, creates the account in Asgardeo, and Asgardeo emails a verification link.
2. **Verify email:** the user clicks the link. Asgardeo won't allow sign-in until this is done.
3. **Approval:** a faculty admin (or the super admin) approves or rejects the registration.
4. **Sign in:** Sign In opens Asgardeo's login page in a browser tab. After sign-in, the tokens are kept in the phone's secure storage, and the app checks the account is approved before showing any posts.
5. **Every request:** the app sends the Asgardeo access token. The API verifies it, then applies the user's role and approval status from our database.

Self-registration on the Asgardeo page is turned off, so accounts can only be created through the app's Register screen, where the university email rule and approval step can't be skipped.

## Tech stack

| Part | Technology |
|---|---|
| Mobile app | React Native with Expo
| Identity | Asgardeo (WSO2) |
| API | Node.js + Express, deployed on Vercel |
| Database | Neon PostgreSQL |
| Photo storage | Vercel Blob (photos are resized on the phone, then uploaded directly) |

## Project structure

```
Lost-Find System/
├── apps/
│   └── mobile/      Expo React Native app
├── packages/
│   └── shared/      zod schemas, enums (faculties, categories, statuses) and types
├── UIs/             screen designs
└── docs/            project proposal
```

The Express API will be added as `apps/api/`.

## Getting started

Requirements: Node.js LTS, Android Studio (emulator or a phone with USB debugging), JDK 17.

```bash
npm install                                  # install all workspaces
cp apps/mobile/.env.example apps/mobile/.env # then set EXPO_PUBLIC_API_MODE
npm run android                              # build and install the development app
npm run mobile                               # start Metro afterwards (press "a" for Android)
```

Before committing, run:

```bash
npm run lint
npm run typecheck
npm test
```

`EXPO_PUBLIC_API_MODE=mock` runs the app on built-in sample data, so every screen works without the API.

### Build a release APK

The development app loads its code from Metro on your computer. A release APK has everything packed inside, so it runs on any Android phone without a computer.

1. **Choose the data source** in `apps/mobile/.env`. It is fixed into the APK when you build, so set it first:
   - `EXPO_PUBLIC_API_MODE=mock`: built-in sample data. Good for demos; works offline.
   - `EXPO_PUBLIC_API_MODE=http`: the real API and Asgardeo sign-in. Needs internet.

2. **Generate the Android project** (needed the first time, and after changing `app.json`, the app icon or the splash screen):

   ```bash
   cd apps/mobile
   npx expo prebuild --platform android --clean
   ```

3. **Build the APK:**

   ```bash
   cd android
   gradlew.bat assembleRelease    # Windows
   ./gradlew assembleRelease      # macOS / Linux
   ```

   The APK is created at `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`.

4. **Install it on a phone**, either way:
   - **USB:** connect the phone with USB debugging on, then run
     `adb install -r app/build/outputs/apk/release/app-release.apk` from the `android` folder.
   - **Copy the file:** send `app-release.apk` to the phone (USB, Google Drive, and so on), open it, and allow **Install unknown apps** when Android asks.

5. **Use it:** open **Lost Find** from the app drawer. No computer or Metro is needed.

This APK is signed with the default debug key, so it is for testing and demos only. Publishing on Google Play needs your own signing key (or an EAS Build).

## Status

All screens are built and running on the mock API. Next: the back-end, Neon database and Asgardeo integration.

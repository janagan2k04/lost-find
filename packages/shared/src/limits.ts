/**
 * Field limits used by both the forms (counters, validation) and the API.
 * Values follow the UI.
 */
export const LIMITS = {
  titleMax: 100, // 9.8
  foundDescriptionMax: 500, // 9.9
  lostDescriptionMax: 300, // 9.9
  locationMax: 200, // counter on the post forms
  categoryOtherMax: 50,
  facultyOtherMax: 100,
  fullNameMax: 100,
  degreeProgrammeMax: 100,
  registrationNoMax: 30,
  photosMax: 5, // 9.7
  photoMaxBytes: 3 * 1024 * 1024, // 9.7
  photoLongestSide: 1600, // resized on the phone before upload
  profilePhotoSide: 512, // 9.14
  signInCodeLength: 6, // must match the Email OTP length set in the Asgardeo console
  revealsPerHour: 20, // contact numbers one user can reveal, not counting their own posts
  pageSize: 10, // items per page in every list
} as const;

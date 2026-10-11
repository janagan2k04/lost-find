/**
 * Field limits used by both the forms (counters, validation) and the API.
 * Values follow the UI and PLAN.md section 9.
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
  photoLongestSide: 1600, // resized on the phone before upload (PLAN.md section 2)
  profilePhotoSide: 512, // 9.14
  passwordMin: 8, // must match the password policy set in the Asgardeo console
  passwordMax: 30, // Asgardeo's default maximum; confirm in the B0 spike
  pageSize: 10, // items per page in every list
} as const;

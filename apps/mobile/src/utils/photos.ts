import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { LIMITS } from '@lostfind/shared';

/**
 * Photo picking and on-device resizing (photos are resized on the phone
 * before upload, because Vercel functions reject bodies over 4.5 MB).
 *
 * Post photos: longest side 1600 px, JPEG. Profile photo: cropped square, 512 px.
 */

export type PhotoSource = 'camera' | 'library';

/** Thrown when the user refuses the camera or photo library permission. */
export class PhotoPermissionError extends Error {
  constructor(source: PhotoSource) {
    super(
      source === 'camera'
        ? 'Allow camera access in your phone settings to take a photo.'
        : 'Allow photo access in your phone settings to choose a photo.',
    );
    this.name = 'PhotoPermissionError';
  }
}

/** JPEG quality after resizing. 0.8 keeps a 1600 px photo well under the 3 MB limit. */
const JPEG_QUALITY = 0.8;

/** Scales the image so its longest side is at most `maxSide` (never upscales), and saves a JPEG. */
async function resize(asset: ImagePicker.ImagePickerAsset, maxSide: number): Promise<string> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > maxSide) {
    // Setting only one side keeps the aspect ratio.
    context.resize(asset.width >= asset.height ? { width: maxSide } : { height: maxSide });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  return saved.uri;
}

/** Asks for the permission the source needs. */
async function ensurePermission(source: PhotoSource): Promise<void> {
  const result =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!result.granted) throw new PhotoPermissionError(source);
}

/**
 * Lets the user take or choose up to `limit` post photos and returns the resized local files.
 * Returns [] if the user cancels.
 */
export async function pickPostPhotos(source: PhotoSource, limit: number): Promise<string[]> {
  if (limit <= 0) return [];
  await ensurePermission(source);
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1, // resizing below does the compression
    allowsMultipleSelection: source === 'library' && limit > 1,
    selectionLimit: limit,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return [];
  const assets = result.assets.slice(0, limit);
  return Promise.all(assets.map((a) => resize(a, LIMITS.photoLongestSide)));
}

/** Lets the user take or choose a profile photo, cropped square. Returns null if cancelled. */
export async function pickProfilePhoto(source: PhotoSource): Promise<string | null> {
  await ensurePermission(source);
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
    allowsEditing: true, // the system crop screen
    aspect: [1, 1],
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  return asset ? resize(asset, LIMITS.profilePhotoSide) : null;
}

/** A photo already uploaded (http/https URL) rather than a file picked on this phone. */
export function isRemote(uri: string): boolean {
  return /^https?:\/\//.test(uri);
}

import type { ImagePickerAsset } from 'expo-image-picker';
import { PermissionsAndroid, Platform } from 'react-native';
import { readPhotoMetadata } from './photo-metadata';

type PhotoMetadata = ReturnType<typeof readPhotoMetadata> & {
  locationIssue?: 'original-missing' | 'original-ambiguous' | 'original-read-failed' | 'gps-unavailable';
};

async function findOriginalPhoto(asset: ImagePickerAsset): Promise<string | null> {
  if (!asset.fileName || !asset.width || !asset.height) return null;
  const { Query, AssetField, MediaType } = await import('expo-media-library');
  const dimensions = [...new Set([asset.width, asset.height])];
  let match: string | null = null;
  // Read lightweight metadata, not EXIF for the entire library. Never choose between duplicates.
  for (let offset = 0; offset < 5000; offset += 100) {
    const entries = await new Query()
      .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
      .within(AssetField.WIDTH, dimensions)
      .within(AssetField.HEIGHT, dimensions)
      .limit(100).offset(offset).exeForMetadata();
    for (const entry of entries) {
      if (entry.filename !== asset.fileName) continue;
      if (!((entry.width === asset.width && entry.height === asset.height) ||
            (entry.width === asset.height && entry.height === asset.width))) continue;
      const id = entry.id.match(/^content:\/\/media\/[^/]+\/images\/media\/(\d+)$/)?.[1];
      if (!id) continue;
      if (match && match !== id) throw new Error('ambiguous-original');
      match = id;
    }
    if (entries.length < 100) return match;
  }
  return null;
}

export async function requestPhotoMetadataAccess() {
  if (Platform.OS !== 'android') return true;
  try {
    const library = await import('expo-media-library/legacy');
    const permission = await library.requestPermissionsAsync(false, ['photo']);
    if (!permission.granted) return false;
    return Number(Platform.Version) < 29 || await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_MEDIA_LOCATION,
    );
  } catch {
    return false;
  }
}

export async function readSelectedPhotoMetadata(
  asset: ImagePickerAsset,
  canReadLocation: boolean,
): Promise<PhotoMetadata> {
  const metadata = readPhotoMetadata(asset.exif);
  if (Platform.OS !== 'android' || metadata.gps || !canReadLocation) {
    return metadata;
  }
  try {
    // Read the original MediaStore asset instead of the picker copy with GPS removed.
    const library = await import('expo-media-library/legacy');
    const id = asset.assetId?.match(/^\d+$/)?.[0] ||
      asset.assetId?.match(/^content:\/\/media\/[^/]+\/images\/media\/(\d+)$/)?.[1] ||
      await findOriginalPhoto(asset);
    if (!id) return { ...metadata, locationIssue: 'original-missing' };
    const original = await library.getAssetInfoAsync(id);
    const resolved = readPhotoMetadata({
      ...original.exif,
      ...(original.location && {
        GPSLatitude: original.location.latitude,
        GPSLongitude: original.location.longitude,
      }),
    });
    return {
      time: metadata.time || resolved.time,
      gps: resolved.gps,
      locationIssue: resolved.gps ? undefined : 'gps-unavailable',
    };
  } catch (error) {
    return {
      ...metadata,
      locationIssue: error instanceof Error && error.message === 'ambiguous-original'
        ? 'original-ambiguous'
        : 'original-read-failed',
    };
  }
}

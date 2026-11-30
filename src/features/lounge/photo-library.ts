import type { ImagePickerAsset } from 'expo-image-picker';
import { PermissionsAndroid, Platform } from 'react-native';
import { readPhotoMetadata } from './photo-metadata';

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
) {
  const metadata = readPhotoMetadata(asset.exif);
  if (Platform.OS !== 'android' || metadata.gps || !canReadLocation || !asset.assetId) {
    return metadata;
  }
  try {
    // Read the original MediaStore asset instead of the picker copy with GPS removed.
    const library = await import('expo-media-library/legacy');
    const original = await library.getAssetInfoAsync(asset.assetId);
    const resolved = readPhotoMetadata({
      ...original.exif,
      ...(original.location && {
        GPSLatitude: original.location.latitude,
        GPSLongitude: original.location.longitude,
      }),
    });
    return { time: metadata.time || resolved.time, gps: resolved.gps };
  } catch {
    return metadata;
  }
}

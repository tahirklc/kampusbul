import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import type { PickedImage } from '../types/item';

export interface CapturedLocation {
  latitude: number;
  longitude: number;
  label: string;
}

export async function capturePhotoWithCamera(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Kamera izni verilmedi. Telefon ayarlarından kamera iznini açabilirsiniz.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
    base64: true,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  const asset = result.assets[0];
  if (!asset.base64) {
    throw new Error('Çekilen fotoğraf işlenemedi. Lütfen tekrar deneyin.');
  }

  return {
    uri: asset.uri,
    base64: asset.base64,
    mimeType: asset.mimeType ?? 'image/jpeg',
  };
}

export async function pickPhotoFromGallery(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Galeri izni verilmedi. Telefon ayarlarından fotoğraf erişimini açabilirsiniz.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
    base64: true,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  const asset = result.assets[0];
  if (!asset.base64) {
    throw new Error('Seçilen görsel okunamadı. Lütfen farklı bir görsel deneyin.');
  }

  return {
    uri: asset.uri,
    base64: asset.base64,
    mimeType: asset.mimeType ?? 'image/jpeg',
  };
}

export async function reverseGeocodeCoords(
  latitude: number,
  longitude: number
): Promise<string> {
  const fallback = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (places.length > 0) {
      const place = places[0];
      const parts = [
        place.name,
        place.street,
        place.district,
        place.subregion || place.city,
      ].filter((part, idx, arr): part is string => Boolean(part) && arr.indexOf(part) === idx);

      if (parts.length > 0) {
        return parts.slice(0, 3).join(', ');
      }
    }
  } catch {
    // Reverse geocode may fail offline or without Google Play geocoder; fallback to coordinates
  }

  return fallback;
}

export async function fetchCurrentCoordinates(): Promise<{
  latitude: number;
  longitude: number;
}> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Konum izni verilmedi. GPS konumunu kullanmak için izin vermeniz gerekiyor.');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

export async function fetchDeviceLocation(): Promise<CapturedLocation> {
  const { latitude, longitude } = await fetchCurrentCoordinates();
  const label = await reverseGeocodeCoords(latitude, longitude);

  return {
    latitude,
    longitude,
    label,
  };
}

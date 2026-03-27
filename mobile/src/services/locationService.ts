import * as Location from 'expo-location';
import { useDetectionStore } from '../store/useDetectionStore';

let locationSubscription: any = null;

export const requestLocationPermissions = async () => {
  const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
  return fgStatus === 'granted';
};

export const startBackgroundLocation = async () => {
  const hasPermissions = await requestLocationPermissions();
  if (!hasPermissions) {
    console.warn('Foreground Location permissions not granted');
    return;
  }

  // Fallback to purely foreground tracking for Expo Go feasibility
  if (!locationSubscription) {
    locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 10,
      },
      (location) => {
        useDetectionStore.getState().setLocation(
          location.coords.latitude,
          location.coords.longitude,
          location.coords.accuracy || 0
        );
      }
    );
    console.log('Foreground location tracking started!');
  }
};

export const stopBackgroundLocation = async () => {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }
};

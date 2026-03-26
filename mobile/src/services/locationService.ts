import * as Location from 'expo-location';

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
        // Location successfully polled in foreground!
        // console.log("Foreground Location Polled:", location.coords);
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

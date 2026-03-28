import { Accelerometer } from 'expo-sensors';
import { useDetectionStore } from '../store/useDetectionStore';

// Roughly > 4G of force indicates a severe impact
const CRASH_G_FORCE_THRESHOLD = 4.0;
let subscription: any = null;

export const startDetectionEngine = () => {
  if (subscription) return;

  // Check 10 times a second
  Accelerometer.setUpdateInterval(100);

  subscription = Accelerometer.addListener(({ x, y, z }) => {
    // Calculate total G-Force vector magnitude
    const gForce = Math.sqrt(x * x + y * y + z * z);

    if (gForce > CRASH_G_FORCE_THRESHOLD) {
      const currentState = useDetectionStore.getState().state;
      if (currentState === 'STANDBY') {
        const roundedG = parseFloat(gForce.toFixed(2));
        console.log(`[Haven] CRASH DETECTED! G-Force: ${roundedG}G`);
        useDetectionStore.getState().setGForce(roundedG);
        useDetectionStore.getState().setState('COUNTDOWN');
      }
    }
  });
};

export const stopDetectionEngine = () => {
  if (subscription) {
    subscription.remove();
    subscription = null;
  }
};

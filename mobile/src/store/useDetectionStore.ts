import { create } from 'zustand';

type DetectionState = 'STANDBY' | 'CRASH_DETECTED' | 'COUNTDOWN' | 'DISPATCHED';

interface DetectionStore {
  state: DetectionState;
  countdown: number;
  lastLocation: { lat: number; lng: number; accuracy: number } | null;
  setState: (newState: DetectionState) => void;
  setCountdown: (time: number) => void;
  setLocation: (lat: number, lng: number, accuracy: number) => void;
  reset: () => void;
}

export const useDetectionStore = create<DetectionStore>((set) => ({
  state: 'STANDBY',
  countdown: 10,
  lastLocation: null,
  setState: (newState) => set({ state: newState }),
  setCountdown: (time) => set({ countdown: time }),
  setLocation: (lat, lng, accuracy) => set({ lastLocation: { lat, lng, accuracy } }),
  reset: () => set({ state: 'STANDBY', countdown: 10 })
}));

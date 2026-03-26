import { create } from 'zustand';

type DetectionState = 'STANDBY' | 'CRASH_DETECTED' | 'COUNTDOWN' | 'DISPATCHED';

interface DetectionStore {
  state: DetectionState;
  countdown: number;
  setState: (newState: DetectionState) => void;
  setCountdown: (time: number) => void;
  reset: () => void;
}

export const useDetectionStore = create<DetectionStore>((set) => ({
  state: 'STANDBY',
  countdown: 10,
  setState: (newState) => set({ state: newState }),
  setCountdown: (time) => set({ countdown: time }),
  reset: () => set({ state: 'STANDBY', countdown: 10 })
}));

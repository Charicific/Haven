import { create } from 'zustand';

type DetectionState = 'STANDBY' | 'CRASH_DETECTED' | 'COUNTDOWN' | 'UPLOADING' | 'DISPATCHED';

interface DetectionStore {
  state: DetectionState;
  countdown: number;
  lastLocation: { lat: number; lng: number; accuracy: number } | null;
  gForce: number;
  clips: { pre1: string | null; pre2: string | null; post: string | null; trimOffset: number };
  setState: (newState: DetectionState) => void;
  setCountdown: (time: number) => void;
  setLocation: (lat: number, lng: number, accuracy: number) => void;
  setGForce: (g: number) => void;
  setClips: (pre1: string | null, pre2: string | null, post: string | null, trimOffset: number) => void;
  reset: () => void;
}

export const useDetectionStore = create<DetectionStore>((set) => ({
  state: 'STANDBY',
  countdown: 15,
  lastLocation: null,
  gForce: 0,
  clips: { pre1: null, pre2: null, post: null, trimOffset: 0 },
  setState: (newState) => set({ state: newState }),
  setCountdown: (time) => set({ countdown: time }),
  setLocation: (lat, lng, accuracy) => set({ lastLocation: { lat, lng, accuracy } }),
  setGForce: (g) => set({ gForce: g }),
  setClips: (pre1, pre2, post, trimOffset) => set({ clips: { pre1, pre2, post, trimOffset } }),
  reset: () => set({ state: 'STANDBY', countdown: 15, gForce: 0, clips: { pre1: null, pre2: null, post: null, trimOffset: 0 } })
}));

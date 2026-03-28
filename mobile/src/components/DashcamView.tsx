import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { useDetectionStore } from '../store/useDetectionStore';

export default function DashcamView() {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  
  const cameraRef = useRef<any>(null);
  
  // State for rolling buffers
  const [previousClip, setPreviousClip] = useState<string | null>(null);
  const previousClipRef = useRef<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const recordingTaskRef = useRef<'IDLE' | 'LOOP' | 'POST_IMPACT'>('IDLE');
  const chunkStartTimeRef = useRef<number>(0);
  const trimOffsetRef = useRef<number>(0);

  // Zustand Store
  const { state, setClips } = useDetectionStore();

  useEffect(() => {
    previousClipRef.current = previousClip;
  }, [previousClip]);

  useEffect(() => {
    if (!camPermission?.granted) requestCamPermission();
    if (!micPermission?.granted) requestMicPermission();
  }, [camPermission, micPermission]);

  // Main Recording Loop Buffer
  const startRecordingLoop = async () => {
    if (!cameraRef.current) return;
    
    setIsRecording(true);
    try {
      const currentTask = recordingTaskRef.current;
      if (currentTask === 'LOOP') {
        chunkStartTimeRef.current = Date.now();
        
        let chunkTimeout: NodeJS.Timeout;
        const videoPromise = cameraRef.current.recordAsync(); // Infinite maxDuration!
        
        // Manual 15s truncation timer to bypass strict Android maxDuration blocking bugs
        chunkTimeout = setTimeout(() => {
          if (recordingTaskRef.current === 'LOOP' && cameraRef.current) {
             cameraRef.current.stopRecording();
          }
        }, 15000);
        
        const video = await videoPromise;
        clearTimeout(chunkTimeout);
        
        // Check the ref again because it might have mutated during the explicit await
        const nextTask = recordingTaskRef.current;
        
        if (nextTask === 'POST_IMPACT') {
          // This clip was interrupted specifically by the crash manually via state
          const pre2 = video?.uri || null;
          console.log("[Dashcam] Captured interrupted pre-impact clip (pre2)");
          
          // Instantly start the final 15s post-impact clip strictly manually
          const postVideoPromise = cameraRef.current.recordAsync();
          const postTimeout = setTimeout(() => {
            if (cameraRef.current) cameraRef.current.stopRecording();
          }, 15000);
          
          const postVideo = await postVideoPromise;
          clearTimeout(postTimeout);
          
          console.log("[Dashcam] Captured perfect 15s post-impact clip");
          
          // Save everything to Zustand mapping natively
          setClips(previousClipRef.current, pre2, postVideo?.uri || 'FAILED', trimOffsetRef.current);
          recordingTaskRef.current = 'IDLE';
          return;
        } else if (nextTask === 'LOOP') {
          // Finished 15s naturally. Loop!
          setPreviousClip(video?.uri || null);
          console.log("Dashcam buffered 15s clip. Rolling loop...");
          startRecordingLoop();
        }
      }
    } catch (e) {
      console.error("Camera recording error:", e);
      setIsRecording(false);
    }
  };

  useEffect(() => {
    if (state === 'STANDBY' && camPermission?.granted && micPermission?.granted) {
      if (recordingTaskRef.current !== 'LOOP') {
        recordingTaskRef.current = 'LOOP';
        setTimeout(() => startRecordingLoop(), 1000);
      }
    } 
    else if (state === 'COUNTDOWN') {
      console.log("Crash Detected! Slicing chunk and commanding post-impact clip...");
      if (recordingTaskRef.current === 'LOOP') {
        const elapsedMs = Date.now() - chunkStartTimeRef.current;
        trimOffsetRef.current = elapsedMs / 1000; 
        recordingTaskRef.current = 'POST_IMPACT'; // Transitions state machine to catch the sliced chunk
        
        if (cameraRef.current) {
          cameraRef.current.stopRecording(); // Slices the current clip instantly
        }
      }
    }
  }, [state, camPermission, micPermission]);

  // Dedicated unmount cleanup
  useEffect(() => {
    return () => {
      recordingTaskRef.current = 'IDLE';
      if (cameraRef.current && isRecording) {
        cameraRef.current.stopRecording();
      }
    };
  }, []);

  if (!camPermission || !micPermission) {
    return <View className="h-48 bg-black items-center justify-center"><Text className="text-white">Requesting Permissions...</Text></View>;
  }
  if (!camPermission.granted || !micPermission.granted) {
    return <View className="h-48 bg-black items-center justify-center"><Text className="text-white">Camera/Mic Permission Required</Text></View>;
  }

  return (
    <View style={styles.container}>
      <CameraView 
        ref={cameraRef}
        style={styles.camera} 
        mode="video"
        zoom={0}
      >
        <View className="absolute top-2 right-2 bg-red-600 px-2 py-1 rounded-full">
          <Text className="text-white font-bold text-xs">{isRecording ? "REC" : "WAIT"}</Text>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 180,
    marginVertical: 16,
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
});

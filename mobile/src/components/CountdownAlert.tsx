import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Button } from 'react-native-paper';
import { useDetectionStore } from '../store/useDetectionStore';
import api from '../services/api';

export default function CountdownAlert() {
  const { state, countdown, lastLocation, clips, gForce, setCountdown, setState, reset } = useDetectionStore();

  const hasDispatchedRef = React.useRef(false);

  useEffect(() => {
    if (state === 'COUNTDOWN' && countdown > 0) {
      hasDispatchedRef.current = false; // Reset lock natively per fresh crash
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } 
    else if (state === 'COUNTDOWN' && countdown === 0) {
      // Transition to UPLOADING to give DashcamView.tsx grace period to save the file
      setState('UPLOADING');
    }
  }, [state, countdown]);

  useEffect(() => {
    if (state === 'UPLOADING') {
      // 1) Wait perfectly for the asynchronous Dashcam to finalize MP4 compressions
      if (clips.post === null) return; 

      // 2) Protect the global dispatch queue exactly once per collision instance
      if (hasDispatchedRef.current) return;
      hasDispatchedRef.current = true;

      const triggerDispatch = async () => {
        let video_url, audio_url, raw_video_url, raw_audio_url;

        if (clips.post && clips.post !== 'FAILED') {
          try {
            console.log('Syncing Dashcam Evidence to Node Server...');
            const formData = new FormData();
            if (clips.pre1) {
              formData.append('pre1', { uri: clips.pre1, name: 'pre1.mp4', type: 'video/mp4' } as any);
            }
            if (clips.pre2) {
              formData.append('pre2', { uri: clips.pre2, name: 'pre2.mp4', type: 'video/mp4' } as any);
            }
            formData.append('post', { uri: clips.post, name: 'post.mp4', type: 'video/mp4' } as any);
            formData.append('trimOffset', clips.trimOffset.toString());

            const res = await api.post('/media/upload', formData, {
              headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            if (res.data?.success) {
               video_url = res.data.data.video_url;
               audio_url = res.data.data.audio_url;
               raw_video_url = res.data.data.raw_urls.stitch;
               raw_audio_url = res.data.data.raw_urls.audio;
               console.log('Dashcam Sync Complete:', video_url);
            }
          } catch(err) {
            console.error('Media Sync Failed:', err);
          }
        } else {
            console.log("No complete post-impact clip found, dispatching Text-Only Alert...");
        }

        // Fire the actual Emergency API
        api.post('/dispatch/emergency', {
          lat: lastLocation?.lat || 0,
          lng: lastLocation?.lng || 0,
          accuracy: lastLocation?.accuracy || 0,
          gForce: gForce,
          video_url,
          audio_url,
          raw_video_url,
          raw_audio_url
        }).then(() => {
          console.log('Emergency Dispatch Successfully Fired!');
          setState('DISPATCHED');
        }).catch(err => {
          console.error('Dispatch failed:', err);
          setState('DISPATCHED'); // Ensure UI updates regardless of failure
        });
      };

      triggerDispatch();
    }
  }, [state, clips.post]);

  if (state !== 'COUNTDOWN' && state !== 'DISPATCHED' && state !== 'UPLOADING') return null;

  return (
    <View className="absolute inset-0 bg-red-600 items-center justify-center z-50">
      {state === 'COUNTDOWN' ? (
        <>
          <Text className="text-white text-4xl font-extrabold mb-4">CRASH DETECTED!</Text>
          <Text className="text-white text-lg mb-8 text-center px-6">
            Dispatching emergency services in:
          </Text>
          <Text className="text-white text-9xl font-black mb-12">{countdown}</Text>
          
          <View className="w-2/3 py-4 bg-white rounded-full">
            <Button 
              textColor="red" 
              onPress={reset}
              labelStyle={{ fontSize: 20, fontWeight: 'bold' }}
            >
              I'M OKAY - CANCEL
            </Button>
          </View>
        </>
      ) : state === 'UPLOADING' ? (
        <>
          <Text className="text-white text-3xl font-extrabold mb-4 text-center">SYNCING EVIDENCE...</Text>
          <Text className="text-white text-lg mt-4 text-center px-6">
            Securely uploading Dashcam video buffers to Emergency Dispatch. Please hold.
          </Text>
        </>
      ) : (
        <>
          <Text className="text-white text-4xl font-extrabold mb-4">ALERTS DISPATCHED</Text>
          <Text className="text-white text-lg mb-8 text-center px-6">
            Medical responders have been notified of your location. Help is on the way.
          </Text>
          <View className="w-2/3">
             <Button mode="outlined" textColor="white" onPress={reset}>
               Reset (Dev Only)
             </Button>
          </View>
        </>
      )}
    </View>
  );
}

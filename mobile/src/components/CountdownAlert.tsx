import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Button } from 'react-native-paper';
import { useDetectionStore } from '../store/useDetectionStore';

export default function CountdownAlert() {
  const { state, countdown, setCountdown, setState, reset } = useDetectionStore();

  useEffect(() => {
    if (state === 'COUNTDOWN' && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (state === 'COUNTDOWN' && countdown === 0) {
      setState('DISPATCHED');
    }
  }, [state, countdown]);

  if (state !== 'COUNTDOWN' && state !== 'DISPATCHED') return null;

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

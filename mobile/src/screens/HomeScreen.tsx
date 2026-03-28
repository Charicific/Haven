/// <reference types="nativewind/types" />
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { startDetectionEngine, stopDetectionEngine } from '../services/detectionEngine';
import { startBackgroundLocation, stopBackgroundLocation } from '../services/locationService';
import CountdownAlert from '../components/CountdownAlert';
import DashcamView from '../components/DashcamView';

export default function HomeScreen() {
  const navigation = useNavigation<any>();

  useEffect(() => {
    startBackgroundLocation();
    startDetectionEngine();
    return () => {
      stopDetectionEngine();
      stopBackgroundLocation();
    };
  }, []);

  return (
    <View className="flex-1 bg-gray-50">
      <CountdownAlert />
      <View className="flex-1 items-center justify-center p-4">
        <DashcamView />
        <View className="w-32 h-32 rounded-full bg-green-100 items-center justify-center mb-8 mt-4">
          <Text className="text-green-700 font-bold text-lg">PROTECTED</Text>
        </View>
        <Text className="text-2xl font-bold text-gray-900 mb-4">
          Haven Dashcam Active
        </Text>
        <Text className="text-gray-500 mb-8 text-center px-12">
          Background location and crash sensors are monitoring your trip safely.
        </Text>

        <Button 
          mode="outlined" 
          className="mt-8" 
          onPress={() => navigation.navigate('Contacts')}
        >
          Manage Emergency Contacts
        </Button>
      </View>
    </View>
  );
}

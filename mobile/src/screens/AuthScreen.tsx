/// <reference types="nativewind/types" />
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { useAuth } from '../hooks/useAuth';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isRegisteringFlow, setIsRegisteringFlow] = useState(false);
  const { login, register, error } = useAuth();

  return (
    <View className="flex-1 justify-center px-6 bg-white">
      <Text className="text-3xl font-extrabold text-center text-blue-600 mb-8">
        Welcome to Haven
      </Text>

      <View className="mb-4 bg-gray-50">
        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
        />
      </View>
      
      <View className="mb-4 bg-gray-50">
        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          mode="outlined"
        />
      </View>

      {isRegisteringFlow && (
        <View className="mb-8 bg-gray-50">
          <TextInput
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            mode="outlined"
          />
        </View>
      )}

      {error ? <Text className="text-red-500 mb-4 text-center">{error}</Text> : null}
      
      <View className="py-2">
        {isRegisteringFlow ? (
          <Button mode="contained" onPress={() => register(email, password, fullName)}>
            Create Account
          </Button>
        ) : (
          <Button mode="contained" onPress={() => login(email, password)}>
            Log In
          </Button>
        )}
      </View>

      <View className="py-2">
        <Button mode="text" onPress={() => setIsRegisteringFlow(!isRegisteringFlow)}>
          {isRegisteringFlow ? "Already have an account? Log In" : "Don't have an account? Sign Up"}
        </Button>
      </View>
    </View>
  );
}

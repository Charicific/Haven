import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { TextInput, Button, IconButton, MD3Colors } from 'react-native-paper';
import api from '../services/api';

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  relationship: string;
}

export default function ContactsScreen() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts');
      setContacts(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addContact = async () => {
    if (!name || (!email)) return;
    try {
      setLoading(true);
      await api.post('/contacts', { name, email, relationship: 'Family' });
      setName('');
      setEmail('');
      fetchContacts();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const deleteContact = async (id: string) => {
    try {
      setLoading(true);
      await api.delete(`/contacts/${id}`);
      fetchContacts();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  return (
    <View className="flex-1 bg-white p-6">
      <Text className="text-2xl font-bold text-gray-800 mb-6">Emergency Contacts</Text>
      
      <View className="mb-8">
        <TextInput label="Contact Name" value={name} onChangeText={setName} mode="outlined" className="mb-3" />
        <TextInput label="Email Address" value={email} onChangeText={setEmail} mode="outlined" className="mb-4" keyboardType="email-address" autoCapitalize="none" />
        <Button mode="contained" onPress={addContact}>Add Contact</Button>
      </View>

      <Text className="text-lg font-semibold text-gray-600 mb-4">Your Contacts</Text>
      
      {loading && contacts.length === 0 ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={item => item.id}
          ListEmptyComponent={<Text className="text-gray-500 text-center">No contacts added yet.</Text>}
          renderItem={({ item }) => (
            <View className="flex-row items-center justify-between border-b border-gray-200 py-3">
              <View>
                <Text className="font-bold text-gray-800 text-lg">{item.name}</Text>
                <Text className="text-gray-500">{item.email}</Text>
              </View>
              <IconButton
                icon="delete"
                iconColor={MD3Colors.error50}
                size={24}
                onPress={() => deleteContact(item.id)}
              />
            </View>
          )}
        />
      )}
    </View>
  );
}

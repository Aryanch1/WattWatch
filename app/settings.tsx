import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Field, GhostButton, GlassCard, PrimaryButton, Screen, SectionTitle, SolarCard } from '@/components/ui';
import { appName, appVersion, firebaseConfigured } from '@/lib/config';
import { firebaseStatusMessage } from '@/lib/firebase';
import { useApp } from '@/lib/store';
import { palette, type } from '@/lib/theme';
import { DISCLAIMER } from '@/lib/types';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, guest, updateDisplayName, setAvatarData, sendPasswordReset, signOut, history, appliances, actions, clearHistory, clearDemo, loadDemo, demoActive } = useApp();
  const [name, setName] = useState(user?.name ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveProfile = async () => {
    setError(null); setMessage(null);
    try {
      if (name.trim() && name.trim() !== user?.name) await updateDisplayName(name.trim());
      setMessage('Saved. Your profile above is updated.');
    } catch { setError('Could not save. Try again.'); }
  };
  const pickPhoto = async () => {
    if (!user) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (result.canceled || !result.assets[0]) return;
    const resized = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 256 } }], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true });
    if (resized.base64) { await setAvatarData('data:image/jpeg;base64,' + resized.base64); setMessage('Profile picture updated. See it above.'); }
  };
  const resetPassword = async () => {
    setError(null); setMessage(null);
    try { await sendPasswordReset(); setMessage('Password reset email sent. Check your inbox.'); }
    catch { setError('Could not send the reset email. Try again.'); }
  };

  return (
    <Screen eyebrow="WATTWATCH · PROFILE" title="Your profile" sub="Account, demo data, history, and help in one place.">
      {user ? (
        <GlassCard>
          <Text style={type.subtitle}>Your profile</Text>
          {user.photo ? <Image source={{ uri: user.photo }} style={styles.avatar} /> : null}
          <Text style={styles.body}>Signed in as {user.email ?? 'your account'}</Text>
          <Text style={styles.body}>Sign in method: {user.provider === 'google.com' ? 'Google' : user.provider === 'password' ? 'Email and password' : user.provider ?? 'Account'}</Text>
          <Field label="Display name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
          <PrimaryButton label="Save profile" onPress={() => void saveProfile()} />
          <GhostButton label="Change profile picture" onPress={() => void pickPhoto()} />
          {user.provider === 'password' ? <GhostButton label="Send password reset email" onPress={() => void resetPassword()} /> : null}
          <GhostButton label="Sign out" onPress={() => { void signOut(); }} />
        </GlassCard>
      ) : (
        <GlassCard>
          <Text style={type.subtitle}>{guest ? 'You are browsing as a guest' : 'Your account'}</Text>
          <Text style={styles.body}>{firebaseConfigured ? 'Sign in to sync your appliances across devices.' : firebaseStatusMessage()}</Text>
          <PrimaryButton label="Go to sign in" onPress={() => router.replace('/welcome')} />
        </GlassCard>
      )}
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <SectionTitle>Your data</SectionTitle>
      <SolarCard>
        <Text style={styles.body}>
          {appliances.length} appliance{appliances.length === 1 ? '' : 's'} logged, {actions.length} savings actions, {history.length} history entries.
          Guest mode lasts for this visit only; signed in users stay signed in.
        </Text>
        {demoActive
          ? <GhostButton label="Remove demo appliances" onPress={clearDemo} />
          : <GhostButton label="Bring back demo appliances" onPress={loadDemo} />}
        <GhostButton label="View history" onPress={() => router.push('/history')} />
        <GhostButton label="Clear history" onPress={clearHistory} />
      </SolarCard>

      <SectionTitle>Help</SectionTitle>
      <SolarCard>
        <Text style={styles.body}>How the math works, where to find watts and your rate, and what phantom load means.</Text>
        <GhostButton label="Open help" onPress={() => router.push('/help')} />
      </SolarCard>

      <View style={styles.about}>
        <Text style={styles.caption}>{appName} version {appVersion}</Text>
        <Text style={styles.caption}>{DISCLAIMER}</Text>
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  avatar: { width: 84, height: 84, borderRadius: 42 },
  body: { ...type.body, color: palette.body, marginTop: 6 },
  message: { ...type.bodyStrong, color: palette.ok, marginTop: 12 },
  error: { ...type.bodyStrong, color: palette.error, marginTop: 12 },
  about: { gap: 8, alignItems: 'center', paddingVertical: 12 },
  caption: { ...type.caption, color: palette.inkLight, textAlign: 'center', lineHeight: 18 },
});

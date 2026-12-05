import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { colors, radius } from '../theme';
import { useApp } from '../hooks/AppContext';
import { useRootNav } from '../hooks/useRootNav';
import { config } from '../services/config';

const FAQ = [
  { q: 'Is my order real?', a: 'Checkout is currently in preview — no payment is taken and nothing is shipped yet.' },
  { q: 'Where is my data stored?', a: 'Cart, bookmarks, favorites and your business are stored on this device only.' },
  { q: 'Are the stories verified?', a: 'Stories, events and places come from CodeHills content. More verified content is added regularly.' },
];

/** Answers to common questions, and a way to clear the data saved on this device. */
export default function HelpScreen() {
  const { clearLocalData } = useApp();
  const navigation = useRootNav();

  const reset = () =>
    Alert.alert('Clear local data', 'This clears your cart, orders, bookmarks, favorites and business from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await clearLocalData();
          navigation.reset({ index: 0, routes: [{ name: 'Landing' }] });
        },
      },
    ]);

  return (
    <Screen padBottom>
      <ScreenHeader title="Help" showBack />
      <ScrollView contentContainerStyle={styles.scroll}>
        {FAQ.map((f) => (
          <View key={f.q} style={styles.card}>
            <AppText variant="subheading">{f.q}</AppText>
            <AppText variant="small" color={colors.muted} style={{ marginTop: 4 }}>
              {f.a}
            </AppText>
          </View>
        ))}
        <AppText variant="small" color={colors.muted} style={{ marginVertical: 12 }}>
          Contact us at {config.contentWebsite} for support.
        </AppText>
        <Button title="Clear local data" variant="secondary" icon="refresh-outline" onPress={reset} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginBottom: 10 },
});

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppText } from '../components/AppText';
import { colors, radius } from '../theme';
import { useApp } from '../hooks/AppContext';
import { useToast } from '../hooks/ToastContext';
import type { LanguageCode } from '../types';

const LANGUAGES: { code: LanguageCode; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'rw', name: 'Kinyarwanda' },
  { code: 'fr', name: 'Français' },
];

/** Stores the preferred language. The app text is English only until reviewed translations are added. */
export default function LanguageScreen() {
  const { data, setLanguage } = useApp();
  const toast = useToast();

  return (
    <Screen padBottom>
      <ScreenHeader title="Language" showBack />
      <View style={styles.pad}>
        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={20} color={colors.caramel} />
          <AppText variant="small" style={{ flex: 1, marginLeft: 10 }}>
            CodeHills is in English for now. Kinyarwanda and French are being prepared; choose one and we will switch
            when it is ready.
          </AppText>
        </View>
        {LANGUAGES.map((l) => {
          const active = data.preferences.language === l.code;
          return (
            <Pressable
              key={l.code}
              onPress={() => {
                setLanguage(l.code);
                toast(l.code === 'en' ? 'English selected' : `${l.name} saved. We will switch when it is ready.`);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={[styles.row, active && styles.active]}
            >
              <AppText variant="subheading" style={{ flex: 1 }}>
                {l.name}
              </AppText>
              {active && <Ionicons name="checkmark-circle" size={22} color={colors.chocolate} />}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, padding: 16, marginBottom: 10, borderWidth: 1.5, borderColor: 'transparent' },
  active: { borderColor: colors.caramel },
  note: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.sandstone, borderRadius: radius.md, padding: 12, marginBottom: 14 },
});

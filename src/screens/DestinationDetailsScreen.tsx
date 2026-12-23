import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SmartImage } from '../components/SmartImage';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { IconButton } from '../components/ScreenHeader';
import { EmptyState, LoadingState } from '../components/StateViews';
import { Screen } from '../components/Screen';
import { colors, radius } from '../theme';
import { useRootNav } from '../hooks/useRootNav';
import { useApp } from '../hooks/AppContext';
import { useMarkExplored } from '../hooks/useMarkExplored';
import { useDestinations } from '../hooks/useResource';
import type { RootStackParamList } from '../navigation/types';
import type { Destination } from '../types';
import { ImageCreditLine, SourcesList } from '../components/Credits';
import { openLink } from '../utils/links';

/** Opens turn-by-turn directions in the phone's maps app. */
function openDirections(d: Destination) {
  const dest = `${d.latitude},${d.longitude}`;
  const label = encodeURIComponent(d.name);
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${dest}&q=${label}`
      : `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
  openLink(url);
}

/** Places of remembrance get a short, respectful note. */
const isMemorial = (d: Destination) => /genocide|memorial/i.test(`${d.id} ${d.name}`);

function InfoRow({ icon, label, text }: { icon: keyof typeof Ionicons.glyphMap; label: string; text: string }) {
  return (
    <View style={styles.info}>
      <Ionicons name={icon} size={20} color={colors.caramel} style={{ marginTop: 2 }} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <AppText variant="caption" color={colors.muted}>
          {label}
        </AppText>
        <AppText variant="body">{text}</AppText>
      </View>
    </View>
  );
}

/** Destination details reached from the map. */
export default function DestinationDetailsScreen() {
  const navigation = useRootNav();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<RootStackParamList, 'DestinationDetails'>>();
  const { data, toggleSavedPlace } = useApp();
  const destinations = useDestinations();
  useMarkExplored('places', destinations.data.some((x) => x.id === params.destinationId));

  if (destinations.loading) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }
  const d = destinations.data.find((x) => x.id === params.destinationId);
  if (!d) {
    return (
      <Screen>
        <EmptyState
          icon="location-outline"
          title="Place not found"
          message="This destination is not available."
          actionLabel="Back to map"
          onAction={() => navigation.navigate('Main', { screen: 'Map' })}
        />
      </Screen>
    );
  }
  const saved = data.savedPlaces.includes(d.id);

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <SmartImage imageKey={d.image} uri={d.imageUrl} style={styles.cover}>
          <LinearGradient colors={['rgba(43,33,27,0.4)', 'rgba(43,33,27,0)', 'rgba(43,33,27,0.85)']} style={StyleSheet.absoluteFill} />
          <View style={[styles.actions, { top: insets.top + 8 }]}>
            <IconButton name="chevron-back" label="Go back" onPress={() => navigation.goBack()} />
            <IconButton
              name={saved ? 'heart' : 'heart-outline'}
              label={saved ? 'Remove from saved places' : 'Save place'}
              tint={saved ? colors.caramel : colors.chocolate}
              onPress={() => toggleSavedPlace(d.id)}
            />
          </View>
          <View style={styles.titleWrap}>
            <AppText variant="display" color={colors.white}>
              {d.name}
            </AppText>
            {d.nameRw ? (
              <AppText variant="body" color="rgba(255,255,255,0.95)" style={{ fontStyle: 'italic' }}>
                {d.nameRw}
              </AppText>
            ) : null}
            <AppText variant="body" color="rgba(255,255,255,0.9)">
              {[d.category, d.district, d.province].filter(Boolean).join(' · ')}
            </AppText>
          </View>
        </SmartImage>
        <View style={styles.body}>
          {d.imageCredit ? <ImageCreditLine credit={d.imageCredit} /> : null}
          {isMemorial(d) ? (
            <View style={styles.memorial}>
              <Ionicons name="flower-outline" size={20} color={colors.chocolate} />
              <AppText variant="small" style={{ flex: 1, marginLeft: 10 }}>
                This is a place of remembrance. Please visit with quiet respect and follow the guidance of the memorial staff.
              </AppText>
            </View>
          ) : null}
          <AppText variant="body" style={{ marginTop: 12 }}>
            {d.description}
          </AppText>

          {d.howToGetThere ? <InfoRow icon="bus-outline" label="Getting there" text={d.howToGetThere} /> : null}
          {d.bestTime ? <InfoRow icon="sunny-outline" label="When to visit" text={d.bestTime} /> : null}

          <Button
            title="Directions"
            icon="navigate-outline"
            onPress={() => openDirections(d)}
            style={{ marginTop: 20 }}
            accessibilityHint="Opens your maps app"
          />
          {d.officialUrl ? (
            <Pressable
              onPress={() => Linking.openURL(d.officialUrl!)}
              accessibilityRole="link"
              style={styles.link}
            >
              <Ionicons name="open-outline" size={16} color={colors.caramel} />
              <AppText variant="small" color={colors.caramel} style={{ marginLeft: 6 }}>
                Official website
              </AppText>
            </Pressable>
          ) : null}
          {d.sources?.length ? <SourcesList urls={d.sources} /> : null}
          <Button
            title="Back to map"
            icon="map-outline"
            variant="secondary"
            onPress={() => navigation.navigate('Main', { screen: 'Map' })}
            style={{ marginTop: 12 }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  cover: { height: 340 },
  actions: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  titleWrap: { position: 'absolute', left: 20, right: 20, bottom: 24 },
  body: { padding: 20, marginTop: -20, backgroundColor: colors.cream, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  info: { flexDirection: 'row', marginTop: 16 },
  memorial: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.sandstone,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 12,
  },
  link: { flexDirection: 'row', alignItems: 'center', marginTop: 14, minHeight: 44 },
});

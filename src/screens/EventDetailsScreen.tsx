import React from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SmartImage } from '../components/SmartImage';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { IconButton } from '../components/ScreenHeader';
import { EmptyState, LoadingState } from '../components/StateViews';
import { Screen } from '../components/Screen';
import { ImageCreditLine, SourcesList } from '../components/Credits';
import { colors, radius } from '../theme';
import { useRootNav } from '../hooks/useRootNav';
import { useEvents } from '../hooks/useResource';
import { googleCalendarUrl } from '../utils/eventDates';
import { videosForEvent } from '../data/videos';
import { VideoCard } from '../components/VideoCard';
import type { RootStackParamList } from '../navigation/types';
import type { EventItem } from '../types';

const open = (url: string) => Linking.openURL(url).catch(() => {});

function directionsUrl(e: EventItem): string | null {
  if (e.latitude == null || e.longitude == null) return null;
  const dest = `${e.latitude},${e.longitude}`;
  return Platform.OS === 'ios'
    ? `http://maps.apple.com/?daddr=${dest}&q=${encodeURIComponent(e.location)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

function shareEvent(e: EventItem) {
  const lines = [e.title, e.dateLabel, e.location, e.officialUrl].filter(Boolean);
  Share.share({ message: lines.join('\n') }).catch(() => {});
}

/** Event details reached from the events list. */
export default function EventDetailsScreen() {
  const navigation = useRootNav();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<RootStackParamList, 'EventDetails'>>();
  const events = useEvents();

  if (events.loading) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }
  const e = events.data.find((x) => x.id === params.eventId);
  if (!e) {
    return (
      <Screen>
        <EmptyState
          icon="calendar-outline"
          title="Event not found"
          message="This event is not available."
          actionLabel="Back to events"
          onAction={() => navigation.navigate('Main', { screen: 'Events' })}
        />
      </Screen>
    );
  }

  const calendarUrl = googleCalendarUrl(e);
  const directions = directionsUrl(e);
  const commemoration = e.category === 'Commemoration';
  const priced = e.category !== 'Commemoration' && e.category !== 'Holiday';
  const where = [e.location, e.district && e.district !== e.location ? `${e.district} District` : null].filter(Boolean).join(', ');

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <SmartImage imageKey={e.image} uri={e.imageUrl} style={styles.cover}>
          <LinearGradient colors={['rgba(43,33,27,0.4)', 'rgba(43,33,27,0)', 'rgba(43,33,27,0.85)']} style={StyleSheet.absoluteFill} />
          <View style={[styles.actions, { top: insets.top + 8 }]}>
            <IconButton name="chevron-back" label="Go back" onPress={() => navigation.goBack()} />
            <IconButton name="share-outline" label="Share event" onPress={() => shareEvent(e)} />
          </View>
          <View style={styles.titleWrap}>
            <AppText variant="display" color={colors.white}>
              {e.title}
            </AppText>
          </View>
        </SmartImage>
        <View style={styles.body}>
          {e.imageCredit ? <ImageCreditLine credit={e.imageCredit} /> : null}
          <Meta icon="calendar-outline" text={e.dateLabel} />
          {e.dateStatus === 'tba' ? (
            <AppText variant="small" color={colors.caramel} style={styles.note}>
              The organisers have not announced the exact date yet.
            </AppText>
          ) : null}
          {e.recurrence && e.startsAt ? <Meta icon="repeat-outline" text={e.recurrence} /> : null}
          <Meta icon="location-outline" text={where} />
          {e.organizer ? <Meta icon="people-outline" text={`Organised by ${e.organizer}`} /> : null}
          <Meta icon="pricetag-outline" text={[e.category, priced && e.isFree === true ? 'Free' : priced && e.isFree === false ? 'Paid entry' : null].filter(Boolean).join(' · ')} />

          {commemoration ? (
            <View style={styles.remember}>
              <Ionicons name="flower-outline" size={20} color={colors.chocolate} />
              <AppText variant="small" style={{ flex: 1, marginLeft: 10 }}>
                A time of national remembrance for the victims of the 1994 Genocide against the Tutsi. Please take part with quiet respect.
              </AppText>
            </View>
          ) : null}

          <AppText variant="body" style={{ marginVertical: 16 }}>
            {e.description}
          </AppText>

          {e.opportunities && !commemoration ? (
            <View style={styles.opportunity}>
              <View style={styles.opportunityHead}>
                <Ionicons name="bulb-outline" size={18} color={colors.caramel} />
                <AppText variant="subheading" style={{ marginLeft: 8 }}>
                  For local businesses
                </AppText>
              </View>
              <AppText variant="small" color={colors.muted}>
                {e.opportunities}
              </AppText>
            </View>
          ) : null}

          {videosForEvent(e.id).length > 0 ? (
            <View style={{ marginTop: 18 }}>
              <AppText variant="subheading" style={{ marginBottom: 10 }}>
                Watch
              </AppText>
              {videosForEvent(e.id).map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </View>
          ) : null}

          {calendarUrl ? (
            <Button
              title="Add to calendar"
              icon="calendar-outline"
              onPress={() => open(calendarUrl)}
              accessibilityHint="Opens your calendar with this event filled in; you can set a reminder there"
              style={{ marginTop: 20 }}
            />
          ) : null}
          {e.ticketUrl ? (
            <Button title="Tickets" icon="ticket-outline" variant="secondary" onPress={() => open(e.ticketUrl!)} style={{ marginTop: 10 }} />
          ) : null}
          {directions ? (
            <Button title="Directions" icon="navigate-outline" variant="secondary" onPress={() => open(directions)} style={{ marginTop: 10 }} />
          ) : null}
          {e.officialUrl ? (
            <Pressable onPress={() => open(e.officialUrl!)} accessibilityRole="link" style={styles.link}>
              <Ionicons name="open-outline" size={16} color={colors.caramel} />
              <AppText variant="small" color={colors.caramel} style={{ marginLeft: 6 }}>
                Official information
              </AppText>
            </Pressable>
          ) : null}
          {e.sources?.length ? <SourcesList urls={e.sources} /> : null}
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 10 }}>
            Dates and venues can change. Please check with the organisers before you travel.
          </AppText>

          <Button
            title="Back to events"
            variant="ghost"
            onPress={() => navigation.navigate('Main', { screen: 'Events' })}
            style={{ marginTop: 12 }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.meta}>
      <Ionicons name={icon} size={18} color={colors.caramel} style={{ marginTop: 2 }} />
      <AppText variant="body" style={{ marginLeft: 10, flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  cover: { height: 320 },
  actions: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  titleWrap: { position: 'absolute', left: 20, right: 20, bottom: 24 },
  body: { padding: 20, marginTop: -20, backgroundColor: colors.cream, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  meta: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 },
  note: { marginLeft: 28, marginTop: 2 },
  remember: { flexDirection: 'row', backgroundColor: colors.sandstone, borderRadius: radius.md, padding: 12, marginTop: 14 },
  opportunity: { backgroundColor: colors.white, borderRadius: radius.md, padding: 14 },
  opportunityHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  link: { flexDirection: 'row', alignItems: 'center', marginTop: 14, minHeight: 44 },
});

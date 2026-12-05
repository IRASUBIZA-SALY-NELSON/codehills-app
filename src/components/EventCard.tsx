import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SmartImage } from './SmartImage';
import { AppText } from './AppText';
import { Button } from './Button';
import { colors, radius, shadow } from '../theme';
import { dateBadge } from '../utils/eventDates';
import type { EventItem } from '../types';

interface Props {
  event: EventItem;
  onPress: () => void;
}

export function EventCard({ event, onPress }: Props) {
  const badge = dateBadge(event.startsAt);
  // "Free" makes sense for festivals, not for public holidays or commemorations.
  const showFree = event.isFree === true && event.category !== 'Holiday' && event.category !== 'Commemoration';
  const where = [event.location, event.district && event.location !== event.district ? event.district : null]
    .filter(Boolean)
    .join(', ');
  return (
    <View style={styles.card}>
      <SmartImage imageKey={event.image} uri={event.imageUrl} style={styles.image}>
        <LinearGradient colors={['rgba(43,33,27,0.0)', 'rgba(43,33,27,0.55)']} style={StyleSheet.absoluteFill} />
        {badge ? (
          <View style={styles.badge} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <AppText variant="heading" color={colors.chocolate} style={styles.badgeDay}>
              {badge.day}
            </AppText>
            <AppText variant="caption" color={colors.caramel} style={styles.badgeMonth}>
              {badge.month}
            </AppText>
          </View>
        ) : null}
        <View style={styles.tags}>
          <View style={styles.tag}>
            <AppText variant="caption" color={colors.cream}>
              {event.category}
            </AppText>
          </View>
          {showFree ? (
            <View style={[styles.tag, styles.free]}>
              <AppText variant="caption" color={colors.cream}>
                Free
              </AppText>
            </View>
          ) : null}
        </View>
      </SmartImage>
      <View style={styles.body}>
        <AppText variant="heading" numberOfLines={2}>
          {event.title}
        </AppText>
        <AppText variant="small" color={event.dateStatus === 'tba' ? colors.caramel : colors.muted} style={styles.meta}>
          {event.dateLabel}
        </AppText>
        <AppText variant="small" color={colors.muted} numberOfLines={1}>
          {where}
        </AppText>
        <Button title="View Details" onPress={onPress} variant="secondary" style={styles.btn} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: 16,
    ...shadow,
  },
  image: { height: 150 },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    minWidth: 48,
  },
  badgeDay: { lineHeight: 24 },
  badgeMonth: { fontFamily: 'Outfit_700Bold', letterSpacing: 1 },
  tags: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', gap: 6 },
  tag: { backgroundColor: 'rgba(43,33,27,0.75)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  free: { backgroundColor: colors.olive },
  body: { padding: 14 },
  meta: { marginTop: 4 },
  btn: { marginTop: 12, minHeight: 44 },
});

import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { SmartImage } from './SmartImage';
import { AppText } from './AppText';
import { colors, radius, shadow } from '../theme';
import { CultureVideo, videoThumbnail } from '../data/videos';

/** Opens the video on YouTube inside the app (Custom Tab / Safari view). */
export async function openVideo(v: CultureVideo) {
  try {
    await WebBrowser.openBrowserAsync(v.url);
  } catch {
    Alert.alert('Video unavailable', 'We could not open this video. Check your internet connection and try again.');
  }
}

export function VideoCard({ video }: { video: CultureVideo }) {
  return (
    <Pressable
      onPress={() => openVideo(video)}
      accessibilityRole="button"
      accessibilityLabel={`Play ${video.title}, ${video.durationLabel}, by ${video.channel}`}
      accessibilityHint="Opens the video on YouTube"
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
    >
      <SmartImage imageKey="dance" uri={videoThumbnail(video)} style={styles.thumb}>
        <View style={styles.play}>
          <Ionicons name="play" size={22} color={colors.white} />
        </View>
        <View style={styles.duration}>
          <AppText variant="caption" color={colors.white}>
            {video.durationLabel}
          </AppText>
        </View>
      </SmartImage>
      <View style={styles.body}>
        <AppText variant="caption" color={colors.caramel} style={styles.topic}>
          {video.topic}
        </AppText>
        <AppText variant="subheading" numberOfLines={2}>
          {video.title}
        </AppText>
        <AppText variant="small" color={colors.muted} numberOfLines={3} style={{ marginTop: 4 }}>
          {video.description}
        </AppText>
        <AppText variant="caption" color={colors.muted} style={{ marginTop: 6 }}>
          Video: {video.channel} · YouTube
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', marginBottom: 16, ...shadow },
  thumb: { height: 180, alignItems: 'center', justifyContent: 'center' },
  play: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(43,33,27,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  duration: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  body: { padding: 14 },
  topic: { fontFamily: 'Outfit_700Bold', marginBottom: 2 },
});

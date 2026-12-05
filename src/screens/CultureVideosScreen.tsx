import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { ChipRow } from '../components/Chip';
import { AppText } from '../components/AppText';
import { VideoCard } from '../components/VideoCard';
import { colors } from '../theme';
import { cultureVideos } from '../data/videos';

/** Short topic names for the filter chips. */
function topicGroup(topic: string): string {
  const t = topic.toLowerCase();
  if (t.includes('drum')) return 'Drumming';
  if (t.includes('imigongo') || t.includes('agaseke')) return 'Crafts';
  if (t.includes('umuganura') || t.includes('kwita') || t.includes('inyambo')) return 'Traditions';
  if (t.includes('song')) return 'Songs';
  return 'Dance';
}

/** Rwandan culture videos, credited to their channels and played on YouTube. */
export default function CultureVideosScreen() {
  const [filter, setFilter] = useState('All');
  const groups = useMemo(() => ['All', ...Array.from(new Set(cultureVideos.map((v) => topicGroup(v.topic))))], []);
  const visible = cultureVideos.filter((v) => filter === 'All' || topicGroup(v.topic) === filter);

  return (
    <Screen>
      <ScreenHeader title="Culture videos" subtitle="Dance, drums, crafts and traditions" showBack />
      <View style={styles.chips}>
        <ChipRow options={groups} value={filter} onChange={setFilter} />
      </View>
      <FlatList
        data={visible}
        keyExtractor={(v) => v.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <VideoCard video={item} />}
        ListFooterComponent={
          <AppText variant="caption" color={colors.muted} style={styles.footer}>
            Videos are published on YouTube by the channels named on each card and open on YouTube. An internet connection is needed to watch.
          </AppText>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { marginBottom: 12 },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  footer: { textAlign: 'center', marginTop: 4 },
});

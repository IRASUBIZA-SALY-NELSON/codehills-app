import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from './AppText';
import { colors } from '../theme';
import type { ImageCredit } from '../types';

const open = (url?: string | null) => {
  if (url) Linking.openURL(url).catch(() => {});
};

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** "Photo: Author · CC BY 2.0": tapping opens the page where the licence can be checked. */
export function ImageCreditLine({ credit, onDark = false }: { credit: ImageCredit; onDark?: boolean }) {
  const tint = onDark ? 'rgba(255,255,255,0.75)' : colors.muted;
  return (
    <Pressable
      onPress={() => open(credit.sourceUrl)}
      accessibilityRole="link"
      accessibilityLabel={`Photo by ${credit.author}, licence ${credit.license}. Opens the photo's source page`}
      style={styles.credit}
    >
      <Ionicons name="camera-outline" size={14} color={tint} />
      <AppText variant="caption" color={tint} style={styles.creditText} numberOfLines={2}>
        Photo: {credit.author} · {credit.license}
      </AppText>
    </Pressable>
  );
}

type Source = string | { title: string; url: string };

/** Collapsible list of the sources a page's facts come from (plain URLs or titled links). */
export function SourcesList({ urls, title = 'Sources', onDark = false }: { urls: Source[]; title?: string; onDark?: boolean }) {
  const [openList, setOpenList] = useState(false);
  const muted = onDark ? 'rgba(255,255,255,0.75)' : colors.muted;
  const link = onDark ? colors.ochre : colors.caramel;
  return (
    <View style={[styles.sources, onDark && { borderTopColor: 'rgba(255,255,255,0.25)' }]}>
      <Pressable
        onPress={() => setOpenList((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: openList }}
        style={styles.sourcesHead}
      >
        <AppText variant="caption" color={muted}>
          {title} ({urls.length})
        </AppText>
        <Ionicons name={openList ? 'chevron-up' : 'chevron-down'} size={16} color={muted} />
      </Pressable>
      {openList &&
        urls.map((src) => {
          const url = typeof src === 'string' ? src : src.url;
          const label = typeof src === 'string' ? hostOf(src) : src.title;
          return (
            <Pressable key={url} onPress={() => open(url)} accessibilityRole="link" accessibilityLabel={`Source: ${label}`} style={styles.sourceRow}>
              <AppText variant="caption" color={link} numberOfLines={2}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  credit: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  creditText: { marginLeft: 6, flex: 1 },
  sources: { marginTop: 18, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 8 },
  sourcesHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 },
  sourceRow: { minHeight: 32, justifyContent: 'center' },
});

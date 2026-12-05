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
export function ImageCreditLine({ credit }: { credit: ImageCredit }) {
  return (
    <Pressable
      onPress={() => open(credit.sourceUrl)}
      accessibilityRole="link"
      accessibilityLabel={`Photo by ${credit.author}, licence ${credit.license}. Opens the photo's source page`}
      style={styles.credit}
    >
      <Ionicons name="camera-outline" size={14} color={colors.muted} />
      <AppText variant="caption" color={colors.muted} style={styles.creditText} numberOfLines={2}>
        Photo: {credit.author} · {credit.license}
      </AppText>
    </Pressable>
  );
}

/** Collapsible list of the sources a page's facts come from. */
export function SourcesList({ urls, title = 'Sources' }: { urls: string[]; title?: string }) {
  const [openList, setOpenList] = useState(false);
  return (
    <View style={styles.sources}>
      <Pressable
        onPress={() => setOpenList((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: openList }}
        style={styles.sourcesHead}
      >
        <AppText variant="caption" color={colors.muted}>
          {title} ({urls.length})
        </AppText>
        <Ionicons name={openList ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
      </Pressable>
      {openList &&
        urls.map((u) => (
          <Pressable key={u} onPress={() => open(u)} accessibilityRole="link" accessibilityLabel={`Source: ${hostOf(u)}`} style={styles.sourceRow}>
            <AppText variant="caption" color={colors.caramel} numberOfLines={1}>
              {hostOf(u)}
            </AppText>
          </Pressable>
        ))}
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

import React, { useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { images, ImageKey } from '../data/images';
import { colors } from '../theme';

interface Props {
  imageKey?: ImageKey;
  /** Remote image (future backend). Takes priority over `imageKey`. */
  uri?: string;
  style?: StyleProp<ViewStyle>;
  contentFit?: 'cover' | 'contain';
  children?: React.ReactNode;
}

/**
 * Image with a graceful fallback: a missing or broken image shows a neutral placeholder
 * instead of a blank hole. Children render on top (overlays, buttons, titles).
 */
export function SmartImage({ imageKey, uri, style, contentFit = 'cover', children }: Props) {
  // 0 = remote (if any), 1 = bundled fallback, 2 = placeholder
  const [stage, setStage] = useState(0);
  const remote = uri && stage === 0 ? { uri } : undefined;
  const bundled = imageKey && stage <= 1 ? images[imageKey] : undefined;
  const source = remote ?? bundled;
  const showImage = source !== undefined;

  return (
    <View style={[styles.base, style]}>
      {showImage ? (
        <Image
          key={remote ? 'remote' : 'bundled'}
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={150}
          onError={() => {
            // If a remote image fails, retry with the bundled one before giving up.
            setStage(remote ? 1 : 2);
          }}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]}>
          <Ionicons name="image-outline" size={32} color={colors.caramel} />
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden', backgroundColor: colors.sandstone },
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sandstone },
});

import React, { useState } from 'react';
import { Modal, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { colors, radius } from '../theme';
import { RWANDA_DISTRICTS } from '../data/districts';

interface Props {
  label?: string;
  value: string;
  onChange: (district: string) => void;
  error?: string;
}

const SECTIONS = RWANDA_DISTRICTS.map((p) => ({ title: p.province, data: p.districts }));

/** Field that opens a list of Rwanda's 30 districts, grouped by province. */
export function DistrictPicker({ label = 'District', value, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.wrap}>
      <AppText variant="caption" color={colors.muted} style={styles.label}>
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: ${value}. Change district` : `Choose ${label.toLowerCase()}`}
        style={[styles.field, !!error && styles.fieldError]}
      >
        <AppText variant="body" color={value ? colors.darkBrown : '#A39283'} style={{ flex: 1 }}>
          {value || 'Choose your district'}
        </AppText>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.error}>
          {error}
        </AppText>
      ) : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close district list" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.sheetHeader}>
            <AppText variant="heading">Choose your district</AppText>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={colors.darkBrown} />
            </Pressable>
          </View>
          <SectionList
            sections={SECTIONS}
            keyExtractor={(d) => d}
            stickySectionHeadersEnabled
            renderSectionHeader={({ section }) => (
              <AppText variant="caption" color={colors.muted} style={styles.section}>
                {section.title}
              </AppText>
            )}
            renderItem={({ item }) => {
              const selected = item === value;
              return (
                <Pressable
                  onPress={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.cream }]}
                >
                  <AppText variant="body" style={{ flex: 1 }}>
                    {item}
                  </AppText>
                  {selected && <Ionicons name="checkmark" size={20} color={colors.caramel} />}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { marginBottom: 6, marginLeft: 4 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4EADB',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 54,
  },
  fieldError: { backgroundColor: '#FBE9E4' },
  error: { marginTop: 5, marginLeft: 4 },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: '75%',
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  section: { backgroundColor: colors.white, paddingTop: 12, paddingBottom: 4 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});

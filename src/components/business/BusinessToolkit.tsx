import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppText } from '../AppText';
import { ChipRow } from '../Chip';
import { SourcesList } from '../Credits';
import { colors, radius } from '../../theme';
import { PriceCalculator } from './PriceCalculator';
import { cultureTerms, financingOptions, registrationChecklist, taxFacts } from '../../data/businessToolkit';
import { useLearningResources } from '../../hooks/useResource';
import { useRootNav } from '../../hooks/useRootNav';

const SECTIONS = ['Price', 'Get registered', 'Taxes', 'Financing', 'Culture'] as const;
type Section = (typeof SECTIONS)[number];
const CHECKLIST_KEY = 'codehills.business.checklist.v1';

const open = (url: string) => Linking.openURL(url).catch(() => {});

/** Pricing calculator and researched guidance for formalising a small business in Rwanda. */
export function BusinessToolkit() {
  const [section, setSection] = useState<Section>('Price');
  const lessons = useLearningResources();
  const navigation = useRootNav();
  return (
    <View>
      <View style={styles.chips}>
        <ChipRow options={[...SECTIONS]} value={section} onChange={(s) => setSection(s as Section)} />
      </View>
      {section === 'Price' && <PriceCalculator />}
      {section === 'Get registered' && <Checklist />}
      {section === 'Taxes' && <Taxes />}
      {section === 'Financing' && <Financing />}
      {section === 'Culture' && <Culture />}
      {lessons.data.length > 0 && (
        <View style={styles.lessons}>
          <AppText variant="subheading" style={styles.intro} accessibilityRole="header">
            Lessons from CodeHills
          </AppText>
          {lessons.data.map((r) => (
            <Pressable
              key={r.id}
              style={[styles.card, styles.lessonRow]}
              onPress={() => navigation.navigate('LearningResource', { resourceId: r.id })}
              accessibilityRole="button"
              accessibilityLabel={`Open lesson: ${r.title}`}
            >
              <Ionicons name="school-outline" size={22} color={colors.caramel} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText variant="subheading">{r.title}</AppText>
                <AppText variant="small" color={colors.muted}>
                  {r.summary}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      )}
      {section !== 'Price' && (
        <AppText variant="caption" color={colors.muted} style={styles.disclaimer}>
          General information gathered from official pages, not legal or tax advice. Rules and fees change: check the
          linked official page, RDB or RRA before you act.
        </AppText>
      )}
    </View>
  );
}

function Checklist() {
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(CHECKLIST_KEY)
      .then((raw) => setDone(raw ? (JSON.parse(raw) as string[]) : []))
      .catch(() => {});
  }, []);

  const toggle = (id: string) => {
    setDone((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      AsyncStorage.setItem(CHECKLIST_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const count = registrationChecklist.filter((s) => done.includes(s.id)).length;

  return (
    <View>
      <AppText variant="small" color={colors.muted} style={styles.intro} accessibilityLiveRegion="polite">
        {count} of {registrationChecklist.length} steps done. Your progress is saved on this phone.
      </AppText>
      {registrationChecklist.map((step) => {
        const checked = done.includes(step.id);
        return (
          <View key={step.id} style={styles.card}>
            <Pressable
              onPress={() => toggle(step.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={step.title}
              style={styles.checkRow}
            >
              <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={24} color={checked ? colors.olive : colors.muted} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <AppText variant="subheading" style={checked && styles.doneText}>
                  {step.title}
                </AppText>
                <AppText variant="caption" color={colors.caramel}>
                  {step.who.charAt(0).toUpperCase() + step.who.slice(1)}
                </AppText>
              </View>
            </Pressable>
            <AppText variant="small" color={colors.muted} style={styles.detail}>
              {step.detail}
            </AppText>
            {step.url ? <OfficialLink url={step.url} /> : null}
            {step.sources.length ? <SourcesList urls={step.sources} /> : null}
          </View>
        );
      })}
    </View>
  );
}

function Taxes() {
  return (
    <View>
      {taxFacts.map((t) => (
        <View key={t.id} style={styles.card}>
          {t.value.length <= 14 ? (
            <View style={styles.factHead}>
              <AppText variant="subheading" style={{ flex: 1 }}>
                {t.label}
              </AppText>
              <AppText variant="heading" color={colors.chocolate}>
                {t.value}
              </AppText>
            </View>
          ) : (
            <>
              <AppText variant="subheading">{t.label}</AppText>
              <AppText variant="body" color={colors.chocolate} style={styles.longValue}>
                {t.value}
              </AppText>
            </>
          )}
          <AppText variant="small" color={colors.muted} style={styles.detail}>
            {t.detail}
          </AppText>
          {t.sources.length ? <SourcesList urls={t.sources} /> : null}
        </View>
      ))}
    </View>
  );
}

function Financing() {
  return (
    <View>
      {financingOptions.map((f) => (
        <View key={f.id} style={styles.card}>
          <AppText variant="subheading">{f.name}</AppText>
          <AppText variant="caption" color={colors.caramel} style={styles.tag}>
            {f.type}
          </AppText>
          <AppText variant="small" color={colors.muted} style={styles.detail}>
            {f.detail}
          </AppText>
          {f.url ? <OfficialLink url={f.url} /> : null}
          {f.sources.length ? <SourcesList urls={f.sources} /> : null}
        </View>
      ))}
    </View>
  );
}

function Culture() {
  return (
    <View>
      {cultureTerms.map((c) => (
        <View key={c.id} style={styles.card}>
          <AppText variant="subheading">{c.term}</AppText>
          <AppText variant="small" color={colors.caramel}>
            {c.meaning}
          </AppText>
          <AppText variant="small" color={colors.muted} style={styles.detail}>
            {c.detail}
          </AppText>
          {c.sources.length ? <SourcesList urls={c.sources} /> : null}
        </View>
      ))}
    </View>
  );
}

function OfficialLink({ url }: { url: string }) {
  return (
    <Pressable onPress={() => open(url)} accessibilityRole="link" style={styles.link}>
      <Ionicons name="open-outline" size={16} color={colors.caramel} />
      <AppText variant="small" color={colors.caramel} style={{ marginLeft: 6 }}>
        Official page
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { marginHorizontal: -20, marginBottom: 12 },
  intro: { marginBottom: 10 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginBottom: 12 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 44 },
  doneText: { textDecorationLine: 'line-through', color: colors.muted },
  detail: { marginTop: 8 },
  factHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  longValue: { marginTop: 6, fontFamily: 'Outfit_700Bold' },
  tag: { marginTop: 2, textTransform: 'capitalize' },
  link: { flexDirection: 'row', alignItems: 'center', marginTop: 8, minHeight: 44 },
  disclaimer: { marginTop: 4, marginBottom: 12 },
  lessons: { marginTop: 8 },
  lessonRow: { flexDirection: 'row', alignItems: 'center' },
});

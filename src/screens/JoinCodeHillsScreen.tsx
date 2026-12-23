import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { colors, radius, shadow } from '../theme';
import { useRootNav } from '../hooks/useRootNav';
import { useApp } from '../hooks/AppContext';
import { useToast } from '../hooks/ToastContext';
import { config } from '../services/config';
import { openLink } from '../utils/links';
import { formatRwf } from '../utils/format';
import {
  EXPLORE_FEATURES,
  FEATURES_TO_UNLOCK,
  PLANS,
  discountedPrice,
  exploredCount,
  hasRealCoupon,
  isUnlocked,
  type ExploreFeature,
  type Plan,
} from '../utils/codeHills';

type IconName = keyof typeof Ionicons.glyphMap;

const FEATURE_ICONS: Record<ExploreFeature, IconName> = {
  stories: 'book-outline',
  places: 'map-outline',
  shop: 'bag-handle-outline',
  business: 'storefront-outline',
};

const FACTS: { icon: IconName; text: string }[] = [
  { icon: 'ribbon-outline', text: 'Admission is merit-based.' },
  { icon: 'people-outline', text: 'Seats are limited.' },
  { icon: 'phone-portrait-outline', text: 'Pay with MTN Mobile Money or Airtel Money.' },
];

const REGISTER_HOST = config.codeHillsRegisterUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Top card shared by the locked and unlocked views. */
function Hero({ locked }: { locked: boolean }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroIcon}>
        <Ionicons name={locked ? 'lock-closed' : 'school'} size={26} color={colors.chocolate} />
      </View>
      <AppText variant="caption" color={colors.ochre} style={styles.kicker}>
        NAZLI TECH SCHOOL RWANDA · COHORT 2
      </AppText>
      <AppText variant="title" color={colors.cream} style={{ marginTop: 4 }}>
        Join Code Hills 1002
      </AppText>
      <AppText variant="body" color="rgba(247,240,229,0.9)" style={{ marginTop: 6 }}>
        {locked
          ? 'Explore CodeHills first. Our team has a discount code for you once you have tried the app.'
          : 'Learn to code with Nazli Tech School. Use our team code to save on your place.'}
      </AppText>
    </View>
  );
}

/** Shown until the person has used enough of the app. Every row leads back into a feature. */
function LockedView() {
  const navigation = useRootNav();
  const { data } = useApp();
  const progress = data.joinCodeHills;
  const done = Math.min(exploredCount(progress), FEATURES_TO_UNLOCK);

  const open = (feature: ExploreFeature) => {
    if (feature === 'stories') navigation.navigate('Main', { screen: 'Stories' });
    else if (feature === 'places') navigation.navigate('Main', { screen: 'Map' });
    else if (feature === 'shop') navigation.navigate('Main', { screen: 'Shop' });
    else navigation.navigate(data.business ? 'BusinessDashboard' : 'StartBusiness');
  };

  return (
    <>
      <Hero locked />
      <View style={styles.card}>
        <View style={styles.progressRow}>
          <AppText variant="subheading">Unlock the offer</AppText>
          <AppText variant="subheading" color={colors.caramel}>
            {done} of {FEATURES_TO_UNLOCK}
          </AppText>
        </View>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: FEATURES_TO_UNLOCK, now: done }}
        >
          <View style={[styles.fill, { width: `${(done / FEATURES_TO_UNLOCK) * 100}%` }]} />
        </View>
        <AppText variant="small" color={colors.muted} style={{ marginTop: 10 }}>
          Try any {FEATURES_TO_UNLOCK} of these {EXPLORE_FEATURES.length}:
        </AppText>
        {EXPLORE_FEATURES.map((f) => {
          const used = progress.explored.includes(f.key);
          return (
            <Pressable
              key={f.key}
              onPress={() => open(f.key)}
              accessibilityRole="button"
              accessibilityLabel={`${f.label}${used ? ', done' : ''}`}
              accessibilityHint={f.hint}
              style={({ pressed }) => [styles.taskRow, pressed && { opacity: 0.7 }]}
            >
              <Ionicons
                name={used ? 'checkmark-circle' : FEATURE_ICONS[f.key]}
                size={24}
                color={used ? colors.olive : colors.caramel}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText variant="subheading" color={used ? colors.muted : colors.darkBrown}>
                  {f.label}
                </AppText>
                <AppText variant="small" color={colors.muted}>
                  {used ? 'Done' : f.hint}
                </AppText>
              </View>
              {!used && <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <View style={styles.card} accessible accessibilityLabel={`${plan.name}. ${plan.detail}. ${formatRwf(plan.priceRwf)}, or ${formatRwf(discountedPrice(plan))} with the code, ${plan.discountPercent} percent off.`}>
      <View style={styles.planTop}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <AppText variant="heading">{plan.name}</AppText>
          <AppText variant="small" color={colors.muted}>
            {plan.detail}
          </AppText>
        </View>
        <View style={styles.badge}>
          <AppText variant="caption" color={colors.cream}>
            {plan.discountPercent}% off
          </AppText>
        </View>
      </View>
      <AppText variant="small" color={colors.muted} style={styles.oldPrice}>
        {formatRwf(plan.priceRwf)}
      </AppText>
      <AppText variant="title" color={colors.chocolate}>
        {formatRwf(discountedPrice(plan))}
      </AppText>
      <AppText variant="caption" color={colors.olive}>
        with the code · you save {formatRwf(plan.priceRwf - discountedPrice(plan))}
      </AppText>
    </View>
  );
}

function CouponCard() {
  const toast = useToast();
  const code = config.codeHillsCoupon.trim();
  const ready = hasRealCoupon(code);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(code);
      setCopied(true);
      toast('Code copied');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      toast('Could not copy. Please write the code down.');
    }
  };

  return (
    <View style={styles.coupon}>
      <AppText variant="caption" color={colors.muted}>
        YOUR TEAM COUPON CODE
      </AppText>
      {ready ? (
        <>
          <AppText variant="title" selectable style={styles.code} accessibilityLabel={`Coupon code ${code.split('').join(' ')}`}>
            {code}
          </AppText>
          <Button
            title={copied ? 'Copied' : 'Copy code'}
            icon={copied ? 'checkmark' : 'copy-outline'}
            variant="secondary"
            onPress={copy}
            style={{ marginTop: 12, alignSelf: 'stretch' }}
          />
        </>
      ) : (
        <>
          <AppText variant="heading" style={{ marginTop: 6 }}>
            Code coming soon
          </AppText>
          <AppText variant="small" color={colors.muted} style={{ marginTop: 4, textAlign: 'center' }}>
            Nazli Tech School is issuing our team code. Check back here before you register.
          </AppText>
        </>
      )}
    </View>
  );
}

function UnlockedView() {
  return (
    <>
      <Hero locked={false} />
      <CouponCard />

      <AppText variant="heading" style={styles.section}>
        Prices
      </AppText>
      {PLANS.map((p) => (
        <PlanCard key={p.key} plan={p} />
      ))}

      <View style={styles.card}>
        {FACTS.map((f, i) => (
          <View key={f.text} style={[styles.fact, i > 0 && { marginTop: 12 }]}>
            <Ionicons name={f.icon} size={22} color={colors.caramel} />
            <AppText variant="body" style={{ flex: 1, marginLeft: 12 }}>
              {f.text}
            </AppText>
          </View>
        ))}
      </View>

      <AppText variant="heading" style={styles.section}>
        How to register
      </AppText>
      <View style={styles.card}>
        {[
          `Tap Register to open ${REGISTER_HOST}.`,
          'Choose Rwanda registration.',
          'Enter the code at checkout.',
        ].map((step, i) => (
          <View key={step} style={[styles.fact, i > 0 && { marginTop: 12 }]}>
            <View style={styles.stepNum}>
              <AppText variant="caption" color={colors.cream}>
                {i + 1}
              </AppText>
            </View>
            <AppText variant="body" style={{ flex: 1, marginLeft: 12 }}>
              {step}
            </AppText>
          </View>
        ))}
      </View>

      <Button
        title="Register"
        iconRight="open-outline"
        onPress={() => openLink(config.codeHillsRegisterUrl)}
        accessibilityHint={`Opens ${REGISTER_HOST} in your browser`}
        style={{ marginTop: 18 }}
      />
    </>
  );
}

/** "Join Code Hills 1002": the Nazli Tech School offer, unlocked after trying the app. */
export default function JoinCodeHillsScreen() {
  const { data } = useApp();
  const unlocked = isUnlocked(data.joinCodeHills);

  return (
    <Screen>
      <ScreenHeader title="Code Hills 1002" showBack />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {unlocked ? <UnlockedView /> : <LockedView />}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  hero: { backgroundColor: colors.chocolate, borderRadius: radius.lg, padding: 18, marginBottom: 14 },
  heroIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ochre, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  kicker: { letterSpacing: 0.6 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginBottom: 12, ...shadow },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.sandstone, marginTop: 10, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.caramel },
  taskRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10 },
  coupon: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.caramel,
    padding: 16,
    marginBottom: 4,
  },
  code: { marginTop: 6, letterSpacing: 2, textAlign: 'center' },
  section: { marginTop: 16, marginBottom: 10 },
  planTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  badge: { backgroundColor: colors.olive, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  oldPrice: { textDecorationLine: 'line-through' },
  fact: { flexDirection: 'row', alignItems: 'center' },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.chocolate, alignItems: 'center', justifyContent: 'center' },
});

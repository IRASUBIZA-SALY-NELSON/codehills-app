import React, { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { SmartImage } from '../components/SmartImage';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { EmptyState } from '../components/StateViews';
import { colors, radius, shadow } from '../theme';
import { useRootNav } from '../hooks/useRootNav';
import { useApp } from '../hooks/AppContext';
import { fetchOrder } from '../services/orders';
import { formatDate, formatRwf } from '../utils/format';
import type { RootStackParamList } from '../navigation/types';
import type { Order } from '../types';

const STATUS_LABEL: Record<string, string> = {
  pending: 'Request received',
  placed: 'Request received',
  confirmed: 'Confirmed',
  preparing: 'Confirmed',
  shipped: 'On the way',
  fulfilled: 'Fulfilled',
  delivered: 'Fulfilled',
  cancelled: 'Cancelled',
};

/** What the customer should expect, based on the server's email result. */
function emailMessage(order: Order): { icon: keyof typeof Ionicons.glyphMap; text: string } {
  const email = order.delivery.email;
  switch (order.emailStatus?.customer) {
    case 'sent':
      return { icon: 'mail-open-outline', text: `We sent a confirmation to ${email}. Check your spam folder if you can’t see it.` };
    case 'failed':
    case 'skipped':
      return {
        icon: 'mail-unread-outline',
        text: `Your request is saved. We couldn’t send the confirmation email yet; our team has your request and will reply to ${email}.`,
      };
    default:
      return email
        ? { icon: 'mail-outline', text: `A confirmation is on its way to ${email}.` }
        : { icon: 'mail-outline', text: 'Our team will contact you to confirm.' };
  }
}

/** Order summary: reference, items, delivery details and email outcome. */
export default function OrderConfirmationScreen() {
  const navigation = useRootNav();
  const { params } = useRoute<RouteProp<RootStackParamList, 'OrderConfirmation'>>();
  const { data } = useApp();
  const local = data.orders.find((o) => o.id === params.orderId) ?? null;
  const [order, setOrder] = useState<Order | null>(local);

  // Refresh from the server so status changes made by the team show up.
  useEffect(() => {
    let alive = true;
    fetchOrder(params.orderId).then((fresh) => {
      if (alive && fresh) setOrder((prev) => ({ ...fresh, rewardStoryId: prev?.rewardStoryId ?? fresh.rewardStoryId }));
    });
    return () => {
      alive = false;
    };
  }, [params.orderId]);

  if (!order) {
    return (
      <Screen>
        <ScreenHeader title="Order" showBack />
        <EmptyState
          icon="receipt-outline"
          title="Order not found"
          message="We could not find this order on this device."
          actionLabel="Go home"
          onAction={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
        />
      </Screen>
    );
  }

  const mail = emailMessage(order);
  const status = STATUS_LABEL[order.status] ?? order.status;
  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'Main' }] });

  return (
    <Screen padBottom>
      <ScreenHeader title={params.justPlaced ? 'Request sent' : 'Order'} showBack={!params.justPlaced} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {params.justPlaced && (
          <View style={styles.hero}>
            <View style={styles.check}>
              <Ionicons name="checkmark" size={30} color={colors.white} />
            </View>
            <AppText variant="heading" style={styles.center}>
              Murakoze! We received your pre-order.
            </AppText>
            <AppText variant="body" color={colors.muted} style={styles.center}>
              We’ll contact you by email to confirm availability, payment and delivery.
            </AppText>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.row}>
            <AppText variant="small" color={colors.muted}>
              Reference
            </AppText>
            <AppText variant="subheading" selectable accessibilityLabel={`Reference ${order.id}`}>
              {order.id}
            </AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="small" color={colors.muted}>
              Date
            </AppText>
            <AppText variant="body">{formatDate(order.createdAt)}</AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="small" color={colors.muted}>
              Status
            </AppText>
            <AppText variant="subheading" color={order.status === 'cancelled' ? colors.danger : colors.olive}>
              {status}
            </AppText>
          </View>
          <View style={styles.mail}>
            <Ionicons name={mail.icon} size={20} color={colors.caramel} />
            <AppText variant="small" style={{ flex: 1, marginLeft: 10 }}>
              {mail.text}
            </AppText>
          </View>
        </View>

        <AppText variant="subheading" style={styles.h}>
          Items
        </AppText>
        <View style={styles.card}>
          {order.lines.map((l) => (
            <View key={l.productId} style={styles.line}>
              <SmartImage imageKey={l.image} uri={l.imageUrl} style={styles.thumb} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText variant="body" numberOfLines={1}>
                  {l.name}
                </AppText>
                <AppText variant="small" color={colors.muted}>
                  {l.quantity} × {formatRwf(l.priceRwf)}
                </AppText>
              </View>
              <AppText variant="subheading">{formatRwf(l.priceRwf * l.quantity)}</AppText>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.row}>
            <AppText variant="small" color={colors.muted}>
              Subtotal
            </AppText>
            <AppText variant="body">{formatRwf(order.subtotalRwf)}</AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="small" color={colors.muted}>
              Delivery
            </AppText>
            <AppText variant="body">{formatRwf(order.shippingRwf)}</AppText>
          </View>
          <View style={styles.row}>
            <AppText variant="subheading">Estimated total</AppText>
            <AppText variant="subheading">{formatRwf(order.totalRwf)}</AppText>
          </View>
        </View>

        <AppText variant="subheading" style={styles.h}>
          Delivery
        </AppText>
        <View style={styles.card}>
          <AppText variant="body">{order.delivery.fullName}</AppText>
          {order.delivery.email ? (
            <AppText variant="small" color={colors.muted}>
              {order.delivery.email}
            </AppText>
          ) : null}
          <AppText variant="small" color={colors.muted}>
            {[order.delivery.address, order.delivery.district ?? order.delivery.city].filter(Boolean).join(', ')}
          </AppText>
          {order.delivery.note ? (
            <AppText variant="small" color={colors.muted} style={{ marginTop: 6 }}>
              Note: {order.delivery.note}
            </AppText>
          ) : null}
        </View>

        {params.justPlaced && order.rewardStoryId ? (
          <Button
            title="See the story you unlocked"
            icon="gift-outline"
            onPress={() => navigation.navigate('Reward', { orderId: order.id })}
            style={{ marginTop: 18 }}
          />
        ) : null}
        <Button
          title="Share reference"
          variant="secondary"
          icon="share-outline"
          onPress={() => Share.share({ message: `My CodeHills pre-order reference: ${order.id}` })}
          style={{ marginTop: 12 }}
        />
        <Button title="Continue exploring" variant="ghost" onPress={goHome} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 28 },
  hero: { alignItems: 'center', paddingVertical: 12, gap: 8 },
  check: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.olive,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  center: { textAlign: 'center' },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginTop: 12, ...shadow },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5, gap: 12 },
  mail: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: 12,
    marginTop: 10,
  },
  h: { marginTop: 18 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  thumb: { width: 44, height: 44, borderRadius: 8 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
});

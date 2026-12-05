/**
 * Order service.
 *
 * When connected to the backend, sends only product IDs + quantities + delivery
 * to the server.  The backend is the price authority — it returns the final
 * totals, snapshotted order lines, and the reward story ID.
 *
 * Pre-orders: no payment is taken. The server saves the request, then emails
 * the CodeHills team and sends the customer a confirmation.
 *
 * Without an API URL (local development only) orders are created on the
 * device. When an API URL is configured, a failed request is reported to the
 * user; nothing is faked locally.
 */
import { config } from './config';
import { api } from './apiClient';
import type { OrderService } from './interfaces';
import type { Order } from '../types';
import type { ImageKey } from '../data/images';
import { makeId } from '../utils/format';
import { pickRewardStory } from './rewards';

// ─── Response shape from the backend ─────────────────────────────────────────

interface ApiOrderLine {
  productId: string;
  name: string;
  priceRwf: number;
  imageKey?: string;
  imageUrl?: string;
  rewardStoryId?: string;
  quantity: number;
}

interface ApiOrder {
  id: string;
  createdAt: string;
  lines: ApiOrderLine[];
  subtotalRwf: number;
  shippingRwf: number;
  totalRwf: number;
  currency: string;
  customer?: { fullName: string; email: string | null };
  delivery: { fullName: string; address: string; city: string; district?: string; phone?: string };
  note?: string | null;
  emailStatus?: Order['emailStatus'];
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  rewardStoryId: string | null;
  isDemo: boolean;
}

function mapOrder(o: ApiOrder): Order {
  return {
    id: o.id,
    createdAt: o.createdAt,
    lines: o.lines.map((l) => ({
      productId: l.productId,
      name: l.name,
      priceRwf: l.priceRwf,
      image: (l.imageKey ?? 'basket') as ImageKey,
      imageUrl: l.imageUrl,
      rewardStoryId: l.rewardStoryId ?? '',
      quantity: l.quantity,
    })),
    subtotalRwf: o.subtotalRwf,
    shippingRwf: o.shippingRwf,
    totalRwf: o.totalRwf,
    currency: 'RWF',
    delivery: {
      fullName: o.customer?.fullName ?? o.delivery.fullName,
      email: o.customer?.email ?? '',
      district: o.delivery.district ?? o.delivery.city,
      address: o.delivery.address,
      note: o.note ?? undefined,
      ...(o.delivery.phone && { phone: o.delivery.phone }),
    },
    emailStatus: o.emailStatus,
    status: (o.status ?? 'pending') as Order['status'],
    paymentStatus: (o.paymentStatus ?? 'unpaid') as Order['paymentStatus'],
    paymentMethod: (o.paymentMethod ?? 'cash_on_delivery') as Order['paymentMethod'],
    isDemo: o.isDemo,
    rewardStoryId: o.rewardStoryId,
  };
}

// ─── HTTP implementation ──────────────────────────────────────────────────────

const httpOrderService: OrderService = {
  async createOrder({ lines, delivery, idempotencyKey }) {
    // Only send IDs + quantities — backend recalculates prices
    const payload = {
      customer: { fullName: delivery.fullName, email: delivery.email },
      lines: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      delivery: { district: delivery.district, address: delivery.address },
      ...(delivery.note ? { note: delivery.note } : {}),
      idempotencyKey,
      paymentMethod: 'cash_on_delivery',
    };
    // Generous timeout: the free server tier can take ~a minute to wake up.
    const order = await api.post<ApiOrder>('/orders', payload, {
      timeout: 60_000,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return mapOrder(order);
  },
};

// ─── Local implementation (development without a backend) ─────────────────────

const localOrderService: OrderService = {
  async createOrder({ lines, delivery, shippingRwf, unlockedStoryIds }) {
    const subtotalRwf = lines.reduce((sum, l) => sum + l.priceRwf * l.quantity, 0);
    const id = makeId('ORD');
    const order: Order = {
      id,
      createdAt: new Date().toISOString(),
      lines,
      subtotalRwf,
      shippingRwf,
      totalRwf: subtotalRwf + shippingRwf,
      currency: 'RWF',
      delivery,
      status: 'pending',
      paymentStatus: 'unpaid',
      paymentMethod: 'cash_on_delivery',
      isDemo: true,
      rewardStoryId: pickRewardStory(lines, unlockedStoryIds),
      emailStatus: { admin: 'skipped', customer: 'skipped' },
    };
    return order;
  },
};

export const orderService: OrderService = {
  async createOrder(input) {
    // With a backend configured, errors reach the user (with the same
    // idempotency key, retrying is safe). Local creation is for development only.
    if (!config.useMockData) return httpOrderService.createOrder(input);
    return localOrderService.createOrder(input);
  },
};

// ─── Order history (HTTP only) ────────────────────────────────────────────────

export async function fetchOrders(): Promise<Order[]> {
  if (config.useMockData) return [];
  // Let errors propagate — hydrateUserData uses Promise.allSettled, so a
  // rejected promise keeps the local orders instead of overwriting them
  // with an empty array.
  const res = await api.get<{ items: ApiOrder[]; total: number }>('/orders');
  return res.items.map(mapOrder);
}

export async function fetchOrder(id: string): Promise<Order | null> {
  if (config.useMockData) return null;
  try {
    return mapOrder(await api.get<ApiOrder>(`/orders/${id}`));
  } catch { return null; }
}

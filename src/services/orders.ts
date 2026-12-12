/**
 * Order service.
 *
 * When connected to the backend, sends only product IDs + quantities + delivery
 * to the server.  The backend is the price authority — it returns the final
 * totals, snapshotted order lines, and the reward story ID.
 *
 * Orders must always reach the backend. A local success state would be
 * misleading because the seller would never receive the request.
 */
import { config } from './config';
import { api } from './apiClient';
import type { OrderService } from './interfaces';
import type { Order } from '../types';
import type { ImageKey } from '../data/images';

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
  delivery: { fullName: string; email: string; phone?: string | null; address: string; city: string; note?: string | null };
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
    delivery: { ...o.delivery, note: o.delivery.note ?? undefined },
    status: (o.status ?? 'placed') as Order['status'],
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
      lines: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      delivery,
      paymentMethod: 'cash_on_delivery',
      // The server persists this key and returns the first order if a mobile
      // retry reaches it after the response was lost.
      idempotencyKey: idempotencyKey ?? `preorder-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`,
    };
    const order = await api.post<ApiOrder>('/orders', payload);
    return mapOrder(order);
  },
};

export const orderService: OrderService = {
  async createOrder(input) {
    return httpOrderService.createOrder(input);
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

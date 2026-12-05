import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/AppText';
import { SmartImage } from '../components/SmartImage';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { colors } from '../theme';
import { useRootNav } from '../hooks/useRootNav';
import { useApp } from '../hooks/AppContext';
import { useToast } from '../hooks/ToastContext';
import { useProducts } from '../hooks/useResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatRwf } from '../utils/format';
import {
  DEFAULT_PRODUCT_FILTERS,
  PRICE_RANGES,
  activeFilterCount,
  filterProducts,
  type PriceRange,
  type ProductSort,
} from '../utils/listFilters';
import type { Product } from '../types';

/**
 * Shop: hero header, category chips, sort and price filters, and a two-column
 * grid of every product from the catalogue (backend, or bundled data offline).
 * Filter state lives in this tab screen, so it survives opening a product and
 * coming back.
 */

const SIDE = 20;
const GAP = 12;
const DARK = '#3B2416';
const BROWN = '#4A2C1A';
const MUTED = '#7A6757';
const CARD_BORDER = 'rgba(168,117,66,0.18)';

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  All: 'grid-outline',
  Handicrafts: 'basket-outline',
  'Food & Drinks': 'cafe-outline',
  Art: 'color-palette-outline',
};

const SORTS: { id: ProductSort; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name: A to Z' },
];

function ProductTile({
  product,
  isFav,
  onOpen,
  onFav,
  onAdd,
}: {
  product: Product;
  isFav: boolean;
  onOpen: () => void;
  onFav: () => void;
  onAdd: () => void;
}) {
  const subtitle = product.tags.length ? product.tags.slice(0, 3).join(' · ') : product.craftsmanship;
  return (
    <View style={styles.card}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open product: ${product.name}`} style={styles.imgWrap}>
        <SmartImage imageKey={product.image} uri={product.imageUrl} style={styles.img} />
      </Pressable>
      <Pressable
        onPress={onFav}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={isFav ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        style={styles.heart}
      >
        <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={17} color={isFav ? '#F0A35E' : '#F7F0E5'} />
      </Pressable>
      <View style={styles.body}>
        <AppText variant="subheading" color={DARK} numberOfLines={1}>
          {product.name}
        </AppText>
        <Text style={styles.tags} numberOfLines={1}>
          {subtitle}
        </Text>
        <Text style={styles.price}>{formatRwf(product.priceRwf)}</Text>
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name} to cart`}
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.88 }]}
        >
          <Ionicons name="cart-outline" size={16} color="#F7F0E5" />
          <Text style={styles.addText}>Add to Cart</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Pressable onPress={onRemove} accessibilityRole="button" accessibilityLabel={`Remove filter: ${label}`} style={styles.activeChip}>
      <Text style={styles.activeChipText} numberOfLines={1}>
        {label}
      </Text>
      <Ionicons name="close" size={14} color={DARK} />
    </Pressable>
  );
}

export default function ShopScreen() {
  const navigation = useRootNav();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, cartCount, toggleFavorite, addToCart } = useApp();
  const products = useProducts();

  const [category, setCategory] = useState(DEFAULT_PRODUCT_FILTERS.category);
  const [price, setPrice] = useState<PriceRange>(DEFAULT_PRODUCT_FILTERS.price);
  const [sort, setSort] = useState<ProductSort>(DEFAULT_PRODUCT_FILTERS.sort);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);

  const categories = useMemo(() => {
    const seen = Array.from(new Set(products.data.map((p) => p.category)));
    return ['All', ...seen];
  }, [products.data]);

  const filters = { query: debouncedQuery, category, price, sort };
  const visible = useMemo(
    () => filterProducts(products.data, { query: debouncedQuery, category, price, sort }),
    [products.data, debouncedQuery, category, price, sort],
  );
  const activeCount = activeFilterCount(filters);

  const clearAll = () => {
    setQuery('');
    setCategory('All');
    setPrice('all');
    setSort('featured');
  };

  const toggleSearch = () => {
    if (showSearch) setQuery('');
    setShowSearch((v) => !v);
  };

  const add = useCallback(
    (p: Product) => {
      addToCart(p);
      toast(`${p.name} added to cart`);
    },
    [addToCart, toast],
  );

  const priceLabel = PRICE_RANGES.find((r) => r.id === price)?.label ?? '';
  const sortLabel = SORTS.find((s) => s.id === sort)?.label ?? '';

  const header = (
    <>
      {/* Category chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {categories.map((c) => {
          const on = c === category;
          return (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Ionicons name={CATEGORY_ICONS[c] ?? 'pricetag-outline'} size={18} color={on ? '#F7F0E5' : DARK} />
              <Text style={[styles.chipText, on && { color: '#F7F0E5' }]}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Result count + sort/filter toggle */}
      <View style={styles.toolbar}>
        <Text style={styles.count} accessibilityLiveRegion="polite">
          {visible.length} {visible.length === 1 ? 'product' : 'products'}
        </Text>
        <Pressable
          onPress={() => setShowFilters((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showFilters }}
          accessibilityLabel="Sort and filter"
          style={styles.filterBtn}
        >
          <Ionicons name="options-outline" size={16} color={DARK} />
          <Text style={styles.filterBtnText}>Sort & filter</Text>
        </Pressable>
      </View>

      {showFilters && (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>Sort by</Text>
          <View style={styles.panelRow}>
            {SORTS.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setSort(s.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: s.id === sort }}
                style={[styles.option, s.id === sort && styles.optionOn]}
              >
                <Text style={[styles.optionText, s.id === sort && { color: '#F7F0E5' }]}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.panelLabel}>Price</Text>
          <View style={styles.panelRow}>
            {PRICE_RANGES.map((r) => (
              <Pressable
                key={r.id}
                onPress={() => setPrice(r.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: r.id === price }}
                style={[styles.option, r.id === price && styles.optionOn]}
              >
                <Text style={[styles.optionText, r.id === price && { color: '#F7F0E5' }]}>{r.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Active filters with one-tap removal */}
      {(activeCount > 0 || sort !== 'featured') && (
        <View style={styles.activeRow}>
          {debouncedQuery.trim() !== '' && <ActiveChip label={`“${debouncedQuery.trim()}”`} onRemove={() => setQuery('')} />}
          {category !== 'All' && <ActiveChip label={category} onRemove={() => setCategory('All')} />}
          {price !== 'all' && <ActiveChip label={priceLabel} onRemove={() => setPrice('all')} />}
          {sort !== 'featured' && <ActiveChip label={sortLabel} onRemove={() => setSort('featured')} />}
          <Pressable onPress={clearAll} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.clearAll}>Clear all</Text>
          </Pressable>
        </View>
      )}
    </>
  );

  return (
    <View style={styles.root}>
      {/* Hero header */}
      <View style={[styles.hero, { paddingTop: insets.top + 10 }]}>
        <SmartImage imageKey="heroOnboarding" style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={['rgba(59,36,22,0.95)', 'rgba(59,36,22,0.6)', 'rgba(59,36,22,0.1)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroRow}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
            <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
          </Pressable>
          <AppText variant="display" color="#FFFFFF" style={styles.title}>
            Shop
          </AppText>
          <View style={styles.icons}>
            <Pressable onPress={toggleSearch} hitSlop={10} accessibilityRole="button" accessibilityLabel={showSearch ? 'Close search' : 'Search products'}>
              <Ionicons name={showSearch ? 'close' : 'search'} size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable onPress={() => navigation.navigate('Cart')} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Open cart, ${cartCount} items`}>
              <Ionicons name="cart-outline" size={26} color="#FFFFFF" />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
              </View>
            </Pressable>
          </View>
        </View>
        <Text style={styles.subtitle}>Authentic pieces. Rich culture.{'\n'}Made for you.</Text>
      </View>

      {showSearch && (
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={DARK} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search products…"
            placeholderTextColor="#8A7566"
            autoFocus
            returnKeyType="search"
            underlineColorAndroid="transparent"
            style={styles.searchInput}
            accessibilityLabel="Search products"
          />
          {query !== '' && (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={MUTED} />
            </Pressable>
          )}
        </View>
      )}

      {products.loading && products.data.length === 0 ? (
        <LoadingState label="Loading products…" />
      ) : products.error && products.data.length === 0 ? (
        <ErrorState message="We couldn't load the shop. Check your connection and try again." onRetry={products.reload} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(p) => p.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.grid}
          ListHeaderComponent={header}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          windowSize={7}
          removeClippedSubviews
          renderItem={({ item }) => (
            <ProductTile
              product={item}
              isFav={data.favorites.includes(item.id)}
              onOpen={() => navigation.navigate('ProductDetails', { productId: item.id })}
              onFav={() => toggleFavorite(item.id)}
              onAdd={() => add(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No results"
              message="Try removing a filter or searching for something else."
              actionLabel={activeCount > 0 ? 'Clear all filters' : undefined}
              onAction={activeCount > 0 ? clearAll : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },

  // Hero
  hero: { paddingHorizontal: SIDE, paddingBottom: 18, backgroundColor: BROWN, overflow: 'hidden' },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  back: { marginLeft: -6, marginRight: 10 },
  title: { flex: 1, fontSize: 34, lineHeight: 42 },
  icons: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D2691E',
  },
  badgeText: { fontFamily: 'Outfit_700Bold', fontSize: 10, lineHeight: 12, color: '#FFFFFF' },
  subtitle: {
    marginTop: 8,
    marginLeft: 28,
    fontFamily: 'Outfit_500Medium',
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.95)',
  },

  // Search
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    marginHorizontal: SIDE,
    marginTop: 12,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: '#EFE3D2',
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    paddingVertical: 0,
    fontFamily: 'Outfit_500Medium',
    fontSize: 14,
    color: DARK,
    borderWidth: 0,
    // @ts-ignore web only: remove the browser focus outline
    outlineStyle: 'none',
  },

  // Chips
  chips: { gap: 10, paddingHorizontal: SIDE, paddingTop: 16 },
  chip: {
    height: 40,
    minWidth: 44,
    paddingHorizontal: 16,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EBDDC9',
  },
  chipOn: { backgroundColor: BROWN },
  chipText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: DARK },

  // Toolbar, panel, active filters
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE, marginTop: 14 },
  count: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: MUTED },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    backgroundColor: '#FBF6EE',
  },
  filterBtnText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, color: DARK },
  panel: { marginHorizontal: SIDE, marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: '#FBF6EE', borderWidth: 1, borderColor: CARD_BORDER },
  panelLabel: { fontFamily: 'Outfit_700Bold', fontSize: 12, color: MUTED, marginBottom: 8, marginTop: 4 },
  panelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  option: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#EBDDC9' },
  optionOn: { backgroundColor: BROWN },
  optionText: { fontFamily: 'Outfit_600SemiBold', fontSize: 12, color: DARK },
  activeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: SIDE, marginTop: 10 },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 220,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#EFE3D2',
  },
  activeChipText: { fontFamily: 'Outfit_500Medium', fontSize: 12, color: DARK, flexShrink: 1 },
  clearAll: { fontFamily: 'Outfit_700Bold', fontSize: 12, color: '#B5651D', textDecorationLine: 'underline' },

  // Grid
  grid: { paddingBottom: 24, flexGrow: 1 },
  gridRow: { gap: GAP, paddingHorizontal: SIDE, marginTop: GAP },
  card: {
    flex: 1,
    maxWidth: '50%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FBF6EE',
    borderWidth: 1,
    borderColor: CARD_BORDER,
  },
  imgWrap: { height: 140, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  body: { padding: 12 },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(59,36,22,0.6)',
  },
  tags: { fontFamily: 'Outfit_500Medium', fontSize: 11, lineHeight: 16, color: MUTED, marginTop: 2 },
  price: { fontFamily: 'Outfit_800ExtraBold', fontSize: 16, color: DARK, marginTop: 6, marginBottom: 8 },
  addBtn: {
    height: 38,
    borderRadius: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: BROWN,
  },
  addText: { fontFamily: 'Outfit_700Bold', fontSize: 12, color: '#F7F0E5' },
});

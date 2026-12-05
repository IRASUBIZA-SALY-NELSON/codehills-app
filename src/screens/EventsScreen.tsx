import React, { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { EventCard } from '../components/EventCard';
import { SearchBar } from '../components/SearchBar';
import { ChipRow, Chip } from '../components/Chip';
import { AppText } from '../components/AppText';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { colors, radius } from '../theme';
import { useRootNav } from '../hooks/useRootNav';
import { useEvents } from '../hooks/useResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { DEFAULT_EVENT_FILTERS, EventFilters, eventMonthKey, filterEvents, isPastEvent } from '../utils/listFilters';
import { monthLabel } from '../utils/eventDates';
import type { EventItem } from '../types';

const PRICES: { id: EventFilters['price']; label: string }[] = [
  { id: 'all', label: 'Any price' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
];

/** Events grouped by month; recurring events without a date, then TBA, at the end. */
function groupByMonth(items: EventItem[]) {
  const sections: { key: string; title: string; data: EventItem[] }[] = [];
  const regular: EventItem[] = [];
  const tba: EventItem[] = [];
  for (const e of items) {
    const key = eventMonthKey(e);
    if (!key) {
      (e.dateStatus === 'recurring' ? regular : tba).push(e);
      continue;
    }
    const last = sections[sections.length - 1];
    if (last?.key === key) last.data.push(e);
    else sections.push({ key, title: monthLabel(key), data: [e] });
  }
  if (regular.length) sections.push({ key: 'regular', title: 'Regular events', data: regular });
  if (tba.length) sections.push({ key: 'tba', title: 'Date to be announced', data: tba });
  return sections;
}

/** Screen 12: researched Rwanda events (Dec 2026 – Dec 2027) with search and filters. */
export default function EventsScreen() {
  const navigation = useRootNav();
  const events = useEvents();
  const [search, setSearch] = useState('');
  const query = useDebouncedValue(search);
  const [filters, setFilters] = useState<EventFilters>(DEFAULT_EVENT_FILTERS);
  const [panelOpen, setPanelOpen] = useState(false);
  // Computed once per visit; past events drop off the next time the screen opens.
  const [now] = useState(() => new Date());

  const upcoming = useMemo(() => events.data.filter((e) => !isPastEvent(e, now)), [events.data, now]);

  // Filter options come from the events themselves.
  const categories = useMemo(() => ['All', ...Array.from(new Set(upcoming.map((e) => e.category)))], [upcoming]);
  const months = useMemo(
    () => Array.from(new Set(upcoming.map(eventMonthKey).filter((k): k is string => !!k))).sort(),
    [upcoming],
  );
  const districts = useMemo(
    () => Array.from(new Set(upcoming.map((e) => e.district).filter((d): d is string => !!d))).sort(),
    [upcoming],
  );

  const visible = useMemo(() => filterEvents(events.data, { ...filters, query }, now), [events.data, filters, query, now]);
  const sections = useMemo(() => groupByMonth(visible), [visible]);

  const set = (patch: Partial<EventFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const extraFilters = (filters.month !== 'All' ? 1 : 0) + (filters.district !== 'All' ? 1 : 0) + (filters.price !== 'all' ? 1 : 0);
  const anyFilter = extraFilters > 0 || filters.category !== 'All' || query.length > 0;
  const clearAll = () => {
    setFilters(DEFAULT_EVENT_FILTERS);
    setSearch('');
  };

  return (
    <Screen>
      <ScreenHeader
        title="Upcoming Events"
        subtitle="Festivals, holidays, sport and culture in Rwanda"
        showBack
        onBack={() => navigation.navigate('Main', { screen: 'Home' })}
      />
      {events.loading ? (
        <LoadingState />
      ) : events.error ? (
        <ErrorState message={events.error} onRetry={events.reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(e) => e.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View>
              <SearchBar value={search} onChangeText={setSearch} placeholder="Search events or venues" />
              <View style={styles.chips}>
                <ChipRow options={categories} value={filters.category} onChange={(c) => set({ category: c })} />
              </View>
              <View style={styles.toolbar}>
                <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite">
                  {visible.length} {visible.length === 1 ? 'event' : 'events'}
                </AppText>
                <View style={styles.toolbarRight}>
                  {anyFilter && (
                    <Pressable onPress={clearAll} hitSlop={8} accessibilityRole="button">
                      <AppText variant="small" color={colors.caramel} style={styles.clear}>
                        Clear all
                      </AppText>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => setPanelOpen((v) => !v)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: panelOpen }}
                    accessibilityLabel={`Filters${extraFilters ? `, ${extraFilters} active` : ''}`}
                    hitSlop={{ top: 4, bottom: 4 }}
                    style={styles.filterBtn}
                  >
                    <Ionicons name="options-outline" size={16} color={colors.chocolate} />
                    <AppText variant="small" style={{ marginLeft: 6 }}>
                      Filters{extraFilters ? ` (${extraFilters})` : ''}
                    </AppText>
                  </Pressable>
                </View>
              </View>
              {panelOpen && (
                <View style={styles.panel}>
                  <AppText variant="caption" color={colors.muted} style={styles.panelLabel}>
                    Month
                  </AppText>
                  <View style={styles.wrap}>
                    <Chip label="Any month" selected={filters.month === 'All'} onPress={() => set({ month: 'All' })} />
                    {months.map((m) => (
                      <Chip key={m} label={monthLabel(m)} selected={filters.month === m} onPress={() => set({ month: m })} />
                    ))}
                  </View>
                  {districts.length > 0 && (
                    <>
                      <AppText variant="caption" color={colors.muted} style={styles.panelLabel}>
                        District
                      </AppText>
                      <View style={styles.wrap}>
                        <Chip label="Anywhere" selected={filters.district === 'All'} onPress={() => set({ district: 'All' })} />
                        {districts.map((d) => (
                          <Chip key={d} label={d} selected={filters.district === d} onPress={() => set({ district: d })} />
                        ))}
                      </View>
                    </>
                  )}
                  <AppText variant="caption" color={colors.muted} style={styles.panelLabel}>
                    Price
                  </AppText>
                  <View style={styles.wrap}>
                    {PRICES.map((p) => (
                      <Chip key={p.id} label={p.label} selected={filters.price === p.id} onPress={() => set({ price: p.id })} />
                    ))}
                  </View>
                </View>
              )}
            </View>
          }
          renderSectionHeader={({ section }) => (
            <AppText variant="subheading" style={styles.section} accessibilityRole="header">
              {section.title}
            </AppText>
          )}
          renderItem={({ item }) => (
            <EventCard event={item} onPress={() => navigation.navigate('EventDetails', { eventId: item.id })} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="calendar-outline"
              title={anyFilter ? 'No events match' : 'No upcoming events'}
              message={anyFilter ? 'Try another search or filter.' : 'Check back soon.'}
              actionLabel={anyFilter ? 'Clear filters' : undefined}
              onAction={anyFilter ? clearAll : undefined}
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1 },
  chips: { marginTop: 10, marginHorizontal: -20 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  toolbarRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  clear: { textDecorationLine: 'underline', fontFamily: 'Outfit_700Bold' },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  panel: { marginTop: 10, padding: 14, borderRadius: radius.md, backgroundColor: '#FBF6EE', borderWidth: 1, borderColor: colors.border },
  panelLabel: { marginTop: 6, marginBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  section: { marginTop: 18, marginBottom: 10 },
});

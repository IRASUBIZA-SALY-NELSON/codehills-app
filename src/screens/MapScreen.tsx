import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Screen } from '../components/Screen';
import { ScreenHeader } from '../components/ScreenHeader';
import { ChipRow } from '../components/Chip';
import { RwandaMap } from '../components/RwandaMap';
import { DestinationCard } from '../components/DestinationCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { colors } from '../theme';
import { AppText } from '../components/AppText';
import { useRootNav } from '../hooks/useRootNav';
import { useApp } from '../hooks/AppContext';
import { useDestinations } from '../hooks/useResource';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { SearchBar } from '../components/SearchBar';
import { filterPlaces } from '../utils/listFilters';

const CATEGORY_ORDER = ['Nature', 'Lakes', 'Culture', 'City'];

/** Screen 11: map of Rwanda with markers, category filters and destination cards. */
export default function MapScreen() {
  const navigation = useRootNav();
  const { data, toggleSavedPlace } = useApp();
  const destinations = useDestinations();
  const [filter, setFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [search, setSearch] = useState('');
  const query = useDebouncedValue(search);

  // Only offer categories that have places.
  const filters = useMemo(() => {
    const present = new Set(destinations.data.map((d) => d.category));
    return ['All', ...CATEGORY_ORDER.filter((c) => present.has(c as never))];
  }, [destinations.data]);

  const visible = useMemo(
    () => filterPlaces(destinations.data, { query, category: filter }),
    [destinations.data, filter, query],
  );

  const selected = visible.find((d) => d.id === selectedId);

  return (
    <Screen>
      <ScreenHeader title="Explore Rwanda" subtitle={`${destinations.data.length} places to discover`} showBack />
      <View style={styles.search}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search places or districts" />
      </View>
      <View style={styles.chips}>
        <ChipRow options={filters} value={filter} onChange={(f) => { setFilter(f); setSelectedId(undefined); }} />
      </View>

      {destinations.loading ? (
        <LoadingState />
      ) : destinations.error ? (
        <ErrorState message={destinations.error} onRetry={destinations.reload} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <RwandaMap
            destinations={visible}
            selectedId={selectedId}
            onSelect={setSelectedId}
            height={270}
          />
          <AppText variant="caption" color={colors.muted} style={styles.note} accessibilityLiveRegion="polite">
            {visible.length} {visible.length === 1 ? 'place' : 'places'}
            {query || filter !== 'All' ? ' match' : ''}
          </AppText>

          {/* Tapping a pin shows that place right under the map. */}
          {selected ? (
            <View style={{ marginTop: 10 }}>
              <DestinationCard
                destination={selected}
                selected
                saved={data.savedPlaces.includes(selected.id)}
                onToggleSaved={() => toggleSavedPlace(selected.id)}
                onPress={() => navigation.navigate('DestinationDetails', { destinationId: selected.id })}
              />
            </View>
          ) : null}

          <View style={{ marginTop: 14 }}>
            {visible.length === 0 ? (
              <EmptyState
                icon="location-outline"
                title="No places found"
                message="Try another search or category."
                actionLabel="Clear filters"
                onAction={() => {
                  setFilter('All');
                  setSearch('');
                }}
              />
            ) : (
              visible.filter((d) => d.id !== selectedId).map((d) => (
                <DestinationCard
                  key={d.id}
                  destination={d}
                  selected={d.id === selectedId}
                  saved={data.savedPlaces.includes(d.id)}
                  onToggleSaved={() => toggleSavedPlace(d.id)}
                  onPress={() => {
                    setSelectedId(d.id);
                    navigation.navigate('DestinationDetails', { destinationId: d.id });
                  }}
                />
              ))
            )}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: 20, marginBottom: 10 },
  chips: { marginBottom: 12 },
  scroll: { paddingHorizontal: 20, paddingBottom: 24 },
  note: { marginTop: 8, marginLeft: 4 },
});

import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../AppText';
import { TextField } from '../TextField';
import { Chip } from '../Chip';
import { colors, radius } from '../../theme';
import { formatRwf } from '../../utils/format';
import { breakEven, parseRwf, suggestPrice } from '../../utils/businessMath';

const MARGINS = [20, 30, 50, 100];

/** Works out the cost of one unit, a suggested price and the monthly break-even point, in RWF. */
export function PriceCalculator() {
  const [materials, setMaterials] = useState('');
  const [labour, setLabour] = useState('');
  const [fixed, setFixed] = useState('');
  const [units, setUnits] = useState('');
  const [margin, setMargin] = useState(30);

  const result = useMemo(() => {
    const input = {
      materialsRwf: parseRwf(materials),
      labourRwf: parseRwf(labour),
      monthlyFixedRwf: parseRwf(fixed),
      unitsPerMonth: parseRwf(units),
    };
    const price = suggestPrice(input, margin);
    return { price, even: breakEven(price.priceRwf, price.variableCostRwf, input.monthlyFixedRwf) };
  }, [materials, labour, fixed, units, margin]);

  const ready = parseRwf(materials) + parseRwf(labour) > 0 && parseRwf(units) > 0;

  return (
    <View style={styles.card}>
      <AppText variant="subheading">Price and break-even calculator</AppText>
      <AppText variant="small" color={colors.muted} style={styles.intro}>
        Enter your own numbers in RWF. Nothing here leaves your phone.
      </AppText>
      <TextField label="Materials for one item (RWF)" value={materials} onChangeText={setMaterials} keyboardType="number-pad" placeholder="e.g. 2,000" />
      <TextField label="Labour for one item, including your time (RWF)" value={labour} onChangeText={setLabour} keyboardType="number-pad" placeholder="e.g. 1,000" />
      <TextField label="Monthly fixed costs: rent, transport, phone (RWF)" value={fixed} onChangeText={setFixed} keyboardType="number-pad" placeholder="e.g. 30,000" />
      <TextField label="Items you expect to make each month" value={units} onChangeText={setUnits} keyboardType="number-pad" placeholder="e.g. 60" />

      <AppText variant="caption" color={colors.muted} style={styles.label}>
        Profit margin
      </AppText>
      <View style={styles.chips}>
        {MARGINS.map((m) => (
          <Chip key={m} label={`${m}%`} selected={margin === m} onPress={() => setMargin(m)} />
        ))}
      </View>

      {ready ? (
        <View style={styles.result} accessibilityLiveRegion="polite">
          <Row label="Cost of one item" value={formatRwf(result.price.unitCostRwf)} />
          <Row label="Suggested price" value={formatRwf(result.price.priceRwf)} strong />
          <Row label="Profit per item" value={formatRwf(result.price.profitPerUnitRwf)} />
          <View style={styles.divider} />
          {result.even.unitsPerMonth == null ? (
            <AppText variant="small" color={colors.danger}>
              At this price each sale loses money. Raise the price or lower your costs.
            </AppText>
          ) : (
            <AppText variant="small">
              Sell at least <AppText variant="small" style={styles.bold}>{result.even.unitsPerMonth} items a month</AppText> (
              {formatRwf(result.even.revenueRwf ?? 0)}) to cover your fixed costs.
            </AppText>
          )}
        </View>
      ) : (
        <AppText variant="small" color={colors.muted} style={styles.hint}>
          Fill in the cost of one item and how many you make to see your price.
        </AppText>
      )}
      <AppText variant="caption" color={colors.muted} style={styles.hint}>
        Compare with prices in your local market before you decide.
      </AppText>
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <AppText variant="small" color={colors.muted}>{label}</AppText>
      <AppText variant={strong ? 'subheading' : 'body'}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, marginBottom: 14 },
  intro: { marginTop: 4, marginBottom: 12 },
  label: { marginBottom: 8, marginLeft: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  result: { marginTop: 14, padding: 12, borderRadius: radius.md, backgroundColor: colors.cream },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
  bold: { fontFamily: 'Outfit_700Bold' },
  hint: { marginTop: 10 },
});

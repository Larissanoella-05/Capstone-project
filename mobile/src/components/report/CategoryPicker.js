import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../context/LanguageContext.js';
import { CATEGORIES } from '../../lib/format.js';
import { colors, fonts, radius } from '../../theme.js';
import { formStyles } from './formStyles.js';

/** "What is the problem?": one radio option per fault category. */
export default function CategoryPicker({ value, onChange, error }) {
  const t = useT();
  return (
    <View style={{ gap: 12 }}>
      <Text style={formStyles.question}>{t('What is the problem?')}</Text>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {CATEGORIES.map((item) => {
          const active = value === item.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(item.value)}
              style={[styles.option, active && styles.optionActive]}
            >
              <View style={[styles.radio, active && { borderColor: colors.accent }]}>
                {active ? <View style={styles.radioDot} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionLabel}>{t(item.label)}</Text>
                <Text style={styles.optionHint}>{t(item.hint)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={formStyles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
    backgroundColor: colors.white,
  },
  optionActive: { borderColor: colors.accent, backgroundColor: colors.tint },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.ash,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  optionLabel: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
  optionHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});

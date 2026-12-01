import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useT } from '../../context/LanguageContext.js';
import { accuracyText } from '../../lib/guestReport.js';
import { colors, fonts, radius } from '../../theme.js';
import { Panel } from '../Bits.js';
import MapView from '../MapView.js';
import { formStyles } from './formStyles.js';
import FormLabel from './FormLabel.js';

/** "Where is the fault?": the phone's location with a small map, and a written description of the place. */
export default function LocationPanel({
  point,
  markers,
  locating,
  note,
  onFindMe,
  placeText,
  onPlaceChange,
  error,
}) {
  const t = useT();
  return (
    <Panel style={styles.panel}>
      <View style={styles.head}>
        <Feather name="map-pin" size={18} color={colors.accent} />
        <Text style={styles.title}>{t('Where is the fault?')}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: locating }}
        disabled={locating}
        onPress={onFindMe}
        style={({ pressed }) => [styles.locate, (locating || pressed) && { opacity: 0.75 }]}
      >
        <Feather name="crosshair" size={18} color={colors.onAccent} />
        <Text style={styles.locateText}>
          {locating
            ? t('Finding your location…')
            : point
              ? t('Update my location')
              : t('Use my location')}
        </Text>
      </Pressable>
      {point ? (
        <View accessibilityLiveRegion="polite" style={{ gap: 2 }}>
          <Text style={styles.found}>{t('Location found')}</Text>
          <Text style={formStyles.hint}>{accuracyText(point.accuracyM, t)}</Text>
          <Text style={formStyles.hint}>
            {t('If the fault is somewhere else, describe where below.')}
          </Text>
        </View>
      ) : null}
      {note ? (
        <Text accessibilityRole="alert" style={formStyles.error}>
          {t(note)}
        </Text>
      ) : null}
      {point ? (
        <MapView
          markers={markers}
          interactive={false}
          height={160}
          label={t('Map showing the location your phone found')}
        />
      ) : null}
      <View style={{ gap: 8 }}>
        <FormLabel optional={Boolean(point)}>{t('Describe the place')}</FormLabel>
        <TextInput
          value={placeText}
          onChangeText={onPlaceChange}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
          placeholder={t('For example: near the blue gate, Kibenga cell')}
          placeholderTextColor={colors.ash}
          accessibilityLabel={t('Describe the place')}
          style={[formStyles.field, styles.placeField, error && formStyles.fieldInvalid]}
        />
        {error ? (
          <Text accessibilityRole="alert" style={formStyles.error}>
            {error}
          </Text>
        ) : (
          <Text style={formStyles.hint}>
            {t('Village, cell, a landmark, or the house number.')}
          </Text>
        )}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.black, fontSize: 18, color: colors.ink },
  locate: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius,
    backgroundColor: colors.accent,
  },
  locateText: { fontFamily: fonts.bold, fontSize: 15, color: colors.onAccent },
  found: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  placeField: { minHeight: 72 },
});

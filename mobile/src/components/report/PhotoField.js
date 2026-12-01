import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../context/LanguageContext.js';
import { colors, fonts, radius } from '../../theme.js';
import { Button, Eyebrow } from '../Bits.js';
import { formStyles } from './formStyles.js';
import FormLabel from './FormLabel.js';

/** An optional photo: take or choose one, see it, remove it. `picker` comes from `usePhotoPicker`. */
export default function PhotoField({ picker, error }) {
  const t = useT();
  const { photo, busy } = picker;
  const message = error ?? picker.error;
  return (
    <View style={{ gap: 8 }}>
      <FormLabel optional>{t('Photo')}</FormLabel>
      {photo ? (
        <View style={styles.row}>
          <Image
            source={{ uri: photo.uri }}
            accessibilityLabel={t('Selected fault photo')}
            style={styles.thumb}
          />
          <Text numberOfLines={1} style={styles.name}>
            {photo.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Remove photo')}
            onPress={picker.remove}
            style={styles.remove}
          >
            <Feather name="x" size={18} color={colors.ink} />
          </Pressable>
        </View>
      ) : busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.muted} />
          <Eyebrow>{t('Preparing photo…')}</Eyebrow>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button
            label={t('Take photo')}
            tone="outline"
            icon="camera"
            onPress={() => picker.choose('camera')}
            style={styles.button}
          />
          <Button
            label={t('Choose photo')}
            tone="outline"
            icon="image"
            onPress={() => picker.choose('library')}
            style={styles.button}
          />
        </View>
      )}
      {message ? <Text style={formStyles.error}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
    backgroundColor: colors.white,
    padding: 8,
  },
  thumb: { width: 64, height: 64, borderRadius: radius },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  remove: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
  },
  busy: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
    backgroundColor: colors.white,
  },
  button: { flex: 1, paddingHorizontal: 8, borderStyle: 'dashed' },
});

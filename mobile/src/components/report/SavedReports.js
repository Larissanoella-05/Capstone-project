import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../../context/LanguageContext.js';
import { colors, fonts } from '../../theme.js';
import { Panel } from '../Bits.js';

/** The guest reports kept on this phone, each opening its private tracking page. */
export default function SavedReports({ reports }) {
  const t = useT();
  const router = useRouter();
  if (reports.length === 0) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.title}>{t('Reports from this phone')}</Text>
      <Panel>
        {reports.map((item, index) => (
          <Pressable
            key={item.token}
            accessibilityRole="link"
            accessibilityLabel={t('Track report {reference}', { reference: item.reference })}
            onPress={() =>
              router.push({ pathname: '/guest/track/[token]', params: { token: item.token } })
            }
            style={[styles.row, index > 0 && styles.rule]}
          >
            <Text style={styles.ref}>#{item.reference}</Text>
            <Text style={styles.track}>{t('Track')}</Text>
          </Pressable>
        ))}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  rule: { borderTopWidth: 1, borderTopColor: colors.line },
  ref: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  track: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accent },
});

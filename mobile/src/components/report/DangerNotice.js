import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '../../context/LanguageContext.js';
import { colors, fonts, radius } from '../../theme.js';

/** The warning that a live wire is an emergency for the 2727 line, not for this pilot. */
export default function DangerNotice() {
  const t = useT();
  return (
    <View style={styles.box}>
      <Feather name="alert-triangle" size={18} color={colors.danger} style={{ marginTop: 2 }} />
      <Text style={styles.text}>
        {t('If you can see a fallen, sparking or exposed wire, stay away from it and call')}{' '}
        <Text style={{ fontFamily: fonts.bold }}>2727</Text>{' '}
        {t('now. This report is for the pilot and is not an emergency line.')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius,
    backgroundColor: colors.white,
    padding: 16,
  },
  text: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.ink },
});

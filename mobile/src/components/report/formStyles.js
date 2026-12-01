import { StyleSheet } from 'react-native';
import { colors, fonts, radius } from '../../theme.js';

/** Text styles shared by the customer and guest report forms. */
export const formStyles = StyleSheet.create({
  title: { fontFamily: fonts.black, fontSize: 26, color: colors.ink },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  question: { fontFamily: fonts.black, fontSize: 18, color: colors.ink },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  multiline: { minHeight: 110 },
  fieldInvalid: { borderColor: colors.danger },
  error: { fontFamily: fonts.semibold, fontSize: 14, color: colors.danger },
});

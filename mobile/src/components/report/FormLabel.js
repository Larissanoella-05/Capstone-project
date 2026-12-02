import { View } from 'react-native';
import { useT } from '../../context/LanguageContext.js';
import { Eyebrow } from '../Bits.js';
import { formStyles } from './formStyles.js';

/** A field's small heading, with "Optional" on the right when the field may be left empty. */
export default function FormLabel({ children, optional }) {
  const t = useT();
  return (
    <View style={formStyles.labelRow}>
      <Eyebrow>{children}</Eyebrow>
      {optional ? <Eyebrow>{t('Optional')}</Eyebrow> : null}
    </View>
  );
}

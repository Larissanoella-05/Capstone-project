import { Text, TextInput, View } from 'react-native';
import { Button } from '../../src/components/Bits.js';
import { Screen } from '../../src/components/Shell.js';
import { FormError } from '../../src/components/States.js';
import CategoryPicker from '../../src/components/report/CategoryPicker.js';
import DangerNotice from '../../src/components/report/DangerNotice.js';
import FormLabel from '../../src/components/report/FormLabel.js';
import LocationPanel from '../../src/components/report/LocationPanel.js';
import PhotoField from '../../src/components/report/PhotoField.js';
import SavedReports from '../../src/components/report/SavedReports.js';
import { formStyles } from '../../src/components/report/formStyles.js';
import { useT } from '../../src/context/LanguageContext.js';
import { useGuestReportForm } from '../../src/hooks/useGuestReportForm.js';
import { colors } from '../../src/theme.js';

/** The report form for someone without an account. The logic is in `useGuestReportForm`; this draws it. */
export default function GuestReport() {
  const t = useT();
  const form = useGuestReportForm();
  const { values, setValue, errors } = form;

  const footer = (
    <View style={{ gap: 8 }}>
      <Button
        label={form.submitting ? t('Sending…') : t('Send report')}
        onPress={form.send}
        disabled={form.submitting || form.photo.busy}
        style={{ minHeight: 54 }}
      />
      {form.slow ? (
        <Text accessibilityLiveRegion="polite" style={formStyles.hint}>
          {t('Waking the server, this can take up to a minute…')}
        </Text>
      ) : null}
    </View>
  );

  return (
    <Screen footer={footer} insetBottom>
      <View>
        <Text accessibilityRole="header" style={formStyles.title}>
          {t('Report a fault')}
        </Text>
        <Text style={formStyles.hint}>{t('No account needed. It takes about a minute.')}</Text>
      </View>

      <DangerNotice />

      <CategoryPicker
        value={values.category}
        onChange={(category) => setValue('category', category, 'category')}
        error={errors.category}
      />

      <LocationPanel
        point={form.point}
        markers={form.markers}
        locating={form.locating}
        note={form.locationNote}
        onFindMe={form.findMe}
        placeText={values.placeText}
        onPlaceChange={(text) => setValue('placeText', text, 'location')}
        error={errors.location}
      />

      <View style={{ gap: 8 }}>
        <FormLabel>{t('Your phone number')}</FormLabel>
        <TextInput
          value={values.contactPhone}
          onChangeText={(text) => setValue('contactPhone', text, 'contactPhone')}
          keyboardType="phone-pad"
          autoComplete="tel"
          placeholder="078 123 4567"
          placeholderTextColor={colors.ash}
          accessibilityLabel={t('Your phone number')}
          style={[formStyles.field, errors.contactPhone && formStyles.fieldInvalid]}
        />
        {errors.contactPhone ? (
          <Text style={formStyles.error}>{errors.contactPhone}</Text>
        ) : (
          <Text style={formStyles.hint}>
            {t(
              'We use it to text you updates about this fault only, and so the technician can call you.'
            )}
          </Text>
        )}
      </View>

      <View style={{ gap: 8 }}>
        <FormLabel optional>{t('What happened?')}</FormLabel>
        <TextInput
          value={values.description}
          onChangeText={(text) => setValue('description', text)}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          placeholder={t('Describe the problem')}
          placeholderTextColor={colors.ash}
          accessibilityLabel={t('What happened?')}
          style={[
            formStyles.field,
            formStyles.multiline,
            errors.description && formStyles.fieldInvalid,
          ]}
        />
        {errors.description ? <Text style={formStyles.error}>{errors.description}</Text> : null}
      </View>

      <View style={{ gap: 8 }}>
        <FormLabel optional>{t('Meter number')}</FormLabel>
        <TextInput
          value={values.claimedMeter}
          onChangeText={(text) => setValue('claimedMeter', text, 'claimedMeter')}
          keyboardType="number-pad"
          autoComplete="off"
          accessibilityLabel={t('Meter number')}
          style={[formStyles.field, errors.claimedMeter && formStyles.fieldInvalid]}
        />
        {errors.claimedMeter ? (
          <Text style={formStyles.error}>{errors.claimedMeter}</Text>
        ) : (
          <Text style={formStyles.hint}>
            {t(
              'Printed on your meter and on your token receipt. It helps us match your report; it is not checked.'
            )}
          </Text>
        )}
      </View>

      <PhotoField picker={form.photo} error={errors.photo} />

      <FormError>{form.formError}</FormError>

      <SavedReports reports={form.saved} />
    </Screen>
  );
}

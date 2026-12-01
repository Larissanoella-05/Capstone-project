import { useT } from '../../../src/context/LanguageContext.js';
import { translateErrors } from '../../../../shared/i18n.js';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Eyebrow, KeyRow, Panel } from '../../../src/components/Bits.js';
import { Screen } from '../../../src/components/Shell.js';
import { FormError } from '../../../src/components/States.js';
import CategoryPicker from '../../../src/components/report/CategoryPicker.js';
import DangerNotice from '../../../src/components/report/DangerNotice.js';
import FormLabel from '../../../src/components/report/FormLabel.js';
import PhotoField from '../../../src/components/report/PhotoField.js';
import { formStyles } from '../../../src/components/report/formStyles.js';
import { useAuth } from '../../../src/context/AuthContext.js';
import { useApi } from '../../../src/hooks/useApi.js';
import { usePhotoPicker } from '../../../src/hooks/usePhotoPicker.js';
import { api } from '../../../src/lib/api.js';
import { CATEGORY_LABEL, locationLine } from '../../../src/lib/format.js';
import { STEP_NAMES, validateStep } from '../../../src/lib/reportSteps.js';
import { colors, fonts, radius } from '../../../src/theme.js';

/** The three-step report for a signed-in customer: what is wrong, the details, then a review. */
export default function ReportFault() {
  const t = useT();
  const { user } = useAuth();
  const router = useRouter();
  const locations = useApi('/service-locations');

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState(user.phone ?? '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const picker = usePhotoPicker();

  const location = locations.data?.serviceLocations?.[0];
  const form = { category, description, contactPhone, hasLocation: Boolean(location) };

  function goBack() {
    setErrors({});
    setFormError('');
    if (step === 1) router.navigate('/customer');
    else setStep(step - 1);
  }

  async function send() {
    const nextErrors = translateErrors(t, validateStep(3, form));
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) {
      setStep(nextErrors.category ? 1 : 2);
      return;
    }

    setSubmitting(true);
    try {
      const { fault } = await api('/faults', {
        method: 'POST',
        body: {
          category,
          description: description.trim(),
          contactPhone: contactPhone.trim(),
          serviceLocationId: location?.id,
          photo: picker.photo?.dataUrl,
        },
      });
      router.replace(`/customer/submitted/${fault.id}`);
      // Tab screens stay mounted, so the next visit would show this report and a disabled button.
      setStep(1);
      setCategory('');
      setDescription('');
      picker.remove();
      setErrors({});
      setSubmitting(false);
    } catch (error) {
      setFormError(error.message);
      setSubmitting(false);
    }
  }

  function onContinue() {
    if (step === 3) {
      send();
      return;
    }
    const nextErrors = translateErrors(t, validateStep(step, form));
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length === 0) setStep(step + 1);
  }

  const footer = (
    <Button
      label={step === 3 ? (submitting ? 'Sending…' : 'Send report') : 'Continue'}
      onPress={onContinue}
      disabled={submitting || picker.busy || (step > 1 && !location)}
      style={{ minHeight: 54 }}
    />
  );

  return (
    <Screen footer={footer}>
      <View style={styles.headRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={step === 1 ? t('Back to home') : t('Back to the previous step')}
          onPress={goBack}
          style={styles.back}
        >
          <Feather name="chevron-left" size={22} color={colors.ink} />
        </Pressable>
        <View>
          <Text accessibilityRole="header" style={styles.title}>
            {t('Report a fault')}
          </Text>
          <Text style={styles.stepNote}>
            {t('Step {step} of {total}', { step, total: STEP_NAMES.length })} ·{' '}
            {t(STEP_NAMES[step - 1])}
          </Text>
        </View>
      </View>

      <View accessibilityElementsHidden style={styles.segments}>
        {STEP_NAMES.map((name, index) => (
          <View
            key={name}
            style={[styles.segment, index < step && { backgroundColor: colors.accent }]}
          />
        ))}
      </View>

      {step === 1 ? (
        <CategoryPicker
          value={category}
          onChange={(value) => {
            setCategory(value);
            setErrors((current) => ({ ...current, category: undefined }));
          }}
          error={errors.category}
        />
      ) : null}

      {step === 2 ? (
        <>
          <Panel style={styles.locationCard}>
            {locations.loading ? (
              <Eyebrow>Loading your service location…</Eyebrow>
            ) : location ? (
              <>
                <View style={styles.locationTop}>
                  <Eyebrow>
                    {t('Registered location · Meter {number}', { number: location.meterNumber })}
                  </Eyebrow>
                  <Text style={styles.auto}>{t('Auto')}</Text>
                </View>
                <Text style={styles.locationLine}>{locationLine(location)}</Text>
                <Text style={styles.locationNote}>
                  {t('Your registered service location is added to this report automatically.')}
                </Text>
              </>
            ) : (
              <Text style={[formStyles.error, { fontSize: 14 }]}>
                {locations.error?.message ||
                  t('No registered service location was found for your account.')}
              </Text>
            )}
          </Panel>

          <View style={{ gap: 8 }}>
            <FormLabel optional>What happened?</FormLabel>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder={t(
                'For example: electricity went off suddenly, the neighbours still have power.'
              )}
              placeholderTextColor={colors.ash}
              accessibilityLabel={t('Description')}
              style={[
                formStyles.field,
                formStyles.multiline,
                errors.description && formStyles.fieldInvalid,
              ]}
            />
            {errors.description ? <Text style={formStyles.error}>{errors.description}</Text> : null}
          </View>

          <PhotoField picker={picker} error={errors.photo} />

          <View style={{ gap: 8 }}>
            <Eyebrow>Contact phone</Eyebrow>
            <TextInput
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              accessibilityLabel={t('Contact phone')}
              style={[formStyles.field, errors.contactPhone && formStyles.fieldInvalid]}
            />
            {errors.contactPhone ? (
              <Text style={formStyles.error}>{errors.contactPhone}</Text>
            ) : null}
          </View>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Panel style={{ paddingHorizontal: 16, paddingVertical: 4 }}>
            <KeyRow label="Type">{CATEGORY_LABEL[category]}</KeyRow>
            <KeyRow label="Location">
              {locationLine(location)} · {t('Meter {number}', { number: location?.meterNumber })}
            </KeyRow>
            <KeyRow label="Contact phone">{contactPhone.trim() || '—'}</KeyRow>
            <KeyRow label="Description" last={!picker.photo}>
              {description.trim() || t('No description given.')}
            </KeyRow>
            {picker.photo ? (
              <Image
                source={{ uri: picker.photo.uri }}
                accessibilityLabel={t('Selected fault photo')}
                style={styles.reviewPhoto}
              />
            ) : null}
          </Panel>

          <DangerNotice />
        </>
      ) : null}

      <FormError>{formError}</FormError>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius,
    backgroundColor: colors.white,
  },
  title: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  stepNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.line },
  locationCard: { padding: 16, gap: 4 },
  locationTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  auto: {
    overflow: 'hidden',
    borderRadius: radius,
    backgroundColor: colors.tint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.accent,
  },
  locationLine: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  locationNote: { marginTop: 4, fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  reviewPhoto: { width: 96, height: 96, marginVertical: 10, borderRadius: radius },
});

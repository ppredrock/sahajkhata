/**
 * Onboarding - Welcome Screen with Language Selection
 *
 * The first thing a shopkeeper sees when opening the app.
 * Features a warm, welcoming design with big language selection buttons.
 * Selecting a language sets it in i18n and settings store, then navigates forward.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useSettingsStore } from '@/src/stores/useSettingsStore';
import { BigButton } from '@/src/components/ui/BigButton';

export default function WelcomeScreen() {
  const router = useRouter();
  const { i18n } = useTranslation();
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const handleSelectLanguage = (lang: 'hi' | 'en') => {
    setLanguage(lang);
    i18n.changeLanguage(lang);
    router.push('/onboarding/setup-shop');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        {/* Top section with branding */}
        <View style={styles.brandSection}>
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons
              name="notebook-outline"
              size={80}
              color={colors.primary}
            />
          </View>

          <Text style={styles.titleHindi}>सहज खाता</Text>
          <Text style={styles.titleEnglish}>Sahaj Khata</Text>

          <View style={styles.taglineContainer}>
            <Text style={styles.taglineHindi}>आपकी डिजिटल डायरी</Text>
            <Text style={styles.taglineEnglish}>Your digital diary</Text>
          </View>
        </View>

        {/* Language selection */}
        <View style={styles.languageSection}>
          <Text style={styles.chooseLanguageHindi}>अपनी भाषा चुनें</Text>
          <Text style={styles.chooseLanguageEnglish}>Choose your language</Text>

          <View style={styles.buttonContainer}>
            <BigButton
              title="हिंदी"
              onPress={() => handleSelectLanguage('hi')}
              variant="primary"
              icon="translate"
            />

            <View style={styles.buttonGap} />

            <BigButton
              title="English"
              onPress={() => handleSelectLanguage('en')}
              variant="secondary"
              icon="translate"
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  brandSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  titleHindi: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: 40,
    lineHeight: 52,
    color: colors.primary,
    textAlign: 'center',
  },
  titleEnglish: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  taglineContainer: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  taglineHindi: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
    textAlign: 'center',
  },
  taglineEnglish: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  languageSection: {
    alignItems: 'center',
    paddingBottom: spacing.md,
  },
  chooseLanguageHindi: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  chooseLanguageEnglish: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  buttonContainer: {
    width: '100%',
  },
  buttonGap: {
    height: spacing.md,
  },
});

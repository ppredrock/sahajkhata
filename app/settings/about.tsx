/**
 * About Screen
 *
 * Displays app information, branding, and version details.
 * Clean, centered layout with warm design.
 */

import React from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useSettingsStore } from '@/src/stores/useSettingsStore';

const APP_VERSION = '1.0.0';

export default function AboutScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const language = useSettingsStore((s) => s.language);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel={t('back')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('about')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        {/* Logo / Icon */}
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons
              name="notebook-outline"
              size={56}
              color={colors.primary}
            />
          </View>
        </View>

        {/* App Name */}
        <Text style={styles.appNameHindi}>सहज खाता</Text>
        <Text style={styles.appNameEnglish}>Sahaj Khata</Text>

        {/* Tagline */}
        <Text style={styles.tagline}>
          {language === 'hi' ? 'आपकी डिजिटल डायरी' : 'Your digital diary'}
        </Text>

        {/* Version */}
        <View style={styles.versionBadge}>
          <Text style={styles.versionText}>
            {t('version')} {APP_VERSION}
          </Text>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Made with love */}
        <Text style={styles.madeWithLove}>
          {language === 'hi'
            ? 'भारतीय दुकानदारों के लिए प्यार से बनाया गया'
            : 'Made with love for Indian shopkeepers'}
        </Text>

        {/* Info cards */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name="cellphone"
              size={20}
              color={colors.textSecondary}
              style={styles.infoIcon}
            />
            <Text style={styles.infoText}>
              {language === 'hi'
                ? 'ऑफलाइन फर्स्ट - इंटरनेट की जरूरत नहीं'
                : 'Offline first - no internet needed'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name="shield-check-outline"
              size={20}
              color={colors.textSecondary}
              style={styles.infoIcon}
            />
            <Text style={styles.infoText}>
              {language === 'hi'
                ? 'आपका डेटा आपके फोन में सुरक्षित है'
                : 'Your data stays safe on your phone'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name="translate"
              size={20}
              color={colors.textSecondary}
              style={styles.infoIcon}
            />
            <Text style={styles.infoText}>
              {language === 'hi'
                ? 'हिंदी और अंग्रेजी में उपलब्ध'
                : 'Available in Hindi and English'}
            </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.text,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  logoContainer: {
    marginBottom: spacing.lg,
  },
  logoCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appNameHindi: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: 36,
    lineHeight: 44,
    color: colors.primary,
    textAlign: 'center',
  },
  appNameEnglish: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.h3,
    lineHeight: lineHeight.h3,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  tagline: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  versionBadge: {
    backgroundColor: colors.muted,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginTop: spacing.md,
  },
  versionText: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: colors.primaryLight,
    marginVertical: spacing.xl,
    borderRadius: 1,
  },
  madeWithLove: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    width: '100%',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  infoIcon: {
    marginRight: spacing.md,
  },
  infoText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    flex: 1,
  },
});

/**
 * Language Settings Screen
 *
 * Two large selection cards for Hindi and English.
 * Current selection is highlighted with a check mark.
 * Includes a live preview showing how text looks in each language.
 */

import React, { useCallback } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useSettingsStore } from '@/src/stores/useSettingsStore';

export default function LanguageSettingsScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation('common');
  const { t: ts } = useTranslation('settings');

  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const handleSelectLanguage = useCallback(
    (lang: 'hi' | 'en') => {
      setLanguage(lang);
      i18n.changeLanguage(lang);
    },
    [setLanguage, i18n],
  );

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
        <Text style={styles.headerTitle}>{ts('language')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        {/* Hindi Card */}
        <TouchableOpacity
          style={[
            styles.langCard,
            language === 'hi' && styles.langCardActive,
          ]}
          onPress={() => handleSelectLanguage('hi')}
          activeOpacity={0.7}
          accessibilityRole="radio"
          accessibilityState={{ selected: language === 'hi' }}
          accessibilityLabel="Hindi"
        >
          <View style={styles.langCardContent}>
            <Text style={styles.langScript}>अ</Text>
            <View style={styles.langTextContainer}>
              <Text style={[styles.langTitle, language === 'hi' && styles.langTitleActive]}>
                हिंदी
              </Text>
              <Text style={styles.langSubtitle}>Hindi</Text>
            </View>
          </View>
          {language === 'hi' && (
            <View style={styles.checkContainer}>
              <MaterialCommunityIcons name="check-circle" size={28} color={colors.primary} />
            </View>
          )}
        </TouchableOpacity>

        {/* English Card */}
        <TouchableOpacity
          style={[
            styles.langCard,
            language === 'en' && styles.langCardActive,
          ]}
          onPress={() => handleSelectLanguage('en')}
          activeOpacity={0.7}
          accessibilityRole="radio"
          accessibilityState={{ selected: language === 'en' }}
          accessibilityLabel="English"
        >
          <View style={styles.langCardContent}>
            <Text style={styles.langScript}>A</Text>
            <View style={styles.langTextContainer}>
              <Text style={[styles.langTitle, language === 'en' && styles.langTitleActive]}>
                English
              </Text>
              <Text style={styles.langSubtitle}>अंग्रेजी</Text>
            </View>
          </View>
          {language === 'en' && (
            <View style={styles.checkContainer}>
              <MaterialCommunityIcons name="check-circle" size={28} color={colors.primary} />
            </View>
          )}
        </TouchableOpacity>

        {/* Preview Section */}
        <View style={styles.previewSection}>
          <Text style={styles.previewTitle}>
            {language === 'hi' ? 'पूर्वावलोकन' : 'Preview'}
          </Text>
          <View style={styles.previewCard}>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>{t('tabs.galla')}</Text>
              <Text style={styles.previewValue}>{t('rupee')} 12,500</Text>
            </View>
            <View style={styles.previewDivider} />
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>{t('inflow')}</Text>
              <Text style={[styles.previewValue, { color: colors.income }]}>
                + {t('rupee')} 8,000
              </Text>
            </View>
            <View style={styles.previewDivider} />
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>{t('outflow')}</Text>
              <Text style={[styles.previewValue, { color: colors.expense }]}>
                - {t('rupee')} 3,500
              </Text>
            </View>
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  langCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  langCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  langScript: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: 36,
    lineHeight: 44,
    color: colors.primary,
    width: 48,
    textAlign: 'center',
    marginRight: spacing.md,
  },
  langTextContainer: {
    justifyContent: 'center',
  },
  langTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
    color: colors.text,
  },
  langTitleActive: {
    color: colors.primaryDark,
  },
  langSubtitle: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  checkContainer: {
    marginLeft: spacing.md,
  },
  previewSection: {
    marginTop: spacing.xl,
  },
  previewTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  previewDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  previewLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
  },
  previewValue: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
});

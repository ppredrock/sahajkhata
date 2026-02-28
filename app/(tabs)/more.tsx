/**
 * More Tab - Settings & Navigation Hub
 *
 * Full-featured More menu with:
 * - Shop name header
 * - Quick toggles for privacy mode and language
 * - Navigation to all settings and feature screens
 * - Bilingual labels
 */

import React, { useCallback } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';
import { useSettingsStore } from '@/src/stores/useSettingsStore';

// ---------------------------------------------------------------------------
// Menu Item Component
// ---------------------------------------------------------------------------

interface MenuItemProps {
  icon: string;
  iconColor?: string;
  label: string;
  sublabel?: string;
  onPress: () => void;
}

function MenuItem({ icon, iconColor = colors.primary, label, sublabel, onPress }: MenuItemProps) {
  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.6}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.menuIconContainer, { backgroundColor: iconColor + '18' }]}>
        <MaterialCommunityIcons name={icon as any} size={22} color={iconColor} />
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuLabel}>{label}</Text>
        {sublabel ? <Text style={styles.menuSublabel}>{sublabel}</Text> : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function MoreScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation('common');
  const { t: ts } = useTranslation('settings');

  const language = useSettingsStore((s) => s.language);
  const shopName = useSettingsStore((s) => s.shopName);
  const ownerName = useSettingsStore((s) => s.ownerName);
  const privacyMode = useSettingsStore((s) => s.privacyMode);
  const setPrivacyMode = useSettingsStore((s) => s.setPrivacyMode);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const isPrivacyOn = privacyMode !== 'normal';

  const handlePrivacyToggle = useCallback(
    (value: boolean) => {
      setPrivacyMode(value ? 'hide_balances' : 'normal');
    },
    [setPrivacyMode],
  );

  const handleLanguageToggle = useCallback(() => {
    const newLang = language === 'hi' ? 'en' : 'hi';
    setLanguage(newLang);
    i18n.changeLanguage(newLang);
  }, [language, setLanguage, i18n]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.shopIconContainer}>
            <MaterialCommunityIcons name="store" size={28} color={colors.textOnPrimary} />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.shopName} numberOfLines={1}>
              {shopName || t('appName')}
            </Text>
            {ownerName ? (
              <Text style={styles.ownerName} numberOfLines={1}>
                {ownerName}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Toggles */}
        <Text style={styles.sectionTitle}>{t('quickToggles')}</Text>
        <View style={styles.card}>
          {/* Privacy Mode Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <MaterialCommunityIcons
                name={isPrivacyOn ? 'eye-off' : 'eye'}
                size={22}
                color={colors.secondary}
                style={styles.toggleIcon}
              />
              <Text style={styles.toggleLabel}>{t('privacyMode')}</Text>
            </View>
            <Switch
              value={isPrivacyOn}
              onValueChange={handlePrivacyToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={isPrivacyOn ? colors.primary : colors.muted}
            />
          </View>

          <View style={styles.divider} />

          {/* Language Toggle */}
          <TouchableOpacity
            style={styles.toggleRow}
            onPress={handleLanguageToggle}
            activeOpacity={0.6}
          >
            <View style={styles.toggleInfo}>
              <MaterialCommunityIcons
                name="translate"
                size={22}
                color={colors.secondary}
                style={styles.toggleIcon}
              />
              <Text style={styles.toggleLabel}>{t('language')}</Text>
            </View>
            <View style={styles.langBadge}>
              <Text style={styles.langBadgeText}>
                {language === 'hi' ? 'Hi' : 'En'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Menu */}
        <Text style={styles.sectionTitle}>{t('menu')}</Text>
        <View style={styles.card}>
          <MenuItem
            icon="chart-bar"
            iconColor={colors.primary}
            label={t('monthlyReport')}
            onPress={() => router.push('/reports/monthly-snapshot')}
          />
          <View style={styles.divider} />
          <MenuItem
            icon="account-group-outline"
            iconColor={colors.secondary}
            label={t('contacts')}
            onPress={() => router.push('/contacts')}
          />
          <View style={styles.divider} />
          <MenuItem
            icon="bell-outline"
            iconColor={colors.warning}
            label={t('reminders')}
            onPress={() => router.push('/settings/reminders')}
          />
          <View style={styles.divider} />
          <MenuItem
            icon="file-pdf-box"
            iconColor={colors.error}
            label={t('exportPdf')}
            onPress={() => router.push('/reports/export')}
          />
        </View>

        {/* Settings */}
        <Text style={styles.sectionTitle}>{ts('title')}</Text>
        <View style={styles.card}>
          <MenuItem
            icon="cloud-upload-outline"
            iconColor={colors.secondary}
            label={t('backupSync')}
            onPress={() => router.push('/settings/backup')}
          />
          <View style={styles.divider} />
          <MenuItem
            icon="shield-lock-outline"
            iconColor={colors.primary}
            label={t('privacySecurity')}
            onPress={() => router.push('/settings/privacy')}
          />
          <View style={styles.divider} />
          <MenuItem
            icon="translate"
            iconColor={colors.secondary}
            label={t('language')}
            onPress={() => router.push('/settings/language')}
          />
          <View style={styles.divider} />
          <MenuItem
            icon="information-outline"
            iconColor={colors.textSecondary}
            label={t('about')}
            onPress={() => router.push('/settings/about')}
          />
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.text,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  headerTextContainer: {
    flex: 1,
  },
  shopName: {
    fontFamily: fontFamily.bold,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.h2,
    lineHeight: lineHeight.h2,
    color: colors.textOnPrimary,
  },
  ownerName: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textMuted,
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    lineHeight: lineHeight.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  toggleIcon: {
    marginRight: spacing.md,
  },
  toggleLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  langBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  langBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.bodySmall,
    color: colors.primary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 38,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  menuSublabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});

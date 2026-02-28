/**
 * Settings - Main Menu Screen
 *
 * Focused settings navigation when accessed directly via /settings.
 * Lists all settings categories with icons and bilingual labels.
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { colors } from '@/src/theme/colors';
import { fontFamily, fontWeight, fontSize, lineHeight } from '@/src/theme/typography';
import { spacing, borderRadius } from '@/src/theme/spacing';

// ---------------------------------------------------------------------------
// Menu Item
// ---------------------------------------------------------------------------

interface SettingsItemProps {
  icon: string;
  iconColor?: string;
  label: string;
  description?: string;
  onPress: () => void;
}

function SettingsItem({
  icon,
  iconColor = colors.primary,
  label,
  description,
  onPress,
}: SettingsItemProps) {
  return (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={onPress}
      activeOpacity={0.6}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.itemIconContainer, { backgroundColor: iconColor + '18' }]}>
        <MaterialCommunityIcons name={icon as any} size={22} color={iconColor} />
      </View>
      <View style={styles.itemTextContainer}>
        <Text style={styles.itemLabel}>{label}</Text>
        {description ? (
          <Text style={styles.itemDescription}>{description}</Text>
        ) : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function SettingsIndexScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const { t: ts } = useTranslation('settings');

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
        <Text style={styles.headerTitle}>{ts('title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <SettingsItem
            icon="bell-outline"
            iconColor={colors.warning}
            label={t('reminders')}
            onPress={() => router.push('/settings/reminders')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="cloud-upload-outline"
            iconColor={colors.secondary}
            label={t('backupSync')}
            onPress={() => router.push('/settings/backup')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="shield-lock-outline"
            iconColor={colors.primary}
            label={t('privacySecurity')}
            onPress={() => router.push('/settings/privacy')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="translate"
            iconColor={colors.secondary}
            label={t('language')}
            onPress={() => router.push('/settings/language')}
          />
          <View style={styles.divider} />
          <SettingsItem
            icon="file-pdf-box"
            iconColor={colors.error}
            label={t('exportPdf')}
            onPress={() => router.push('/reports/export')}
          />
          <View style={styles.divider} />
          <SettingsItem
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 38,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  itemIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  itemTextContainer: {
    flex: 1,
  },
  itemLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  itemDescription: {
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

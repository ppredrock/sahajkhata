/**
 * Backup & Sync Settings Screen
 *
 * Allows users to:
 *   - Toggle auto-backup (daily local backup)
 *   - Toggle Firebase sync (with sign-in flow)
 *   - Manually create a backup
 *   - Restore from a backup
 *   - Export data as PDF (navigates to export screen)
 *   - View last backup date and sync status
 *
 * All labels are bilingual (Hindi / English).
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useSyncStore } from '@/src/stores/useSyncStore';
import {
  createBackup,
  restoreFromBackup,
  getBackupInfo,
  listAvailableBackups,
} from '@/src/services/backupService';
import { fullSync } from '@/src/firebase/syncEngine';
import { isFirebaseAvailable } from '@/src/firebase/config';
import { signInAnonymously } from '@/src/firebase/auth';
import { formatDateTime } from '@/src/utils/date';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function BackupSettingsScreen() {
  const router = useRouter();
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');

  // Settings
  const language = useSettingsStore((s) => s.language);
  const autoBackupEnabled = useSettingsStore((s) => s.autoBackupEnabled);
  const firebaseSyncEnabled = useSettingsStore((s) => s.firebaseSyncEnabled);
  const setAutoBackupEnabled = useSettingsStore((s) => s.setAutoBackupEnabled);
  const setFirebaseSyncEnabled = useSettingsStore(
    (s) => s.setFirebaseSyncEnabled,
  );

  // Sync state
  const isSyncing = useSyncStore((s) => s.isSyncing);
  const lastSyncTime = useSyncStore((s) => s.lastSyncTime);
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const syncError = useSyncStore((s) => s.syncError);

  // Local state
  const [lastBackupDate, setLastBackupDate] = useState<Date | undefined>();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isSyncingManual, setIsSyncingManual] = useState(false);

  // -----------------------------------------------------------------
  // Load backup info on mount
  // -----------------------------------------------------------------

  useEffect(() => {
    getBackupInfo().then(({ lastBackupDate: date }) => {
      setLastBackupDate(date);
    });
  }, []);

  // -----------------------------------------------------------------
  // Auto-backup toggle
  // -----------------------------------------------------------------

  const handleAutoBackupToggle = useCallback(
    (value: boolean) => {
      setAutoBackupEnabled(value);
      if (value) {
        // Immediately create a backup when enabled
        handleManualBackup();
      }
    },
    [setAutoBackupEnabled],
  );

  // -----------------------------------------------------------------
  // Firebase sync toggle
  // -----------------------------------------------------------------

  const handleFirebaseSyncToggle = useCallback(
    async (value: boolean) => {
      if (value) {
        // Check if Firebase is available
        const available = await isFirebaseAvailable();
        if (!available) {
          Alert.alert(
            language === 'hi'
              ? 'Firebase उपलब्ध नहीं'
              : 'Firebase Not Available',
            language === 'hi'
              ? 'Cloud sync के लिए Firebase सेटअप आवश्यक है। अभी ऐप ऑफलाइन मोड में काम करेगा।'
              : 'Firebase setup is required for cloud sync. The app will continue working in offline mode.',
            [
              {
                text: language === 'hi' ? 'ठीक है' : 'OK',
                onPress: () => setFirebaseSyncEnabled(false),
              },
            ],
          );
          return;
        }

        // Attempt anonymous sign-in
        try {
          const userId = await signInAnonymously();
          if (userId) {
            setFirebaseSyncEnabled(true);
            Alert.alert(
              language === 'hi' ? 'सिंक चालू' : 'Sync Enabled',
              language === 'hi'
                ? 'आपका डेटा अब Cloud में सिंक होगा।'
                : 'Your data will now sync to the cloud.',
            );
          } else {
            Alert.alert(
              language === 'hi' ? 'साइन इन विफल' : 'Sign In Failed',
              language === 'hi'
                ? 'Cloud sync शुरू नहीं हो सका। बाद में प्रयास करें।'
                : 'Could not start cloud sync. Please try again later.',
            );
          }
        } catch (error) {
          console.warn('[SahajKhata] Firebase sign-in failed:', error);
          Alert.alert(
            language === 'hi' ? 'त्रुटि' : 'Error',
            language === 'hi'
              ? 'साइन इन में समस्या हुई।'
              : 'There was a problem signing in.',
          );
        }
      } else {
        setFirebaseSyncEnabled(false);
      }
    },
    [language, setFirebaseSyncEnabled],
  );

  // -----------------------------------------------------------------
  // Manual backup
  // -----------------------------------------------------------------

  const handleManualBackup = useCallback(async () => {
    if (isBackingUp) return;
    setIsBackingUp(true);

    try {
      const backupPath = await createBackup();
      const { lastBackupDate: date } = await getBackupInfo();
      setLastBackupDate(date);

      Alert.alert(
        language === 'hi' ? 'बैकअप पूरा' : 'Backup Complete',
        language === 'hi'
          ? 'आपका डेटा सफलतापूर्वक बैकअप हो गया।'
          : 'Your data has been backed up successfully.',
      );
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unknown error';
      Alert.alert(
        language === 'hi' ? 'बैकअप विफल' : 'Backup Failed',
        language === 'hi'
          ? `बैकअप में समस्या: ${msg}`
          : `Backup failed: ${msg}`,
      );
    } finally {
      setIsBackingUp(false);
    }
  }, [isBackingUp, language]);

  // -----------------------------------------------------------------
  // Restore from backup
  // -----------------------------------------------------------------

  const handleRestore = useCallback(async () => {
    if (isRestoring) return;

    try {
      const backups = await listAvailableBackups();

      if (backups.length === 0) {
        Alert.alert(
          language === 'hi' ? 'कोई बैकअप नहीं' : 'No Backups Found',
          language === 'hi'
            ? 'कोई बैकअप फाइल नहीं मिली।'
            : 'No backup files were found.',
        );
        return;
      }

      // Use the most recent backup
      const latestBackup = backups[0];

      Alert.alert(
        language === 'hi' ? 'रिस्टोर करें?' : 'Restore Backup?',
        language === 'hi'
          ? `यह आपका मौजूदा डेटा बदल देगा। बैकअप: ${latestBackup.date}\n\nक्या आप जारी रखना चाहते हैं?`
          : `This will replace your current data with the backup from: ${latestBackup.date}\n\nDo you want to continue?`,
        [
          {
            text: language === 'hi' ? 'रद्द करें' : 'Cancel',
            style: 'cancel',
          },
          {
            text: language === 'hi' ? 'रिस्टोर' : 'Restore',
            style: 'destructive',
            onPress: async () => {
              setIsRestoring(true);
              try {
                await restoreFromBackup(latestBackup.path);
                Alert.alert(
                  language === 'hi' ? 'रिस्टोर पूरा' : 'Restore Complete',
                  language === 'hi'
                    ? 'डेटा रिस्टोर हो गया। कृपया ऐप रीस्टार्ट करें।'
                    : 'Data restored successfully. Please restart the app.',
                );
              } catch (error) {
                const msg =
                  error instanceof Error ? error.message : 'Unknown error';
                Alert.alert(
                  language === 'hi' ? 'रिस्टोर विफल' : 'Restore Failed',
                  msg,
                );
              } finally {
                setIsRestoring(false);
              }
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        language === 'hi' ? 'त्रुटि' : 'Error',
        language === 'hi'
          ? 'बैकअप लिस्ट लोड नहीं हो सकी।'
          : 'Could not load backup list.',
      );
    }
  }, [isRestoring, language]);

  // -----------------------------------------------------------------
  // Manual sync
  // -----------------------------------------------------------------

  const handleManualSync = useCallback(async () => {
    if (isSyncingManual || isSyncing) return;
    setIsSyncingManual(true);

    try {
      const result = await fullSync();

      if (result.errors.length > 0) {
        Alert.alert(
          language === 'hi' ? 'सिंक में समस्या' : 'Sync Issues',
          result.errors.join('\n'),
        );
      } else {
        Alert.alert(
          language === 'hi' ? 'सिंक पूरा' : 'Sync Complete',
          language === 'hi'
            ? `${result.pushed} भेजे, ${result.pulled} प्राप्त`
            : `${result.pushed} pushed, ${result.pulled} pulled`,
        );
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unknown error';
      Alert.alert(
        language === 'hi' ? 'सिंक विफल' : 'Sync Failed',
        msg,
      );
    } finally {
      setIsSyncingManual(false);
    }
  }, [isSyncingManual, isSyncing, language]);

  // -----------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel={tc('back')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('backup')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Backup Section ─────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'बैकअप' : 'BACKUP'}
        </Text>
        <View style={styles.card}>
          {/* Auto Backup Toggle */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="backup-restore"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>
                  {language === 'hi' ? 'ऑटो बैकअप' : 'Auto Backup'}
                </Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'रोज़ाना ऑटोमैटिक बैकअप'
                    : 'Daily automatic backup'}
                </Text>
              </View>
            </View>
            <Switch
              value={autoBackupEnabled}
              onValueChange={handleAutoBackupToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={autoBackupEnabled ? colors.primary : colors.muted}
            />
          </View>

          <View style={styles.divider} />

          {/* Manual Backup */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleManualBackup}
            disabled={isBackingUp}
            activeOpacity={0.6}
          >
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="content-save-outline"
                size={22}
                color={colors.secondary}
                style={styles.settingIcon}
              />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>
                  {language === 'hi' ? 'अभी बैकअप करें' : 'Backup Now'}
                </Text>
                {lastBackupDate && (
                  <Text style={styles.settingDescription}>
                    {language === 'hi' ? 'आखिरी: ' : 'Last: '}
                    {formatDateTime(lastBackupDate)}
                  </Text>
                )}
              </View>
            </View>
            {isBackingUp ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color={colors.textMuted}
              />
            )}
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Restore */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleRestore}
            disabled={isRestoring}
            activeOpacity={0.6}
          >
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="database-import-outline"
                size={22}
                color={colors.warning}
                style={styles.settingIcon}
              />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>
                  {language === 'hi' ? 'बैकअप से रिस्टोर' : 'Restore from Backup'}
                </Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'पिछले बैकअप से डेटा वापस लाएं'
                    : 'Restore data from a previous backup'}
                </Text>
              </View>
            </View>
            {isRestoring ? (
              <ActivityIndicator size="small" color={colors.warning} />
            ) : (
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color={colors.textMuted}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* ─── Cloud Sync Section ────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'क्लाउड सिंक' : 'CLOUD SYNC'}
        </Text>
        <View style={styles.card}>
          {/* Firebase Sync Toggle */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="cloud-sync-outline"
                size={22}
                color={colors.primary}
                style={styles.settingIcon}
              />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>
                  {language === 'hi' ? 'Cloud सिंक' : 'Cloud Sync'}
                </Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'Firebase से डेटा सिंक करें'
                    : 'Sync data with Firebase'}
                </Text>
              </View>
            </View>
            <Switch
              value={firebaseSyncEnabled}
              onValueChange={handleFirebaseSyncToggle}
              trackColor={{ false: colors.mutedDark, true: colors.primaryLight }}
              thumbColor={
                firebaseSyncEnabled ? colors.primary : colors.muted
              }
            />
          </View>

          {firebaseSyncEnabled && (
            <>
              <View style={styles.divider} />

              {/* Sync Now */}
              <TouchableOpacity
                style={styles.settingRow}
                onPress={handleManualSync}
                disabled={isSyncingManual || isSyncing}
                activeOpacity={0.6}
              >
                <View style={styles.settingInfo}>
                  <MaterialCommunityIcons
                    name="sync"
                    size={22}
                    color={colors.secondary}
                    style={styles.settingIcon}
                  />
                  <View style={styles.settingTextContainer}>
                    <Text style={styles.settingLabel}>
                      {language === 'hi' ? 'अभी सिंक करें' : 'Sync Now'}
                    </Text>
                    {lastSyncTime && (
                      <Text style={styles.settingDescription}>
                        {language === 'hi' ? 'आखिरी: ' : 'Last: '}
                        {formatDateTime(new Date(lastSyncTime))}
                      </Text>
                    )}
                  </View>
                </View>
                {isSyncingManual || isSyncing ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={22}
                    color={colors.textMuted}
                  />
                )}
              </TouchableOpacity>

              {/* Sync Status */}
              <View style={styles.divider} />
              <View style={styles.syncStatusContainer}>
                <View style={styles.syncStatusRow}>
                  <Text style={styles.syncStatusLabel}>
                    {language === 'hi' ? 'बाकी एंट्री' : 'Pending'}
                  </Text>
                  <View style={styles.syncBadge}>
                    <Text style={styles.syncBadgeText}>{pendingCount}</Text>
                  </View>
                </View>
                {syncError && (
                  <Text style={styles.syncErrorText}>
                    {language === 'hi' ? 'त्रुटि: ' : 'Error: '}
                    {syncError}
                  </Text>
                )}
              </View>
            </>
          )}
        </View>

        {/* ─── Export Section ─────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          {language === 'hi' ? 'एक्सपोर्ट' : 'EXPORT'}
        </Text>
        <View style={styles.card}>
          {/* Export PDF */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => router.push('/reports/export')}
            activeOpacity={0.6}
          >
            <View style={styles.settingInfo}>
              <MaterialCommunityIcons
                name="file-pdf-box"
                size={22}
                color={colors.error}
                style={styles.settingIcon}
              />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>
                  {language === 'hi' ? 'PDF एक्सपोर्ट' : 'Export as PDF'}
                </Text>
                <Text style={styles.settingDescription}>
                  {language === 'hi'
                    ? 'गल्ला और उधार रिपोर्ट बनाएं'
                    : 'Generate Galla & Udhar reports'}
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.textMuted}
            />
          </TouchableOpacity>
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
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  settingIcon: {
    marginRight: spacing.md,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontFamily: fontFamily.medium,
    fontWeight: fontWeight.medium,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  settingDescription: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 38,
  },
  syncStatusContainer: {
    paddingVertical: spacing.md,
    paddingLeft: 38,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  syncStatusLabel: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.bodySmall,
    color: colors.textSecondary,
  },
  syncBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    minWidth: 28,
    alignItems: 'center',
  },
  syncBadgeText: {
    fontFamily: fontFamily.semiBold,
    fontWeight: fontWeight.semiBold,
    fontSize: fontSize.caption,
    color: colors.primary,
  },
  syncErrorText: {
    fontFamily: fontFamily.regular,
    fontWeight: fontWeight.regular,
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.error,
    marginTop: spacing.xs,
  },
  bottomSpacer: {
    height: spacing.xxl,
  },
});

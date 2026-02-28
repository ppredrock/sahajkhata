import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';

// English locale files
import enCommon from './locales/en/common.json';
import enGalla from './locales/en/galla.json';
import enUdhar from './locales/en/udhar.json';
import enContacts from './locales/en/contacts.json';
import enSettings from './locales/en/settings.json';
import enReminders from './locales/en/reminders.json';
import enReports from './locales/en/reports.json';
import enShare from './locales/en/share.json';

// Hindi locale files
import hiCommon from './locales/hi/common.json';
import hiGalla from './locales/hi/galla.json';
import hiUdhar from './locales/hi/udhar.json';
import hiContacts from './locales/hi/contacts.json';
import hiSettings from './locales/hi/settings.json';
import hiReminders from './locales/hi/reminders.json';
import hiReports from './locales/hi/reports.json';
import hiShare from './locales/hi/share.json';

// Detect device language - use Hindi if device is set to Hindi, otherwise English
const deviceLocale = Localization.getLocales()[0]?.languageCode ?? 'en';
const detectedLanguage = deviceLocale === 'hi' ? 'hi' : 'en';

export const defaultNS = 'common';
export const resources = {
  en: {
    common: enCommon,
    galla: enGalla,
    udhar: enUdhar,
    contacts: enContacts,
    settings: enSettings,
    reminders: enReminders,
    reports: enReports,
    share: enShare,
  },
  hi: {
    common: hiCommon,
    galla: hiGalla,
    udhar: hiUdhar,
    contacts: hiContacts,
    settings: hiSettings,
    reminders: hiReminders,
    reports: hiReports,
    share: hiShare,
  },
} as const;

i18n.use(initReactI18next).init({
  resources,
  lng: detectedLanguage,
  fallbackLng: 'en',
  defaultNS,
  ns: ['common', 'galla', 'udhar', 'contacts', 'settings', 'reminders', 'reports', 'share'],
  interpolation: {
    escapeValue: false, // React already escapes values
  },
  compatibilityJSON: 'v4',
});

export default i18n;

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { commonI18n } from './common.i18n'
import { introTranslations } from '../features/intro/intro.i18n'
import { ledTranslations } from '../features/led/led.i18n'
import { armTranslations } from '../features/arm/arm.i18n'
import { audioTranslations } from '../features/audio/audio.i18n'
import { micTranslations } from '../features/mic/mic.i18n'
import { cameraTranslations } from '../features/camera/camera.i18n'
import { askmeTranslations } from '../features/askme/askme.i18n'
import { gestureTranslations } from '../features/gesture/gesture.i18n'
import { getItem, setItem, STORAGE_KEYS } from '../services/storage/storage'

export const defaultNS = 'common'

export const resources = {
  vi: {
    common: {
      ...commonI18n.vi,
      intro: introTranslations.vi,
      led: ledTranslations.vi,
      arm: armTranslations.vi,
      audio: audioTranslations.vi,
      mic: micTranslations.vi,
      camera: cameraTranslations.vi,
      askme: askmeTranslations.vi,
      gesture: gestureTranslations.vi,
    },
  },
  en: {
    common: {
      ...commonI18n.en,
      intro: introTranslations.en,
      led: ledTranslations.en,
      arm: armTranslations.en,
      audio: audioTranslations.en,
      mic: micTranslations.en,
      camera: cameraTranslations.en,
      askme: askmeTranslations.en,
      gesture: gestureTranslations.en,
    },
  },
} as const

const resolveInitialLanguage = (): 'vi' | 'en' => {
  return getItem(STORAGE_KEYS.LANGUAGE, 'vi') === 'en' ? 'en' : 'vi'
}

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveInitialLanguage(),
  fallbackLng: 'en',
  defaultNS,
  interpolation: {
    escapeValue: false,
  },
})

document.documentElement.lang = i18n.language

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng
  setItem(STORAGE_KEYS.LANGUAGE, lng)
})

export { i18n }

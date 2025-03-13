import { defineStore } from "pinia";

export const useSettingsStore = defineStore("settings", {
  state: () => ({
    currencyCode: "EUR",
    currencyCodes: ["EUR", "USD", "GBP", "CAD", "AUD", "NZD", "CHF"] as const,
    locale: "en-US",
    colors: {
      good: "#2fab0a",
      bad: "#dd0a0a",
      neutral: "#ffa500",
    },
    alarmPriceAbove: 999999999999,
    alarmPriceBelow: 0,
    alarmSounds: {
      Alarm: "alarm.mp3",
      Beep: "beep.mp3",
      Buzzer: "buzzer.mp3",
    },
    alarmSoundAbove: "Alarm",
    alarmSoundBelow: "Buzzer",
    enable: { alarmSoundAbove: true, alarmSoundBelow: true },
    updateInterval: 5000,
  }),

  actions: {
    setCurrency(currency: string) {
      this.currencyCode = currency;
    },
    setLocale(locale: string) {
      this.locale = locale;
    },
    setColor(type: "good" | "bad" | "neutral", color: string) {
      this.colors[type] = color;
    },
  },
});

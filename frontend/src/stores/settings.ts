import { defineStore } from "pinia";
import { formatPrice } from "../helpers/Price";
import { ref } from "vue";

// Move constants outside the store
const DEFAULT_UPDATE_INTERVAL = 1; // Update interval in minutes
const DEFAULT_ALARM_PRICE_ABOVE = 999999999999;
const DEFAULT_ALARM_PRICE_BELOW = 0;

const DEFAULT_COLORS = {
  good: "#2fbb0a",
  bad: "#dd0a0a",
  neutral: "#ffa5bb",
} as const;

const DEFAULT_ALARM_SOUNDS = {
  Alarm: "alarm.mp3",
  Beep: "beep.mp3",
  Buzzer: "buzzer.mp3",
} as const;

// Add type for currency codes
type CurrencyCode = "EUR" | "USD" | "GBP" | "CAD" | "AUD" | "NZD" | "CHF";

// Add type for color types
type ColorType = "good" | "bad" | "neutral";

// Add interface for state
interface SettingsState {
  currencyCode: CurrencyCode;
  currencyCodes: readonly CurrencyCode[];
  locale: string;
  colors: Record<ColorType, string>;
  alarmPriceAbove: number;
  alarmPriceBelow: number;
  alarmSounds: Record<string, string>;
  alarmSoundAbove: string;
  alarmSoundBelow: string;
  enable: {
    alarmSoundAbove: boolean;
    alarmSoundBelow: boolean;
  };
  updateInterval: number;
  chartOptions: any; // Consider creating a proper type for chart options
}

export const useSettingsStore = defineStore("settings", {
  state: (): SettingsState => ({
    currencyCode: "EUR",
    currencyCodes: ["EUR", "USD", "GBP", "CAD", "AUD", "NZD", "CHF"] as const,
    locale: "en-US",
    colors: DEFAULT_COLORS,
    alarmPriceAbove: DEFAULT_ALARM_PRICE_ABOVE,
    alarmPriceBelow: DEFAULT_ALARM_PRICE_BELOW,
    alarmSounds: DEFAULT_ALARM_SOUNDS,
    alarmSoundAbove: "Alarm",
    alarmSoundBelow: "Buzzer",
    enable: { alarmSoundAbove: true, alarmSoundBelow: true },
    updateInterval: DEFAULT_UPDATE_INTERVAL,
    chartOptions: ref({}),
  }),

  actions: {
    setCurrency(currency: string) {
      this.currencyCode = currency as CurrencyCode;
    },
    setLocale(locale: string) {
      this.locale = locale;
    },
    setColor(type: ColorType, color: string) {
      this.colors[type] = color;
    },
  },

  getters: {
    chartOptions: (state) => {
      const baseOptions = {
        chart: {
          foreColor: state.colors.neutral,
          background: "transparent",
          id: "btc-price",
          toolbar: { show: false },
        },
        stroke: { curve: "smooth" },
        grid: { borderColor: state.colors.neutral },
        tooltip: {
          theme: "dark",
          x: { format: "dd MMM yyyy HH:mm" },
        },
        xaxis: {
          type: "datetime",
          labels: {
            color: state.colors.neutral,
            datetimeUTC: false,
          },
          axisBorder: { color: state.colors.neutral },
          axisTicks: { color: state.colors.neutral },
        },
        colors: [`${state.colors.neutral}55`],
        yaxis: {
          labels: {
            formatter: (value: number) =>
              formatPrice(value, state.currencyCode, state.locale),
          },
        },
      };

      return {
        ...baseOptions,
        annotations: {
          yaxis: [
            { y: null, borderColor: state.colors.good, strokeDashArray: 0 },
            { y: null, borderColor: state.colors.bad, strokeDashArray: 0 },
          ],
        },
      };
    },
  },

  // Enable persistence with custom plugin
  persist: {
    key: "btc-clock-settings",
  },
});

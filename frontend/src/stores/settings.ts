import { defineStore } from "pinia";
import { formatPrice } from "../helpers/Prics";
import { ref } from "vue";

const colors = {
  good: "#2fbb0a",
  bad: "#dd0a0a",
  neutral: "#ffa5bb",
};

export const useSettingsStore = defineStore("settings", {
  state: () => ({
    currencyCode: "EUR",
    currencyCodes: ["EUR", "USD", "GBP", "CAD", "AUD", "NZD", "CHF"] as const,
    locale: "en-US",
    colors,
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
    chartOptions: ref({}),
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

  getters: {
    chartOptions: (state) => {
      return {
        chart: {
          foreColor: state.colors.neutral,
          background: "transparent",
          id: "btc-price",
          toolbar: {
            show: false,
          },
        },
        stroke: {
          curve: "smooth",
        },
        grid: {
          borderColor: state.colors.neutral,
        },
        annotations: {
          yaxis: [
            {
              y: null,
              borderColor: state.colors.good,
              strokeDashArray: 0,
            },
            {
              y: null,
              borderColor: state.colors.bad,
              strokeDashArray: 0,
            },
          ],
        },
        tooltip: {
          theme: "dark",
          x: {
            format: "dd MMM yyyy HH:mm",
          },
        },
        xaxis: {
          type: "datetime",
          labels: {
            color: state.colors.neutral,
            datetimeUTC: false,
          },
          axisBorder: {
            color: state.colors.neutral,
          },
          axisTicks: {
            color: state.colors.neutral,
          },
        },
        colors: [`${state.colors.neutral}55`],
        yaxis: {
          labels: {
            formatter: (value: number) => {
              return formatPrice(value, state.currencyCode, state.locale);
            },
          },
        },
      };
    },
  },
});

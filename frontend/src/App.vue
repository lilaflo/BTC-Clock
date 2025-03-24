<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { useSettingsStore } from "./stores/settings";
import { get_current_btc_price as fetchBtcPrice } from "./BtcPriceFetcher";
import Settings from "./components/Settings.vue";

const settings = useSettingsStore();

const showSettings = ref(false);
const currentAudio = ref<HTMLAudioElement | null>(null);
const btcPrice = ref<number>(0);
const latestUpdate = ref<Date>(new Date());

const calculateNextUpdate = () => {
  const now = new Date();
  const minutes = now.getMinutes();
  const nextMinutes =
    Math.ceil(minutes / settings.updateInterval) * settings.updateInterval;
  const next = new Date(now);
  next.setMinutes(nextMinutes);
  next.setSeconds(1);
  next.setMilliseconds(0);
  return next.getTime() - now.getTime();
};

const scheduleNextUpdate = () => {
  const delay = calculateNextUpdate();
  setTimeout(async () => {
    await updatePrices();
    scheduleNextUpdate();
  }, delay);
};

const formatPrice = (price: number) => {
  return new Intl.NumberFormat(settings.locale, {
    style: "currency",
    currency: settings.currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

const numberFormat = (price: number) => {
  return new Intl.NumberFormat(settings.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

const chartOptions = ref({
  chart: {
    foreColor: settings.colors.neutral,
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
    borderColor: settings.colors.neutral,
  },
  annotations: {
    yaxis: [
      {
        y: settings.enable.alarmSoundAbove ? settings.alarmPriceAbove : null,
        borderColor: settings.colors.good,
        strokeDashArray: 0,
      },
      {
        y: settings.enable.alarmSoundBelow ? settings.alarmPriceBelow : null,
        borderColor: settings.colors.bad,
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
      color: settings.colors.neutral,
      datetimeUTC: false,
    },
    axisBorder: {
      color: settings.colors.neutral,
    },
    axisTicks: {
      color: settings.colors.neutral,
    },
  },
  colors: [`${settings.colors.neutral}55`],
  yaxis: {
    labels: {
      formatter: formatPrice,
    },
  },
});

const series = ref<any[]>([
  {
    name: "BTC Price",
    data: [],
    type: "line",
    showForNullSeries: true,
  },
]);

const headlineStyle = ref({ color: settings.colors.neutral });

const playAlarmSound = async (alarmSound: string) => {
  try {
    if (currentAudio.value) {
      currentAudio.value.pause();
      currentAudio.value.currentTime = 0;
    }

    const audio = new Audio(
      `/sounds/${
        settings.alarmSounds[alarmSound as keyof typeof settings.alarmSounds]
      }`
    );
    currentAudio.value = audio;
    audio.volume = 0.3;
    await audio.play().catch((error) => {
      console.log("Audio playback was prevented by the browser:", error);
    });
  } catch (error) {
    console.log("Error playing sound:", error);
  }
};

const updatePrices = async () => {
  const btcPrices = await fetchBtcPrice(settings.currencyCode);
  latestUpdate.value = btcPrices[btcPrices.length - 1][0];
  const newBtcPrice = btcPrices[btcPrices.length - 1][1];
  headlineStyle.value.color = settings.colors.neutral;

  // Check if price crosses above the alarm threshold
  if (
    settings.alarmPriceAbove &&
    newBtcPrice >= settings.alarmPriceAbove &&
    btcPrice.value < settings.alarmPriceAbove &&
    settings.enable.alarmSoundAbove
  ) {
    playAlarmSound(settings.alarmSoundAbove);
  }

  if (
    settings.alarmPriceBelow &&
    newBtcPrice <= settings.alarmPriceBelow &&
    btcPrice.value > settings.alarmPriceBelow &&
    settings.enable.alarmSoundBelow
  ) {
    playAlarmSound(settings.alarmSoundBelow);
  }

  if (btcPrice.value) {
    headlineStyle.value.color =
      newBtcPrice > btcPrice.value
        ? settings.colors.good
        : newBtcPrice < btcPrice.value
        ? settings.colors.bad
        : settings.colors.neutral;
    setTimeout(() => {
      headlineStyle.value.color = settings.colors.neutral;
    }, 2000);
  }
  btcPrice.value = newBtcPrice;
  series.value[0].data = btcPrices;
};

onMounted(async () => {
  await settings.$tauri.start();
  await updatePrices();
  scheduleNextUpdate();
  // Set upper alarm to 500 above current price in steps of 500
  if (settings.enable.alarmSoundAbove) {
    settings.alarmPriceAbove = btcPrice.value + 500;
    settings.alarmPriceAbove = Math.ceil(settings.alarmPriceAbove / 500) * 500;
  }
  if (settings.enable.alarmSoundBelow) {
    settings.alarmPriceBelow = btcPrice.value - 500;
    settings.alarmPriceBelow = Math.floor(settings.alarmPriceBelow / 500) * 500;
  }
});

// Update watcher to handle all settings changes
watch(
  () => settings,
  (newSettings) => {
    chartOptions.value = {
      ...chartOptions.value,
      chart: {
        ...chartOptions.value.chart,
        foreColor: newSettings.colors.neutral,
      },
      grid: {
        ...chartOptions.value.grid,
        borderColor: newSettings.colors.neutral,
      },
      xaxis: {
        ...chartOptions.value.xaxis,
        labels: {
          ...chartOptions.value.xaxis.labels,
          color: newSettings.colors.neutral,
        },
        axisBorder: {
          color: newSettings.colors.neutral,
        },
        axisTicks: {
          color: newSettings.colors.neutral,
        },
      },
      colors: [`${newSettings.colors.neutral}55`],
      annotations: {
        yaxis: [
          {
            y: newSettings.enable.alarmSoundAbove
              ? newSettings.alarmPriceAbove
              : null,
            borderColor: newSettings.colors.good,
            strokeDashArray: 0,
          },
          {
            y: newSettings.enable.alarmSoundBelow
              ? newSettings.alarmPriceBelow
              : null,
            borderColor: newSettings.colors.bad,
            strokeDashArray: 0,
          },
        ],
      },
    };
  },
  { deep: true }
);

watch(
  () => settings.currencyCode,
  async () => {
    await updatePrices();
  }
);
</script>

<template>
  <Settings :show="showSettings" @close-settings="showSettings = false" />
  <img
    src="./assets/gear.svg"
    class="settings-icon"
    alt="Settings"
    width="20"
    @click="showSettings = !showSettings"
  />
  <main class="container">
    <template v-if="btcPrice">
      <h1 :style="headlineStyle">
        Current BTC Price: {{ numberFormat(btcPrice) }}
      </h1>
      <small>Last updated: {{ latestUpdate.toLocaleTimeString() }}</small>
    </template>
    <template v-else>
      <h1>Loading...</h1>
    </template>

    <apexchart
      :options="chartOptions"
      :series="series"
      :width="700"
      :height="200"
    ></apexchart>
  </main>
  <img src="./assets/background.svg" class="background" alt="" />
</template>

<style scoped>
.container {
  margin: 0;
  padding-top: 5vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  position: relative;
  overflow: hidden;
  z-index: 1;
}

.background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  opacity: 0.5;
}
.settings-icon {
  position: fixed;
  top: 10px;
  right: 10px;
  cursor: pointer;
  z-index: 900;
  background: none;
  border: none;
  color: v-bind("settings.colors.neutral");
  font-size: 24px;
}
.settings-icon:hover {
  fill: v-bind("settings.colors.neutral");
}
h1 {
  font-family: "led";
  font-size: 50px;
  padding: 0;
  margin: 0 0 5px;
  transition: color 0.5s ease;
  text-shadow: 0 0 10px rgba(246, 235, 20, 0.7);
  animation: pulsate 2s ease-in-out infinite;
}

small {
  font-family: monospace;
  font-size: 85%;
  display: block;
  color: orange;
  opacity: 0.7;
}

@keyframes pulsate {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
  100% {
    opacity: 1;
  }
}
</style>

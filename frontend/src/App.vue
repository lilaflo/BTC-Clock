<script setup lang="ts">
import { ref, onMounted, watch, onUnmounted } from "vue";
import { get_current_btc_price as fetchBtcPrice } from "./BtcPriceFetcher";
import Settings from "./components/Settings.vue";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useSettingsStore } from "./stores/settings";
import { enableModernWindowStyle } from "@cloudworxx/tauri-plugin-mac-rounded-corners";

const appWindow = getCurrentWindow();

// Use Pinia store for settings (with automatic persistence)
const settings = useSettingsStore();

const showSettings = ref(false);
const currentAudio = ref<HTMLAudioElement | null>(null);
const btcPrice = ref<number>(0);
const latestUpdate = ref<Date>(new Date());
const isWindowFocused = ref(true);
const nextUpdateIn = ref<number>(0);
const nextUpdateTime = ref<number>(0);
let countdownInterval: number | null = null;

const calculateNextUpdate = () => {
  const now = new Date();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  // Calculate next 5-minute interval (backend pulls at :00, :05, :10, :15, :20, :25, :30, :35, :40, :45, :50, :55)
  let nextMinutes = Math.ceil(minutes / 5) * 5;

  // If we're exactly at a boundary or past second 30, move to next interval
  if (nextMinutes === minutes && seconds >= 30) {
    nextMinutes += 5;
  }

  const next = new Date(now);
  next.setMinutes(nextMinutes);
  next.setSeconds(30); // Fetch 30 seconds after backend pulls
  next.setMilliseconds(0);

  // If next update is in the past, add one interval
  let delay = next.getTime() - now.getTime();
  if (delay <= 0) {
    next.setMinutes(next.getMinutes() + 5);
    delay = next.getTime() - now.getTime();
  }

  return delay;
};

const startCountdown = () => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }

  const updateCountdown = async () => {
    const now = Date.now();
    const remaining = nextUpdateTime.value - now;
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    nextUpdateIn.value = seconds;
    console.debug('Countdown updated:', nextUpdateIn.value, 'seconds until pull');

    // Trigger update when countdown reaches 0
    if (seconds === 0 && remaining <= 0) {
      console.debug('Countdown reached 0, pulling from backend');
      await updatePrices();
      await scheduleNextUpdate();
    }
  };

  updateCountdown();
  countdownInterval = setInterval(updateCountdown, 1000) as unknown as number;
};

const scheduleNextUpdate = async () => {
  const delay = calculateNextUpdate();
  nextUpdateTime.value = Date.now() + delay;
  console.debug('Scheduling next pull in', delay, 'ms', 'at', new Date(nextUpdateTime.value).toLocaleTimeString());
  startCountdown();
};

const startDragging = async () => {
  await appWindow.startDragging();
};

const numberFormat = (price: number) => {
  return new Intl.NumberFormat(settings.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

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
    // Clean up previous audio
    if (currentAudio.value) {
      currentAudio.value.pause();
      currentAudio.value.currentTime = 0;
      currentAudio.value = null;
    }

    const soundPath =
      settings.alarmSounds[alarmSound as keyof typeof settings.alarmSounds];
    if (!soundPath) return;

    const audio = new Audio(`/sounds/${soundPath}`);
    currentAudio.value = audio;
    audio.volume = 0.3;

    // Add error handling for audio loading
    audio.addEventListener("error", (e) => {
      console.error("Error loading audio:", e);
      currentAudio.value = null;
    });

    await audio.play().catch((error) => {
      console.error("Audio playback was prevented:", error);
      currentAudio.value = null;
    });
  } catch (error) {
    console.error("Error playing sound:", error);
    currentAudio.value = null;
  }
};

const updatePrices = async () => {
  const btcPrices = await fetchBtcPrice(settings.currencyCode);
  const newBtcPrice = btcPrices[btcPrices.length - 1][1];
  const oldPrice = btcPrice.value;

  // Update price and series data
  btcPrice.value = newBtcPrice;
  series.value[0].data = btcPrices;
  latestUpdate.value = btcPrices[btcPrices.length - 1][0];

  // Handle price change color animation
  if (oldPrice) {
    headlineStyle.value.color =
      newBtcPrice > oldPrice
        ? settings.colors.good
        : newBtcPrice < oldPrice
        ? settings.colors.bad
        : settings.colors.neutral;

    setTimeout(() => {
      headlineStyle.value.color = settings.colors.neutral;
    }, 2000);
  }

  // Handle alarm conditions
  if (oldPrice) {
    const shouldAlarmAbove =
      settings.enable.alarmSoundAbove &&
      settings.alarmPriceAbove &&
      newBtcPrice >= settings.alarmPriceAbove &&
      oldPrice < settings.alarmPriceAbove;

    const shouldAlarmBelow =
      settings.enable.alarmSoundBelow &&
      settings.alarmPriceBelow &&
      newBtcPrice <= settings.alarmPriceBelow &&
      oldPrice > settings.alarmPriceBelow;

    if (shouldAlarmAbove) {
      playAlarmSound(settings.alarmSoundAbove);
    } else if (shouldAlarmBelow) {
      playAlarmSound(settings.alarmSoundBelow);
    }
  }
};

onMounted(async () => {
  // Enable native macOS rounded corners
  await enableModernWindowStyle({ cornerRadius: 24 });

  await updatePrices();
  await scheduleNextUpdate();

  // Set up window focus listener
  const unlisten = await appWindow.onFocusChanged(({ payload: focused }) => {
    isWindowFocused.value = focused;
    if (focused) {
      // When window regains focus, immediately update prices and reschedule
      updatePrices();
      scheduleNextUpdate();
    }
  });

  // Set upper alarm to 500 above current price in steps of 500
  if (settings.enable.alarmSoundAbove) {
    settings.alarmPriceAbove = btcPrice.value + 500;
    settings.alarmPriceAbove = Math.ceil(settings.alarmPriceAbove / 500) * 500;
  }
  if (settings.enable.alarmSoundBelow) {
    settings.alarmPriceBelow = btcPrice.value - 500;
    settings.alarmPriceBelow = Math.floor(settings.alarmPriceBelow / 500) * 500;
  }

  // Clean up the listener and timer when component is unmounted
  onUnmounted(async () => {
    unlisten();
    if (countdownInterval) {
      clearInterval(countdownInterval);
    }
    if (currentAudio.value) {
      currentAudio.value.pause();
      currentAudio.value = null;
    }
  });
});

// Watch for changes of the currency code
watch(
  () => settings.currencyCode,
  async () => {
    await updatePrices();
  }
);

// Watch for changes of the alarm sound
watch(
  () => settings.alarmSoundAbove,
  () => {
    playAlarmSound(settings.alarmSoundAbove);
  }
);
</script>

<template>
  <div class="wrapper">
    <Settings :show="showSettings" @close-settings="showSettings = false" />
    <svg
      class="settings-icon"
      width="20"
      height="20"
      viewBox="0 0 45.973 45.973"
      @click="showSettings = !showSettings"
    >
      <path
        fill="currentColor"
        d="M43.454 18.443h-2.437a18.114 18.114 0 0 0-2.082-4.933l1.752-1.756a2.493 2.493 0 0 0 .733-1.774c0-.669-.262-1.301-.733-1.773l-2.92-2.917c-.947-.948-2.602-.947-3.545-.001l-1.826 1.815a18.14 18.14 0 0 0-4.867-1.976V2.52c0-1.383-1.105-2.52-2.488-2.52h-4.128c-1.383 0-2.471 1.137-2.471 2.52v2.607a18.19 18.19 0 0 0-4.878 1.977l-1.825-1.815c-.946-.948-2.602-.947-3.551-.001L5.27 8.205a2.52 2.52 0 0 0-.735 1.773c0 .669.259 1.299.733 1.772l1.752 1.76a18.111 18.111 0 0 0-2.081 4.933H2.501A2.492 2.492 0 0 0 0 20.935v4.125c0 1.384 1.117 2.471 2.501 2.471h2.438a18.201 18.201 0 0 0 2.079 4.943l-1.752 1.763c-.474.473-.734 1.106-.734 1.776s.261 1.303.734 1.776l2.92 2.919c.474.473 1.103.733 1.772.733s1.299-.261 1.773-.733l1.833-1.816a18.257 18.257 0 0 0 4.878 1.978v2.604c0 1.383 1.088 2.498 2.471 2.498h4.128a2.485 2.485 0 0 0 2.488-2.498v-2.605a18.15 18.15 0 0 0 4.869-1.977l1.817 1.812a2.489 2.489 0 0 0 1.775.735c.67 0 1.301-.261 1.774-.733l2.92-2.917a2.498 2.498 0 0 0 .734-1.772c0-.67-.262-1.299-.734-1.773l-1.75-1.77a18.275 18.275 0 0 0 2.08-4.943h2.438c1.383 0 2.52-1.087 2.52-2.471v-4.125c.001-1.38-1.135-2.492-2.518-2.492zM22.976 30.85c-4.378 0-7.928-3.517-7.928-7.852 0-4.338 3.55-7.85 7.928-7.85 4.379 0 7.931 3.512 7.931 7.85-.001 4.336-3.552 7.852-7.931 7.852z"
      />
    </svg>
    <main class="container">
      <div class="header" @mousedown="startDragging">
        <template v-if="btcPrice">
          <h1 :style="headlineStyle">
            Current BTC Price: {{ numberFormat(btcPrice) }}
          </h1>
          <small>
            Last updated: {{ latestUpdate.toLocaleTimeString() }} (next update in {{ nextUpdateIn }}s)
          </small>
        </template>
        <template v-else>
          <h1>Loading...</h1>
        </template>
      </div>

      <apexchart
        :options="settings.chartOptions"
        :series="series"
        :width="700"
        :height="200"
      ></apexchart>
    </main>
    <img src="./assets/background.svg" class="background" alt="" />
  </div>
</template>

<style scoped>
.wrapper {
  width: 720px;
  height: 320px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);

  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: relative;
  z-index: 1;
  background: linear-gradient(
    to bottom right,
    rgb(118, 76, 10),
    rgb(46, 27, 3)
  );
}

.container {
  padding-top: 5vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  text-align: center;
  position: relative;
  overflow: hidden;
  z-index: 1;
}

.header {
  cursor: move;
}

.background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: -1;
  opacity: 0.5;
}

.settings-icon {
  opacity: 0.24;
  position: absolute;
  top: 10px;
  right: 10px;
  cursor: pointer;
  z-index: 2;
  background: none;
  border: none;
  color: v-bind("settings.colors.neutral");
  font-size: 24px;
  transition: opacity 0.3s ease;
}
.settings-icon:hover {
  opacity: 1;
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

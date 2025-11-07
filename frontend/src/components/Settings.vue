<template>
  <div class="settings" :class="{ show: props.show }">
    <h2 class="title row">
      Settings
      <button
        class="close"
        @click="emit('close-settings')"
        aria-label="Close settings"
      >
        &times;
      </button>
    </h2>

    <div class="row">
      <label for="currency">Currency</label>
      <select v-model="settings.currencyCode">
        <option
          v-for="code in settings.currencyCodes"
          :key="code"
          :value="code"
        >
          {{ code }}
        </option>
      </select>
    </div>

    <AlarmSettings
      v-model:enabled="settings.enable.alarmSoundAbove"
      v-model:price="settings.alarmPriceAbove"
      v-model:sound="settings.alarmSoundAbove"
      :other-price="settings.alarmPriceBelow"
      :alarm-sounds="settings.alarmSounds"
      label="Alarm when price is above"
      @play-sound="playAlarmSound"
    />

    <AlarmSettings
      v-model:enabled="settings.enable.alarmSoundBelow"
      v-model:price="settings.alarmPriceBelow"
      v-model:sound="settings.alarmSoundBelow"
      :other-price="settings.alarmPriceAbove"
      :alarm-sounds="settings.alarmSounds"
      label="Alarm when price is below"
      @play-sound="playAlarmSound"
    />

    <footer v-memo>
      <p>BTC Clock v{{ version }}</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore } from "../stores/settings";
import { PropType, ref } from "vue";
import { version } from "../../package.json";
import AlarmSettings from "./AlarmSettings.vue";

interface Props {
  show: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  "close-settings": [];
}>();

const currentAudio = ref<HTMLAudioElement | null>(null);
const settings = useSettingsStore();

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
      console.warn("Audio playback was prevented by the browser:", error);
    });
  } catch (error) {
    console.error("Error playing sound:", error);
  }
};
</script>

<style scoped>
.settings {
  position: absolute;
  top: -400px;
  left: 0;
  right: 0;
  height: 400px;
  padding: 20px;
  color: white;
  background: rgba(0, 0, 0, 0.9);
  z-index: 1000;
  transition: top 0.5s ease;
  box-shadow: 0 5px 10px 0 rgba(0, 0, 0, 0.5);
}

.settings.show {
  top: 0;
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.5);
}

.title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 20px;
}

.close {
  position: absolute;
  right: 20px;
  top: 20px;
  background: none;
  border: none;
  color: #ffa500;
  font-size: 24px;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
}

footer {
  position: absolute;
  bottom: 100px;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 12px;
  opacity: 0.5;
}

:deep(input),
:deep(select) {
  font-family: "led";
  font-size: 20px;
  padding: 5px;
  border: none;
  border-radius: 5px;
  background: #000;
  color: #fff;
}

:deep(input[type="number"]) {
  text-align: right;
  width: 8rem;
}

:deep(input[type="checkbox"]) {
  width: 30px;
  height: 30px;
  cursor: pointer;
  border: 1px solid #ffa500;
}

:deep(select:focus),
:deep(input:focus) {
  outline: none;
  border: 1px solid #ffa500;
}

:deep(.disabled) {
  opacity: 0.5;
  pointer-events: none;
}
</style>

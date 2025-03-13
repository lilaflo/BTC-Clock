<template>
  <div class="settings" :class="{ show: props.show }">
    <h2 class="title row">
      Settings
      <button class="close" @click="emit('close-settings')">&times;</button>
    </h2>
    <div class="row">
      <label for="currency">Currency</label>
      <select v-model="settings.currencyCode">
        <option v-for="code in settings.currencyCodes" :value="code">
          {{ code }}
        </option>
      </select>
    </div>
    <div class="row">
      <input type="checkbox" v-model="settings.enable.alarmSoundAbove" />
      <label
        for="currency"
        :class="{ disabled: !settings.enable.alarmSoundAbove }"
        >Alarm when price is above</label
      >
      <p>
        <input
          :class="{ disabled: !settings.enable.alarmSoundAbove }"
          type="number"
          v-model.number="settings.alarmPriceAbove"
          :step="500"
          @change="
            if (settings.alarmPriceAbove < settings.alarmPriceBelow + 500) {
              settings.alarmPriceAbove = settings.alarmPriceBelow + 500;
            }
          "
        />
      </p>
      <label
        :class="{ disabled: !settings.enable.alarmSoundAbove }"
        for="alarmSound"
        >Alarm Sound</label
      >
      <select
        :class="{ disabled: !settings.enable.alarmSoundAbove }"
        v-model="settings.alarmSoundAbove"
        @change="(e) => playAlarmSound((e.target as HTMLSelectElement).value)"
      >
        <option
          v-for="sound in Object.keys(settings.alarmSounds)"
          :value="sound"
        >
          {{ sound }}
        </option>
      </select>
    </div>
    <div class="row">
      <input type="checkbox" v-model="settings.enable.alarmSoundBelow" />
      <label
        for="currency"
        :class="{ disabled: !settings.enable.alarmSoundBelow }"
        >Alarm when price is below</label
      >
      <p>
        <input
          :class="{ disabled: !settings.enable.alarmSoundBelow }"
          type="number"
          v-model.number="settings.alarmPriceBelow"
          :step="500"
          @change="
            if (settings.alarmPriceAbove < settings.alarmPriceBelow + 500) {
              settings.alarmPriceBelow = settings.alarmPriceAbove - 500;
            }
          "
        />
      </p>
      <label
        :class="{ disabled: !settings.enable.alarmSoundBelow }"
        for="alarmSound"
        >Alarm Sound</label
      >
      <select
        :class="{ disabled: !settings.enable.alarmSoundBelow }"
        v-model="settings.alarmSoundBelow"
        @change="(e) => playAlarmSound((e.target as HTMLSelectElement).value)"
      >
        <option
          v-for="sound in Object.keys(settings.alarmSounds)"
          :value="sound"
        >
          {{ sound }}
        </option>
      </select>
    </div>
    <footer>
      <p>BTC Clock v{{ version }}</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore } from "../stores/settings";
import { PropType, ref } from "vue";
import { version } from "../../package.json";
const currentAudio = ref<HTMLAudioElement | null>(null);
const props = defineProps({
  show: {
    type: Boolean as PropType<boolean>,
    default: false,
  },
});
const emit = defineEmits(["close-settings"]);
const settings = useSettingsStore();

const playAlarmSound = async (alarmSound: string) => {
  try {
    // Stop current audio if it exists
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
</script>

<style scoped>
footer {
  position: absolute;
  bottom: 100px;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 12px;
  opacity: 0.5;
}
input[type="checkbox"] {
  width: 30px;
  height: 30px;
  cursor: pointer;
  border: 1px solid #ffa500;
}
.disabled {
  opacity: 0.5;
  /* Prevent pointer events */
  pointer-events: none;
}
.row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
}
.settings {
  position: relative;
  padding: 20px;
  color: white;
  position: fixed;
  background: rgba(0, 0, 0, 0.9);
  top: -400px;
  height: 400px;
  left: 0;
  right: 0;
  z-index: 1000;
  transition: top 0.5s ease;
}
.settings.show {
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.5);
  top: 0;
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
}
input {
  font-family: "led";
  font-size: 20px;
  padding: 5px;
  border: none;
  border-radius: 5px;
  background: #000;
  color: #fff;
  text-align: right;
  width: 8rem;
}
select,
input[type="color"] {
  font-family: "led";
  font-size: 20px;
  padding: 5px;
  border: none;
  border-radius: 5px;
  background: #000;
  color: #fff;
}

input[type="color"] {
  width: 60px;
  height: 30px;
  padding: 0;
  cursor: pointer;
}

select:focus,
input[type="color"]:focus {
  outline: none;
  border: 1px solid #ffa500;
}
</style>

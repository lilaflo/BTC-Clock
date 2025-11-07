<template>
  <div class="row">
    <input type="checkbox" :checked="enabled" @change="handleEnabledChange" />
    <label :class="{ disabled: !enabled }">{{ label }}</label>
    <p>
      <input
        :class="{ disabled: !enabled }"
        type="number"
        :value="price"
        :step="500"
        @change="handlePriceChange"
      />
    </p>
    <label :class="{ disabled: !enabled }" for="alarmSound">Alarm Sound</label>
    <select
      :class="{ disabled: !enabled }"
      :value="sound"
      @change="handleSoundChange"
    >
      <option
        v-for="sound in Object.keys(alarmSounds)"
        :key="sound"
        :value="sound"
      >
        {{ sound }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
interface Props {
  enabled: boolean;
  price: number;
  sound: string;
  otherPrice: number;
  alarmSounds: Record<string, string>;
  label: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  "update:enabled": [boolean];
  "update:price": [number];
  "update:sound": [string];
  "play-sound": [string];
}>();

const handlePriceChange = (event: Event) => {
  const newPrice = Number((event.target as HTMLInputElement).value);
  if (props.label.includes("above")) {
    if (newPrice < props.otherPrice + 500) {
      emit("update:price", props.otherPrice + 500);
    } else {
      emit("update:price", newPrice);
    }
  } else {
    if (props.otherPrice < newPrice + 500) {
      emit("update:price", props.otherPrice - 500);
    } else {
      emit("update:price", newPrice);
    }
  }
};

const handleSoundChange = (event: Event) => {
  const newSound = (event.target as HTMLSelectElement).value;
  emit("update:sound", newSound);
  emit("play-sound", newSound);
};

const handleEnabledChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  emit("update:enabled", target.checked);
};
</script>

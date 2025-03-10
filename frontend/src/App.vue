<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from "vue";
import { get_current_btc_price as fetchBtcPrice } from "./BtcPriceFetcher";

const colorBad = "#dd0a0a";
const colorGood = "#2ffb0a";
const colorNeutral = "#ffa500";

const locale = ref<string>("en-US");

const currencyCodes = ["EUR", "USD", "GBP", "CAD", "AUD", "NZD", "CHF"];

const refreshInterval: number = 60000;
const currencyCode = ref<string>("EUR");
const btcPrice = ref<number>(0);
const latestUpdate = ref<Date>(new Date());

const formatPrice = (price: number) => {
  return new Intl.NumberFormat(locale.value, {
    style: "currency",
    currency: currencyCode.value,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

const numberFormat = (price: number) => {
  return new Intl.NumberFormat(locale.value, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

watch(currencyCode, () => {
  updatePrices();
});

const chartOptions = {
  chart: {
    foreColor: colorNeutral,
    background: "transparent",
    id: "btc-price",
    toolbar: {
      show: false,
    },
  },
  stroke: {
    // width: 4,
    curve: "smooth",
  },
  grid: {
    borderColor: colorNeutral,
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
      color: colorNeutral,
      datetimeUTC: false,
    },
    axisBorder: {
      color: colorNeutral,
    },
    axisTicks: {
      color: colorNeutral,
    },
  },
  colors: [`${colorNeutral}55`],
  yaxis: {
    labels: {
      formatter: formatPrice,
    },
  },
};
const series = ref<any[]>([
  {
    name: "BTC Price",
    data: [],
    type: "line",
    showForNullSeries: true,
  },
]);
const headlineStyle = ref({ color: colorNeutral });

const updatePrices = async () => {
  const btcPrices = await fetchBtcPrice(currencyCode.value);
  latestUpdate.value = btcPrices[btcPrices.length - 1][0];
  const newBtcPrice = btcPrices[btcPrices.length - 1][1];
  headlineStyle.value.color = colorNeutral;
  if (btcPrice.value) {
    headlineStyle.value.color =
      newBtcPrice > btcPrice.value
        ? colorGood
        : newBtcPrice < btcPrice.value
        ? colorBad
        : colorNeutral;
    setTimeout(() => {
      headlineStyle.value.color = colorNeutral;
    }, 2000);
  }
  btcPrice.value = newBtcPrice;
  series.value[0].data = btcPrices;
};
let flashInterval: number | undefined;

onMounted(async () => {
  flashInterval = setInterval(async () => {
    await updatePrices();
  }, refreshInterval);
  await updatePrices();
});

onUnmounted(() => {
  flashInterval && clearInterval(flashInterval);
});
</script>

<template>
  <main class="container">
    <img src="./assets/background.svg" class="background" alt="" />
    <template v-if="btcPrice">
      <h1 :style="headlineStyle">
        <p>Current</p>
        <p>BTC</p>
        <p>Price</p>
        <p>{{ numberFormat(btcPrice) }}</p>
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
      :height="210"
    ></apexchart>

    <select v-model="currencyCode">
      <option v-for="code in currencyCodes" :value="code">
        {{ code }}
      </option>
    </select>
  </main>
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

p {
  margin: 0;
}

h1 {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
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

select {
  font-family: "led";
  font-size: 20px;
  padding: 10px;
  border: none;
  border-radius: 5px;
  background: #000;
  color: #fff;
  margin-top: 20px;
  position: fixed;
  top: 55px;
  right: 35px;
}

/* make the active border orange */
select:focus {
  outline: none;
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
<style>
@font-face {
  font-family: "led";
  src: url("/fonts/led.woff2") format("woff2");
}
body,
html {
  margin: 0;
  padding: 0;
}
body {
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;

  background: linear-gradient(to bottom right, rgb(130, 75, 8), rgb(61, 35, 4));
  /* Prevent text selection */
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}
:root {
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-text-size-adjust: 100%;
}
</style>

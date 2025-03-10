<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { get_current_btc_price as fetchBtcPrice } from "./BtcPriceFetcher";

const colorBad = "#920a0a";
const colorGood = "#2f8b0a";
const colorNeutral = "#fff";

const viewportWidth = ref<number>(window.innerWidth);
const refreshInterval: number = 60000;
const currencyCode = ref<string>("EUR");
const btcPrice = ref<number>(0);
const latestUpdate = ref<Date>(new Date());

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode.value,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

const chartOptions = {
  chart: {
    height: 230,
    foreColor: "#fff",
    background: "transparent",
    id: "btc-price",
  },
  stroke: {
    width: 4,
    curve: "smooth",
  },
  grid: {
    borderColor: "#fff",
  },
  tooltip: {
    theme: "dark",
  },
  fill: {
    gradient: {
      enabled: true,
      opacityFrom: 0.55,
      opacityTo: 0,
    },
  },
  xaxis: {
    type: "datetime",
  },
  colors: ["#fff"],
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
  if (flashInterval) {
    clearInterval(flashInterval);
  }
});
</script>

<template>
  <main class="container">
    <h1 :style="headlineStyle" v-if="btcPrice">
      Current BTC Price: {{ formatPrice(btcPrice) }}
      <small>{{ latestUpdate.toLocaleTimeString() }}</small>
    </h1>
    <h1 v-else>Loading...</h1>
    <apexchart
      :options="chartOptions"
      :series="series"
      :width="viewportWidth - 50"
    ></apexchart>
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
}
</style>
<style>
body,
html {
  margin: 0;
  padding: 0;
}
h1 small {
  font-size: 10px;
}
body {
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  /* Gradient background */
  background: linear-gradient(
    to bottom right,
    rgb(247, 147, 26),
    rgb(218, 128, 19)
  );
  /* Prevent text selection */
  user-select: none;
  /* Prevent text highlighting */
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
}
:root {
  font-family: Inter, Avenir, Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 24px;
  font-weight: 400;

  color: #0f0f0f;
  background-color: #f6f6f6;

  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-text-size-adjust: 100%;
}
h1 {
  transition: color 0.5s ease;
}
.flash-red {
  color: #fc7272;
}
.flash-green {
  color: #9af974;
}
</style>

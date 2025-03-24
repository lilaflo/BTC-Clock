import { createApp } from "vue";
import { createPinia } from "pinia";
import { createPlugin } from "@tauri-store/pinia";
import App from "./App.vue";
import VueApexCharts from "vue3-apexcharts";

import "../public/style.css";

const app = createApp(App);
const pinia = createPinia();
pinia.use(createPlugin());

app.use(pinia);
app.use(VueApexCharts);
app.mount("#app");

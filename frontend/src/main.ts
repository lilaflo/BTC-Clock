import { createApp } from "vue";
import { createPinia } from "pinia";
import { createPersistencePlugin } from "./stores/persistence";
import App from "./App.vue";
import VueApexCharts from "vue3-apexcharts";

import "./style.css";

const app = createApp(App);
const pinia = createPinia();
pinia.use(createPersistencePlugin());

app.use(pinia);
app.use(VueApexCharts);
app.mount("#app");

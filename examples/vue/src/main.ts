import { createHead } from "@unhead/vue/client";
import { createApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import { routes } from "vue-router/auto-routes";
import App from "./App.vue";

createApp(App)
	.use(createHead())
	.use(createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes }))
	.mount("#app");

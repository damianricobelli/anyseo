import type { Site, SiteConfig } from "@anyseo/core";
import type { Native, Routes } from "@anyseo/vue";
import { bind } from "@anyseo/vue/bind";
import { useHead } from "nuxt/app";

export * from "@anyseo/core/schema";
export type * from "@anyseo/core/types";
export type { Native, Routes } from "@anyseo/vue";

/** The same pages as `@anyseo/vue`, over Nuxt's own head. Nuxt SEO's modules see its tags like any other. */
export const defineSite: <const L extends string = never>(config: SiteConfig<L>) => Site<Routes, L, Native> =
	bind<Routes>(useHead as (input: any) => unknown);

import path from "node:path";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  main: {
    plugins: [
      externalizeDepsPlugin({
        exclude: ["@squirrel/core", "@squirrel/shared-types", "@squirrel/assets"],
      }),
    ],
    build: {
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, "electron/main.ts"),
        },
      },
    },
  },
  preload: {
    plugins: [
      externalizeDepsPlugin({
        exclude: ["@squirrel/core", "@squirrel/shared-types", "@squirrel/assets"],
      }),
    ],
    build: {
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, "electron/preload.ts"),
        },
      },
    },
  },
  renderer: {
    root: path.resolve(__dirname, "src"),
    publicDir: path.resolve(__dirname, "../../packages/squirrel-assets/generated"),
    base: "./",
    plugins: [react()],
    build: {
      outDir: path.resolve(__dirname, "out/renderer"),
      rollupOptions: {
        input: {
          index: path.resolve(__dirname, "src/index.html"),
        },
      },
    },
  },
});

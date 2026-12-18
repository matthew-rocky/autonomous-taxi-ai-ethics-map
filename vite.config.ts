import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/autonomous-taxi-ai-ethics-map/",

  plugins: [react()],

  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks: {
          map: ["leaflet", "react-leaflet"],
          vendor: ["react", "react-dom"],
        },
      },
    },
  },

  resolve: {
    alias: {
      "@": "/src",
    },
  },
});

import { defineConfig } from "vite";

export default defineConfig({
  build: {
    // Firebase SDK (Auth + Firestore) ±730 kB adalah satu-satunya potongan besar; kode aplikasi sudah dipecah per layar.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // Firebase dipisah agar bisa di-cache terpisah dari kode aplikasi
        manualChunks(id) {
          if (id.includes("node_modules/firebase") || id.includes("node_modules/@firebase")) {
            return "firebase";
          }
          return undefined;
        }
      }
    }
  },
  test: {
    passWithNoTests: true
  }
});

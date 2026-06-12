import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        field: "#f7f8f3",
        ink: "#17211b",
        muted: "#47554b",
        line: "#dfe5dc",
        canary: "#f6c445",
        pitch: "#1f7a4f",
        ocean: "#2563eb",
        coral: "#e35d4f"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(23, 33, 27, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;

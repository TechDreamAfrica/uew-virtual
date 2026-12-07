/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        uew: { blue: "#0B2C5F", deep: "#081F45", sky: "#1B4F9C", green: "#2E7D4F", gold: "#C9A227", mist: "#F4F6F9" }
      },
      fontFamily: { sans: ["system-ui", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"] }
    }
  },
  plugins: []
};

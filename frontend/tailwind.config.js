/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#F0F4F8",
          100: "#D9E2EC",
          200: "#BCCCDC",
          300: "#9FB3C8",
          400: "#627D98",
          500: "#334E68",
          600: "#243B53",
          700: "#1E3A8A",
          800: "#102A43",
          900: "#0A2540",
        },
        silver: {
          50: "#FAFAFA",
          100: "#F4F4F5",
          200: "#E4E4E7",
          300: "#D4D4D8",
          400: "#C0C0C0",
          500: "#A1A1AA",
          600: "#71717A",
        },
        ocean: {
          light: "#E0F2FE",
          DEFAULT: "#0EA5E9",
          deep: "#0369A1",
        },
        cyan: {
          accent: "#06B6D4",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["'Playfair Display'", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 4px 16px -4px rgba(10, 37, 64, 0.08)",
        "card-hover": "0 12px 32px -8px rgba(10, 37, 64, 0.18)",
        glow: "0 0 32px rgba(14, 165, 233, 0.25)",
      },
      backgroundImage: {
        "wave-gradient":
          "linear-gradient(135deg, #0A2540 0%, #1E3A8A 50%, #0369A1 100%)",
        "silver-shine":
          "linear-gradient(135deg, #F4F4F5 0%, #C0C0C0 50%, #F4F4F5 100%)",
      },
      animation: {
        wave: "wave 8s ease-in-out infinite",
        "fade-in": "fadeIn 0.4s ease-out",
      },
      keyframes: {
        wave: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        fadeIn: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

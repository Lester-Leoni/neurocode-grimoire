/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "var(--color-void)",
        slate: "var(--color-slate)",
        altar: "var(--color-altar)",
        parchment: "var(--color-parchment)",
        ash: "var(--color-ash)",
        crimson: "var(--color-crimson)",
        ember: "var(--color-ember)",
        violet: "var(--color-violet)",
        emerald: "var(--color-emerald)",
      },
      fontFamily: {
        grimoire: ["Cinzel", "Georgia", "'Times New Roman'", "serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

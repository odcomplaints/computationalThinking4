import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  // The board runs only in the browser, so every request to the backend comes from the browser.
  ssr: false,
  modules: ['shadcn-nuxt'],
  css: ['~/assets/css/tailwind.css'],
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3001',
      // The publishable key is meant for the browser; it only grants what the database allows.
      supabaseUrl: 'https://uhyrncrkrazeaotgpund.supabase.co',
      supabaseKey: 'sb_publishable_ipcGYYwFAVEmodB1tc-jvA_ICOmYnQD',
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  shadcn: {
    prefix: '',
    componentDir: './app/components/ui',
  },
})

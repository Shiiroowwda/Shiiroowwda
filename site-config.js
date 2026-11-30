/* SHIROOWS SITE CONFIG
   Edit this file to change the site's language, text, links, and owner profile.
   Available languages: "id" and "en".
*/
window.SHIROOWS_CONFIG = {
  language: "id",
  supabaseUrl: "https://woofpetixocdymxxstsc.supabase.co",
  supabasePublishableKey: "sb_publishable_UsIMS36vcOT8T2lWjpqVhQ_bhGZliud",
  storageBucket: "avatars",
  ownerDiscordId: "1347469355062919278",
  owner: {
    displayName: "『Łocally』",
    username: ".locally.",
    avatarUrl: "https://cdn.discordapp.com/avatars/1347469355062919278/eeda8d58a95e5f81bcb74e338116dd44.png?size=128",
    decorationUrl: "https://cdn.discordapp.com/avatar-decoration-presets/a_c7d0b92c2c06bbb3fed297b34a51d5e5.png?size=256"
  },
  links: {
    discord: "https://discord.gg/MS2serV3Vu",
    botStatusApi: "https://shiroows-api.ahdaismyname.workers.dev/bot-status"
  },
  text: {
    id: {
      navHome: "Beranda", navProjects: "Proyek", navServices: "Layanan", navAbout: "Tentang",
      login: "Masuk dengan Discord", accountSettings: "Pengaturan akun", logout: "Keluar",
      ownerProfile: "Salin profil pemilik", copiedHint: "Data profil siap disalin.",
      heroEyebrow: "Halo, saya Locally.", heroTitle: "Tempat untuk hal-hal yang sedang saya buat.",
      heroDescription: "Saya sedang belajar membuat website, bot Discord, dan berbagai proyek kecil. Ini tempat untuk melihat apa yang sedang saya kerjakan.",
      viewProjects: "Lihat proyek", aboutMe: "Tentang saya",
      projectsEyebrow: "Yang sedang saya kerjakan", projectsTitle: "Proyek",
      projectsDescription: "Beberapa hal yang sedang dibuat, dipelajari, atau masih dalam proses.",
      botProjectTitle: "Dashboard bot Discord", botProjectDescription: "Dashboard untuk mengatur bot dan fitur server. Proyeknya masih saya perjuangkan.",
      botProjectState: "Sedang diperjuangkan :D", plannedState: "Masih rencana",
      robloxProjectTitle: "Roblox games", robloxProjectDescription: "Ide untuk game Roblox yang ingin saya kembangkan suatu saat nanti.",
      webProjectTitle: "Websites and tools", plannedState: "Still planned", botProjectState: "Still working on it :D", webProjectDescription: "Website dan alat yang mungkin akan saya buat setelah ide dan waktunya siap.",
      dashboardEyebrow: "Status dan layanan", dashboardTitle: "Layanan",
      dashboardDescription: "Informasi singkat tentang layanan Shiroows.",
      botStatusTitle: "Status bot", botStatusDescription: "Status layanan bot Discord Shiroows.",
      checking: "Memeriksa...", online: "Online", offline: "Offline", unavailable: "Status tidak tersedia",
      waitingHeartbeat: "Menunggu heartbeat terbaru.", lastHeartbeat: "Heartbeat terakhir",
      premiumTitle: "Shiroows Premium", premiumDescription: "Fitur tambahan untuk server yang membutuhkan lebih banyak kontrol.",
      comingSoon: "Segera hadir", discordTitle: "Komunitas Discord", discordDescription: "Tempat melihat kabar proyek, memberi saran, dan berdiskusi.",
      joinDiscord: "Buka server Discord",
      aboutEyebrow: "Sedikit tentang saya", aboutTitle: "Tentang",
      aboutBody: "Saya Locally. Saya suka belajar dan mencoba membuat sesuatu lewat website, bot Discord, dan proyek pribadi. Pembaruan mungkin tidak selalu rutin karena ada kegiatan sekolah dan hal lain.",
      footerNote: "Dibuat sendiri dengan HTML, CSS, dan JavaScript.",
      authChecking: "Memeriksa sesi...", authConnected: "Terhubung", authFallback: "Memakai data akun Discord yang tersimpan.",
      authUnavailable: "Layanan login belum bisa dihubungi. Coba lagi beberapa saat lagi.",
      loginError: "Login gagal", logoutError: "Gagal keluar",
      ownerBadge: "Pemilik website", accountLabel: "Akun"
    },
    en: {
      navHome: "Home", navProjects: "Projects", navServices: "Services", navAbout: "About",
      login: "Sign in with Discord", accountSettings: "Account settings", logout: "Sign out",
      ownerProfile: "Copy owner profile", copiedHint: "Profile data is ready to copy.",
      heroEyebrow: "Hi, I'm Locally.", heroTitle: "A small space for things I'm making.",
      heroDescription: "I'm learning to build websites, Discord bots, and small personal projects. This is where you can see what I'm working on.",
      viewProjects: "View projects", aboutMe: "About me",
      projectsEyebrow: "What I'm working on", projectsTitle: "Projects",
      projectsDescription: "A few things I'm building, learning, or still working on.",
      botProjectTitle: "Discord bot dashboard", botProjectDescription: "A dashboard for bot configuration and server features. Still working to make it happen.",
      botProjectState: "Still working on it :D", plannedState: "Still planned",
      robloxProjectTitle: "Roblox games", robloxProjectDescription: "Ideas for Roblox games I may develop in the future.",
      webProjectTitle: "Websites and tools", webProjectDescription: "Websites and tools I may build once the ideas and timing are right.",
      dashboardEyebrow: "Status and services", dashboardTitle: "Services",
      dashboardDescription: "A quick look at Shiroows services.",
      botStatusTitle: "Bot status", botStatusDescription: "Current status of Shiroows Discord bot services.",
      checking: "Checking...", online: "Online", offline: "Offline", unavailable: "Status unavailable",
      waitingHeartbeat: "Waiting for the latest heartbeat.", lastHeartbeat: "Last heartbeat",
      premiumTitle: "Shiroows Premium", premiumDescription: "Extra features for servers that need more control.",
      comingSoon: "Coming soon", discordTitle: "Discord community", discordDescription: "Project updates, suggestions, and conversations.",
      joinDiscord: "Open Discord server",
      aboutEyebrow: "A little about me", aboutTitle: "About",
      aboutBody: "I'm Locally. I enjoy learning and trying to build things through websites, Discord bots, and personal projects. Updates may be occasional because I also have school and other commitments.",
      footerNote: "Made with HTML, CSS, and JavaScript.",
      authChecking: "Checking session...", authConnected: "Connected", authFallback: "Using the Discord account data saved by Supabase.",
      authUnavailable: "The login service could not be reached. Please try again shortly.",
      loginError: "Login failed", logoutError: "Sign out failed",
      ownerBadge: "Website owner", accountLabel: "Account"
    }
  },
  accountText: {
    id: {
      back: "← Kembali ke website", eyebrow: "Akun pribadi", title: "Pengaturan akun",
      intro: "Kelola profil dan sesi Discord yang terhubung ke Shiroows.",
      loading: "Memeriksa sesi...", signedOutTitle: "Belum masuk",
      signedOutDescription: "Masuk dengan Discord dari halaman utama untuk membuka pengaturan akun.",
      goHome: "Kembali ke beranda", connectedAccount: "Akun terhubung", provider: "Penyedia login",
      userId: "ID pengguna", created: "Akun dibuat", lastSignIn: "Login terakhir",
      profileSettings: "Pengaturan profil website", displayNameLabel: "Nama tampilan",
      displayNameHelp: "Kosongkan untuk memakai nama Discord.", avatarLabel: "Foto profil",
      avatarHelp: "PNG, JPG, atau WebP. Maksimal 2 MB.", save: "Simpan perubahan",
      useDiscord: "Pakai foto Discord", session: "Sesi", copyId: "Salin ID akun",
      logout: "Keluar", footer: "Pengaturan akun", saving: "Menyimpan...", saved: "Profil berhasil disimpan.",
      avatarSaved: "Foto profil berhasil diunggah dan disimpan.", reset: "Foto profil Discord dipulihkan.",
      badFile: "Pilih gambar PNG, JPG, atau WebP dengan ukuran di bawah 2 MB.",
      failed: "Tidak dapat menyimpan profil", signedOut: "Kamu sudah keluar.",
      copied: "ID berhasil disalin.", copyFailed: "Tidak dapat menyalin ID.",
      serviceUnavailable: "Layanan login belum bisa dihubungi. Coba lagi nanti."
    },
    en: {
      back: "← Back to website", eyebrow: "Personal account", title: "Account settings",
      intro: "Manage the Discord profile and session connected to Shiroows.",
      loading: "Checking session...", signedOutTitle: "Not signed in",
      signedOutDescription: "Sign in with Discord from the homepage to open account settings.",
      goHome: "Back to home", connectedAccount: "Connected account", provider: "Login provider",
      userId: "User ID", created: "Account created", lastSignIn: "Last sign-in",
      profileSettings: "Website profile settings", displayNameLabel: "Display name",
      displayNameHelp: "Leave blank to use your Discord name.", avatarLabel: "Profile picture",
      avatarHelp: "PNG, JPG, or WebP. Maximum 2 MB.", save: "Save changes",
      useDiscord: "Use Discord picture", session: "Session", copyId: "Copy account ID",
      logout: "Sign out", footer: "Account settings", saving: "Saving...", saved: "Profile saved.",
      avatarSaved: "Profile picture uploaded and saved.", reset: "Discord picture restored.",
      badFile: "Choose a PNG, JPG, or WebP image under 2 MB.",
      failed: "Could not save the profile", signedOut: "You have been signed out.",
      copied: "ID copied.", copyFailed: "Could not copy ID.",
      serviceUnavailable: "The login service could not be reached. Try again later."
    }
  }
};

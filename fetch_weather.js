const fs = require("fs");
const { execSync } = require("child_process");

// ====== KONFIGURASI CONSTANT ======
const CONFIG = {
  LATITUDE: "-6.20",
  LONGITUDE: "106.84",
  TIMEZONE: "Asia/Jakarta",
  SCHEDULE_FILE: "schedule.json",
  LOG_FILE: "weather_log.md",
  TOTAL_ACTIVE_DAYS: 4, // Target hari aktif seminggu
  MIN_COMMITS: 3,       // Minimal commit (di atas 2)
  MAX_COMMITS_RANGE: 3, // Fluktuasi acak (3 + acak 0-2 = 3 s.d 5 commit)
};

const WEATHER_API_URL = `https://api.open-meteo.com/v1/forecast?latitude=${CONFIG.LATITUDE}&longitude=${CONFIG.LONGITUDE}&current_weather=true`;

// ====== FUNGSI UTILITAS ======

/**
 * Mendapatkan string format tahun dan minggu saat ini (Contoh: 2026-W28)
 */
function getWeekString(date = new Date()) {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
  const currentWeek = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  return `${date.getFullYear()}-W${currentWeek}`;
}

/**
 * Menggenerasikan array berisi tepat 4 hari acak yang unik (0 = Minggu, 6 = Sabtu)
 */
function generateRandomDays(targetCount) {
  const uniqueDays = new Set();
  while (uniqueDays.size < targetCount) {
    const randomDay = Math.floor(Math.random() * 7);
    uniqueDays.add(randomDay);
  }
  return Array.from(uniqueDays).sort((a, b) => a - b);
}

/**
 * Memuat jadwal minggu ini dari JSON, atau membuat baru jika belum ada/berganti minggu
 */
function loadOrUpdateSchedule() {
  const currentWeekStr = getWeekString();

  if (fs.existsSync(CONFIG.SCHEDULE_FILE)) {
    try {
      const savedData = JSON.parse(fs.readFileSync(CONFIG.SCHEDULE_FILE, "utf-8"));
      if (savedData.week === currentWeekStr) {
        return savedData;
      }
    } catch (error) {
      console.warn("Gagal membaca schedule.json lama, membuat ulang...");
    }
  }

  const newSchedule = {
    week: currentWeekStr,
    days: generateRandomDays(CONFIG.TOTAL_ACTIVE_DAYS),
  };

  fs.writeFileSync(CONFIG.SCHEDULE_FILE, JSON.stringify(newSchedule, null, 2));
  return newSchedule;
}

/**
 * Mengambil data cuaca terkini dari Open-Meteo API
 */
async function fetchCurrentWeather() {
  try {
    const response = await fetch(WEATHER_API_URL);
    if (!response.ok) throw new Error("Respons API tidak sukses");
    const data = await response.json();
    return data.current_weather;
  } catch (error) {
    console.error("Gagal mengambil data cuaca:", error.message);
    return null;
  }
}

/**
 * Mendapatkan representasi angka hari saat ini berdasarkan zona waktu target (WIB)
 */
function getCurrentDayInTimeZone(timeZone) {
  const dayName = new Date().toLocaleString("en-US", { timeZone, weekday: "short" });
  const daysMapping = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return daysMapping[dayName];
}

/**
 * Inisialisasi struktur berkas Markdown jika belum tersedia
 */
function initializeLogFile(filePath) {
  if (!fs.existsSync(filePath)) {
    const tableHeader = "| Waktu | Temperatur | Angin | Weather Code |\n|---|---:|---:|---:|\n";
    fs.writeFileSync(filePath, tableHeader);
  }
}

/**
 * Mengeksekusi perintah Git secara sinkronus
 */
function runGitCommand(command) {
  try {
    execSync(command, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

// ====== LOGIKA UTAMA ======

async function main() {
  const schedule = loadOrUpdateSchedule();
  const currentDay = getCurrentDayInTimeZone(CONFIG.TIMEZONE);

  console.log(`[JADWAL] Minggu: ${schedule.week}`);
  console.log(`[JADWAL] Hari Aktif (0=Min, 6=Sab): [${schedule.days.join(", ")}]`);
  console.log(`[STATUS] Hari Ini: ${currentDay}`);

  if (!schedule.days.includes(currentDay)) {
    console.log("-> Hari ini tidak masuk dalam jadwal pencatatan cuaca.");
    return;
  }

  const weatherData = await fetchCurrentWeather();
  if (!weatherData) {
    console.log("-> Proses dihentikan karena gagal memperoleh info cuaca.");
    return;
  }

  initializeLogFile(CONFIG.LOG_FILE);

  // Menentukan jumlah commit acak (Contoh: 3, 4, atau 5 commit)
  const totalCommitsToExecute = Math.floor(Math.random() * CONFIG.MAX_COMMITS_RANGE) + CONFIG.MIN_COMMITS;
  console.log(`-> Hari aktif terdeteksi. Memulai deretan ${totalCommitsToExecute} kontribusi...`);

  for (let step = 0; step < totalCommitsToExecute; step++) {
    // Memberikan modifikasi waktu fiktif per step agar konten berkas selalu unik di setiap commit
    const timestamp = new Date(Date.now() + step * 1000).toLocaleString("sv-SE", { timeZone: CONFIG.TIMEZONE });
    const logRow = `| ${timestamp} | ${weatherData.temperature}°C | ${weatherData.windspeed} km/h | ${weatherData.weathercode} |\n`;
    
    fs.appendFileSync(CONFIG.LOG_FILE, logRow);

    // Daftarkan perubahan ke Git Staging area
    if (step === 0) runGitCommand(`git add ${CONFIG.SCHEDULE_FILE}`);
    runGitCommand(`git add ${CONFIG.LOG_FILE}`);

    // Eksekusi Commit
    const isCommitted = runGitCommand(`git commit -m "chore: weather log update part ${step + 1}"`);
    if (isCommitted) {
      console.log(`   [✓] Commit ${step + 1}/${totalCommitsToExecute} berhasil.`);
    } else {
      console.log(`   [x] Commit ${step + 1}/${totalCommitsToExecute} dilewati (tidak ada perubahan).`);
    }
  }
}

main();

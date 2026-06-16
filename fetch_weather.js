const fs = require('fs');
const { execSync } = require('child_process');

const LATITUDE = "-6.20";
const LONGITUDE = "106.84";
const URL = `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current_weather=true`;

// Fungsi untuk mengambil data cuaca asli saat ini
async function fetchWeatherData() {
    try {
        const response = await fetch(URL);
        const data = await response.json();
        return data.current_weather || null;
    } catch (error) {
        console.error(`Gagal mengambil API cuaca: ${error.message}`);
        return null;
    }
}

async function runRandomLogger() {
    console.log("Memulai simulasi pencatatan cuaca acak...");

    // 1. Tentukan jumlah commit acak untuk HARI INI (1 sampai 4 commit)
    const minCommits = 1;
    const maxCommits = 4;
    const totalCommitsToday = Math.floor(Math.random() * (maxCommits - minCommits + 1) + minCommits);
    console.log(`Hari ini bot akan melakukan ${totalCommitsToday} commit acak.`);

    // Ambil data cuaca saat ini sebagai basis data log
    const weather = await fetchWeatherData();
    if (!weather) {
        console.log("Data cuaca tidak ditemukan, membatalkan proses.");
        return;
    }

    const temp = weather.temperature;
    const windspeed = weather.windspeed;
    const weatherDesc = weather.weathercode <= 3 ? "Cerah/Berawan" : "Hujan/Badai";

    // 2. Buat daftar waktu acak di MASA LALU (Mundur dari waktu sekarang)
    const randomHours = [];
    const sekarang = new Date();

    while (randomHours.length < totalCommitsToday) {
        const targetDate = new Date(sekarang.getTime());
        
        // Mengacak waktu mundur (antara 1 hingga 15 jam yang lalu)
        const jamMundur = Math.floor(Math.random() * 15) + 1;
        const menitMundur = Math.floor(Math.random() * 60);
        const detikMundur = Math.floor(Math.random() * 60);
        
        targetDate.setHours(targetDate.getHours() - jamMundur);
        targetDate.setMinutes(targetDate.getMinutes() - menitMundur);
        targetDate.setSeconds(detikMundur);
        
        const timeString = targetDate.toISOString();
        if (!randomHours.includes(timeString)) {
            randomHours.push(timeString);
        }
    }

    // Urutkan waktu dari yang paling lampau agar histori git berurutan kronologis
    randomHours.sort((a, b) => new Date(a) - new Date(b));

    // 3. Lakukan looping untuk membuat log dan commit di tempat
    const logFile = 'weather_log.md';
    
    // Inisialisasi header jika file belum ada
    if (!fs.existsSync(logFile)) {
        const header = "| Waktu (WIB) | Temperatur | Kecepatan Angin | Kondisi |\n| :--- | :---: | :---: | :--- |\n";
        fs.writeFileSync(logFile, header);
    }

    for (let i = 0; i < randomHours.length; i++) {
        const fakeTimeUTC = new Date(randomHours[i]);
        
        // Konversi ke format string WIB untuk isi tabel markdown
        const timeWIBStr = fakeTimeUTC.toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }).substring(0, 19);
        
        // Tulis baris baru ke Markdown
        const logEntry = `| ${timeWIBStr} | ${temp}°C | ${windspeed} km/h | ${weatherDesc} |\n`;
        fs.appendFileSync(logFile, logEntry);

        // Format waktu ISO untuk Git injection
        const gitTimestamp = fakeTimeUTC.toISOString();

        console.log(`Membuat commit ke-${i + 1} untuk jam: ${timeWIBStr}`);

        // Jalankan git commit langsung via Node.js dengan manipulasi tanggal
        try {
            execSync(`git add ${logFile}`);
            execSync(`git commit --date="${gitTimestamp}" -m "chore: update daily weather log (JS) [skip ci]"`, {
                env: {
                    ...process.env,
                    GIT_AUTHOR_DATE: gitTimestamp,
                    GIT_COMMITTER_DATE: gitTimestamp
                }
            });
        } catch (e) {
            console.log("Tidak ada perubahan atau terjadi error pada git commit.");
        }
    }

    // 4. Setelah semua commit selesai, dorong sekaligus ke GitHub
    try {
        console.log("Mendorong seluruh commit acak ke GitHub...");
        execSync('git push origin main');
        console.log("Semua proses selesai dengan sukses!");
    } catch (error) {
        console.error(`Gagal melakukan git push: ${error.message}`);
    }
}

runRandomLogger();

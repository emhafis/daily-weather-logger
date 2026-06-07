const fs = require('fs');

// Fungsi helper untuk menahan proses (delay)
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Konfigurasi koordinat lokasi (Bekasi/Jakarta)
const LATITUDE = "-6.20";
const LONGITUDE = "106.84";
const URL = `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current_weather=true`;

async function getWeather() {
    try {
        // --- RANDOM DELAY ---
        // Menentukan waktu tunggu acak antara 1 hingga 90 menit
        const minMinutes = 1;
        const maxMinutes = 90;
        const randomMs = Math.floor(Math.random() * (maxMinutes - minMinutes + 1) + minMinutes) * 60 * 1000;
        
        console.log(`Menunggu secara acak selama ${randomMs / 1000 / 60} menit agar kontribusi terlihat natural...`);
        await wait(randomMs);
        // --------------------
        
        console.log("Mengambil data cuaca terbaru...");
        const response = await fetch(URL);
        const data = await response.json();

        if (data.current_weather) {
            const current = data.current_weather;
            const temp = current.temperature;
            const windspeed = current.windspeed;
            const weatherCode = current.weathercode;
            
            // Konversi kode cuaca ke teks sederhana
            const weatherDesc = weatherCode <= 3 ? "Cerah/Berawan" : "Hujan/Badai";

            // Mengambil waktu lokal WIB (Asia/Jakarta) dengan format YYYY-MM-DD HH:mm:ss
            const now = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }).substring(0, 19);

            // Periksa apakah file log sudah ada. Jika belum, buat header tabel Markdown terlebih dahulu.
            const logFile = 'weather_log.md';
            if (!fs.existsSync(logFile)) {
                const header = "| Waktu (WIB) | Temperatur | Kecepatan Angin | Kondisi |\n| :--- | :---: | :---: | :--- |\n";
                fs.writeFileSync(logFile, header);
            }

            // Format teks baris tabel Markdown
            const logEntry = `| ${now} | ${temp}°C | ${windspeed} km/h | ${weatherDesc} |\n`;

            // Tulis (append) ke file log
            fs.appendFileSync(logFile, logEntry);
            console.log(`[${now}] Berhasil mencatat cuaca ke ${logFile}!`);
        } else {
            console.log("Gagal mengambil data cuaca dari API response.");
        }
    } catch (error) {
        console.error(`Terjadi kesalahan: ${error.message}`);
    }
}

getWeather();

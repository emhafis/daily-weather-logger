const fs = require('fs');

// Konfigurasi koordinat lokasi (Contoh: Bekasi/Jakarta sekitar -6.2, 106.8)
const LATITUDE = "-6.20";
const LONGITUDE = "106.84";
const URL = `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current_weather=true`;

async function getWeather() {
    try {
        const response = await fetch(URL);
        const data = await response.json();

        if (data.current_weather) {
            const current = data.current_weather;
            const temp = current.temperature;
            const windspeed = current.windspeed;

            // Mengubah kode cuaca angka menjadi teks sederhana
            const weatherCode = current.weathercode;
            const weatherDesc = weatherCode <= 3 ? "Cerah/Berawan" : "Hujan/Badai";

            const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

            // Format teks yang akan dimasukkan ke log (Tabel Markdown)
            const logEntry = `| ${now} | ${temp}°C | ${windspeed} km/h | ${weatherDesc} |\n`;

            // Tulis ke file log (append)
            fs.appendFileSync('weather_log.md', logEntry);
            console.log("Berhasil mencatat cuaca via JavaScript!");
        } else {
            console.log("Gagal mengambil data cuaca.");
        }
    } catch (error) {
        console.error(`Terjadi kesalahan: ${error.message}`);
    }
}

getWeather();

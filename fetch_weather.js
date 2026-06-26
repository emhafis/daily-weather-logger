const fs = require("fs");
const { execSync } = require("child_process");

const LATITUDE = "-6.20";
const LONGITUDE = "106.84";

const URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current_weather=true`;

const scheduleFile = "schedule.json";
const logFile = "weather_log.md";

function getWeekString(date = new Date()) {

    const firstDay = new Date(date.getFullYear(),0,1);

    const week = Math.ceil((((date-firstDay)/86400000)+firstDay.getDay()+1)/7);

    return `${date.getFullYear()}-W${week}`;
}

function randomDays() {

    const totalDays = Math.random() < 0.5 ? 3 : 4;

    const result = [];

    while(result.length < totalDays){

        const day = Math.floor(Math.random()*7);

        if(!result.includes(day)){

            result.push(day);

        }

    }

    return result.sort();

}

function loadSchedule(){

    const week = getWeekString();

    if(fs.existsSync(scheduleFile)){

        const data = JSON.parse(fs.readFileSync(scheduleFile));

        if(data.week === week){

            return data;

        }

    }

    const data = {

        week,

        days: randomDays()

    };

    fs.writeFileSync(scheduleFile,JSON.stringify(data,null,2));

    return data;

}

async function fetchWeather(){

    const response = await fetch(URL);

    const data = await response.json();

    return data.current_weather;

}

async function main(){

    const schedule = loadSchedule();

    const today = new Date().getDay();

    console.log("Minggu :",schedule.week);

    console.log("Hari aktif :",schedule.days);

    if(!schedule.days.includes(today)){

        console.log("Hari ini tidak dijadwalkan melakukan logging.");

        return;

    }

    const weather = await fetchWeather();

    if(!weather){

        console.log("Tidak dapat mengambil data.");

        return;

    }

    if(!fs.existsSync(logFile)){

        fs.writeFileSync(
            logFile,
`| Waktu | Temperatur | Angin | Weather Code |
|---|---:|---:|---:|
`
        );

    }

    const now = new Date();

    const line =
`| ${now.toLocaleString("sv-SE",{timeZone:"Asia/Jakarta"})} | ${weather.temperature}°C | ${weather.windspeed} km/h | ${weather.weathercode} |
`;

    fs.appendFileSync(logFile,line);

    execSync(`git add ${logFile} ${scheduleFile}`);

    try{

        execSync(`git commit -m "chore: weather log"`);

        console.log("Commit berhasil.");

    }catch{

        console.log("Tidak ada perubahan.");

    }

}

main();

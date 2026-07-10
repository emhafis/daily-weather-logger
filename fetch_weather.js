const fs = require("fs");
const { execSync } = require("child_process");

const LATITUDE = "-6.20";
const LONGITUDE = "106.84";

const WEATHER_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current_weather=true`;

const SCHEDULE_FILE = "schedule.json";
const LOG_FILE = "weather_log.md";

const ACTIVE_DAYS_PER_WEEK = 4;
const MIN_COMMITS = 3;
const MAX_COMMITS = 6;

function getWeekString(date = new Date()) {
  const firstDay = new Date(date.getFullYear(), 0, 1);

  const week = Math.ceil(
    (((date - firstDay) / 86400000) + firstDay.getDay() + 1) / 7
  );

  return `${date.getFullYear()}-W${week}`;
}

function randomDays() {
  const days = new Set();

  while (days.size < ACTIVE_DAYS_PER_WEEK) {
    days.add(Math.floor(Math.random() * 7));
  }

  return [...days].sort((a, b) => a - b);
}

function loadSchedule() {
  const currentWeek = getWeekString();

  if (fs.existsSync(SCHEDULE_FILE)) {
    const schedule = JSON.parse(fs.readFileSync(SCHEDULE_FILE, "utf8"));

    if (schedule.week === currentWeek) {
      return schedule;
    }
  }

  const schedule = {
    week: currentWeek,
    days: randomDays(),
  };

  fs.writeFileSync(
    SCHEDULE_FILE,
    JSON.stringify(schedule, null, 2)
  );

  return schedule;
}

async function fetchWeather() {
  const response = await fetch(WEATHER_URL);

  if (!response.ok) {
    throw new Error("Failed to fetch weather.");
  }

  const data = await response.json();

  return data.current_weather;
}

function createLogFile() {
  if (fs.existsSync(LOG_FILE)) return;

  fs.writeFileSync(
    LOG_FILE,
`| Waktu | Temperatur | Angin | Weather Code |
|---|---:|---:|---:|
`
  );
}

function appendLog(weather, index, totalCommit) {
  const now = new Date();

  const timestamp = now.toLocaleString("sv-SE", {
    timeZone: "Asia/Jakarta",
  });

  const line =
`| ${timestamp} | ${weather.temperature}°C | ${weather.windspeed} km/h | ${weather.weathercode} | commit ${index}/${totalCommit} |
`;

  fs.appendFileSync(LOG_FILE, line);
}

function randomCommitCount() {
  return (
    Math.floor(
      Math.random() * (MAX_COMMITS - MIN_COMMITS + 1)
    ) + MIN_COMMITS
  );
}

function gitCommit(message) {
  execSync(`git add ${LOG_FILE} ${SCHEDULE_FILE}`);

  execSync(
    `git commit -m "${message}"`,
    {
      stdio: "ignore",
    }
  );
}

async function main() {
  try {
    const schedule = loadSchedule();

    const today = new Date().getDay();

    console.log(`Week : ${schedule.week}`);
    console.log(`Active days : ${schedule.days.join(", ")}`);

    if (!schedule.days.includes(today)) {
      console.log("Today is not scheduled.");
      return;
    }

    const weather = await fetchWeather();

    createLogFile();

    const commitCount = randomCommitCount();

    console.log(`Creating ${commitCount} commits...`);

    for (let i = 1; i <= commitCount; i++) {
      appendLog(weather, i, commitCount);

      gitCommit(
        `chore(weather): update log (${i}/${commitCount})`
      );
    }

    console.log("Done.");
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

main();

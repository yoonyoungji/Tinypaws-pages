// Draws the home page costume calendar: January to December of this year, with each season's days marked.
(() => {
  // Recurring yearly windows, inclusive. end: [month, day]; day 0 = last day of that month.
  // art: has website-assets/<key>/ costume sprites (scripts/make_christmas_web_assets.py).
  const seasons = [
    { key: "christmas", start: [11, 1], end: [12, 25], sticker: "🎄", art: true },
    { key: "seolbim", start: [1, 1], end: [2, 0], sticker: "🧧", art: true },
    { key: "spring", start: [3, 1], end: [4, 30], sticker: "🌸", art: true },
    { key: "summer", start: [7, 1], end: [8, 30], sticker: "🏖️", art: true },
    { key: "halloween", start: [10, 1], end: [10, 30], sticker: "🎃", art: true },
  ];
  // Each month of a season shows the next three friends from this cast.
  const cast = ["capybara", "cat", "hedgehog", "poodle", "hamster", "russian-blue"];
  const board = document.querySelector("[data-costume-calendar]");
  if (!board) return;

  const now = new Date();
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  const previewSeason = new URLSearchParams(location.search).get("season");

  // Secret seasons stay a mystery gift until their reveal date (local ?season=<key> previews them).
  const secret = new Set();
  document.querySelectorAll("[data-secret-until]").forEach((item) => {
    const key = [...item.classList].find((name) => name.startsWith("season-")).slice(7);
    if (now >= new Date(item.dataset.secretUntil) || (isLocal && previewSeason === key)) {
      item.querySelector(".season-sticker").textContent = item.dataset.sticker;
      item.querySelector("strong").textContent = item.dataset.name;
      item.querySelector("span:last-child").textContent = item.querySelector("span:last-child").textContent.replace(/ · .*$/, "");
    } else {
      secret.add(key);
      item.classList.add("is-secret");
    }
  });

  const dayValue = (month, day) => month * 100 + day;
  const seasonOn = (year, month, day) => seasons.find(({ start, end }) => {
    const endDay = end[1] || new Date(year, end[0], 0).getDate();
    const value = dayValue(month, day);
    return value >= dayValue(...start) && value <= dayValue(end[0], endDay);
  });

  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  const pages = [];
  const year = now.getFullYear();
  for (let month = 1; month <= 12; month += 1) {
    const first = new Date(year, month - 1, 1);
    const isCurrent = month === now.getMonth() + 1;
    const days = new Date(year, month, 0).getDate();
    const monthSeason = seasonOn(year, month, 1) || seasonOn(year, month, days);
    const cells = Array.from({ length: first.getDay() }, () => "<i></i>");
    for (let day = 1; day <= days; day += 1) {
      const season = seasonOn(year, month, day);
      const isToday = isCurrent && day === now.getDate();
      const classes = [season && `mark mark-${secret.has(season.key) ? "secret" : season.key}`, isToday && "is-today"].filter(Boolean).join(" ");
      cells.push(`<span class="${classes}">${day}</span>`);
    }
    const hidden = monthSeason && secret.has(monthSeason.key);
    const sticker = monthSeason && (hidden ? "🎁" : monthSeason.sticker);
    const friends = monthSeason && monthSeason.art && !hidden
      ? cast.slice(((month - monthSeason.start[0] + 12) % 12) * 3 % cast.length).concat(cast).slice(0, 3)
        .map((slug) => `<img src="./website-assets/${monthSeason.key}/${slug}.png" alt="" loading="lazy">`).join("")
      : "";
    pages.push(`<article class="calendar-page${isCurrent ? " is-current" : ""}">`
      + `<header><b>${month}월</b>${friends ? `<span class="page-friends">${friends}</span>` : ""}${sticker ? `<span class="page-sticker">${sticker}</span>` : ""}</header>`
      + `<div class="calendar-days">${weekdays.map((name) => `<em>${name}</em>`).join("")}${cells.join("")}</div></article>`);
  }
  board.innerHTML = pages.join("");
})();

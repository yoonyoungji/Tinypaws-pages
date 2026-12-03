(() => {
  // Season windows match SeasonalCostume in the app and the home costume calendar (KST, end exclusive).
  const christmasStartsAt = Date.UTC(2026, 9, 31, 15); // 2026-11-01 00:00 KST
  const christmasEndsAt = Date.UTC(2026, 11, 25, 15); // 2026-12-26 00:00 KST
  const seolbimStartsAt = Date.UTC(2026, 11, 31, 15); // 2027-01-01 00:00 KST
  const seolbimEndsAt = Date.UTC(2027, 1, 28, 15); // 2027-03-01 00:00 KST
  const now = Date.now();
  const previewSeason = new URLSearchParams(location.search).get("season");
  // Seolbim stays secret until launch: its ?season preview only works on a local server.
  const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
  const canPreviewSeolbim = now >= seolbimStartsAt || isLocal;
  if ((previewSeason === "seolbim" && canPreviewSeolbim) || (!previewSeason && now >= seolbimStartsAt && now < seolbimEndsAt)) return applySeolbim();
  // Matches SeasonalCostume in the app: 2027-03-01 to 2027-05-01 00:00 KST (exclusive). ?season=spring previews it anywhere.
  const springStartsAt = Date.UTC(2027, 1, 28, 15);
  const springEndsAt = Date.UTC(2027, 3, 30, 15);
  if (previewSeason === "spring" || (!previewSeason && now >= springStartsAt && now < springEndsAt)) return applySpring();
  // Matches SeasonalCostume.summerRange in the app: every Jul 1 to Aug 31 00:00 KST (exclusive). ?season=summer previews it anywhere.
  const kstYear = new Date(now + 9 * 3600e3).getUTCFullYear();
  const inSummer = now >= Date.UTC(kstYear, 5, 30, 15) && now < Date.UTC(kstYear, 7, 30, 15);
  if (previewSeason === "summer" || (!previewSeason && inSummer)) return applySummer();
  // Matches SeasonalCostume.halloweenRange in the app: every Oct 1 to Oct 31 00:00 KST (exclusive). ?season=halloween previews it anywhere.
  const inHalloween = now >= Date.UTC(kstYear, 8, 30, 15) && now < Date.UTC(kstYear, 9, 30, 15);
  if (previewSeason === "halloween" || (!previewSeason && inHalloween)) return applyHalloween();
  const preview = previewSeason === "christmas";
  if (!preview && (now < christmasStartsAt || now >= christmasEndsAt)) return;

  // Apply the seasonal class before the stylesheet loads, so visitors do not
  // see the non-seasonal design flash during the event.
  document.documentElement.classList.add("christmas-site");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const swapCopy = () => {
    document.querySelectorAll("[data-christmas-text]").forEach((element) => {
      element.textContent = element.dataset.christmasText;
    });
    document.querySelectorAll("[data-christmas-html]").forEach((element) => {
      element.innerHTML = element.dataset.christmasHtml;
    });
  };

  // Character sprites → costume versions from scripts/make_christmas_web_assets.py.
  const costumeFor = (src) => src
    .replace(/\.\/character-assets\/capybara-walk\.png$/, "./website-assets/christmas/capybara-walk-1.png")
    .replace(/\.\/character-assets\/([a-z-]+)\.png$/, (match, slug) => (/-(walk|jump)$/.test(slug) ? match : `./website-assets/christmas/${slug}.png`))
    .replace(/\.\/website-assets\/walk\/([a-z-]+)-walk-(\d)\.png$/, (match, slug, frame) => `./website-assets/christmas/${slug}-walk-${(Number(frame) % 2) + 1}.png`);
  const dressCharacters = () => {
    document.querySelectorAll("img[src]").forEach((image) => {
      const src = image.getAttribute("src");
      const costume = costumeFor(src);
      if (costume !== src) image.setAttribute("src", costume);
    });
  };

  const fillStocking = () => {
    const goal = document.querySelector("[data-stocking-cups]");
    if (!goal) return;
    const render = (cups, target) => {
      goal.querySelectorAll("[data-stocking-count]").forEach((element) => { element.textContent = cups; });
      goal.querySelectorAll("[data-stocking-goal-label]").forEach((element) => { element.textContent = target; });
      // Wait a frame so the fill animates in from empty.
      requestAnimationFrame(() => goal.style.setProperty("--fill", Math.min(cups / target, 1)));
    };
    // HTML data attributes are the offline fallback; stocking.json is the number to edit.
    render(Number(goal.dataset.stockingCups) || 0, Number(goal.dataset.stockingGoal) || 100);
    fetch("./stocking.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(({ cups, goal: target }) => {
        if (Number.isFinite(cups) && Number.isFinite(target) && target > 0) render(cups, target);
      })
      .catch(() => {});
  };

  const snowHero = () => {
    const hero = document.querySelector(".home-hero");
    if (!hero) return;

    const canvas = document.createElement("canvas");
    canvas.className = "snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const ground = document.createElement("div");
    ground.className = "snow-ground";
    const walker = document.createElement("div");
    walker.className = "snow-walker";
    walker.setAttribute("aria-hidden", "true");
    walker.innerHTML = '<img src="./website-assets/christmas/capybara-walk-1.png" alt="">';
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "snow-toggle";
    hero.append(canvas, ground, walker, toggle);

    const context = canvas.getContext("2d");
    const walkFrame = walker.querySelector("img");
    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    new ResizeObserver(resize).observe(hero);

    const flakes = Array.from({ length: 90 }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: 1 + Math.random() * 2.4, speed: .3 + Math.random() * .8, phase: Math.random() * 6,
    }));
    const drawFlakes = () => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = "rgba(255, 255, 255, .85)";
      flakes.forEach((flake) => {
        context.beginPath();
        context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        context.fill();
      });
    };

    let running = !reduceMotion;
    let x = width * .72;
    let tick = 0;
    walker.style.transform = `translateX(${x}px)`;

    const setToggle = () => {
      toggle.textContent = running ? "눈 멈추기" : "눈 내리기";
      toggle.setAttribute("aria-pressed", String(running));
    };
    toggle.addEventListener("click", () => {
      running = !running;
      setToggle();
      if (running) requestAnimationFrame(step);
    });
    setToggle();
    drawFlakes();

    function step() {
      if (!running) return;
      tick += 1;
      flakes.forEach((flake) => {
        flake.y += flake.speed;
        flake.x += Math.sin((flake.y + flake.phase * 40) / 40) * .4;
        if (flake.y > height) { flake.y = -4; flake.x = Math.random() * width; }
      });
      drawFlakes();

      if (tick % 10 === 0) walkFrame.src = `./website-assets/christmas/capybara-walk-${((tick / 10) % 2) + 1}.png`;
      x -= .7;
      if (x < -90) x = width + 10;
      walker.style.transform = `translateX(${x}px)`;

      if (tick % 26 === 0) {
        const print = document.createElement("span");
        print.className = "snow-print";
        print.style.left = `${x + 50}px`;
        print.style.bottom = `${tick % 52 ? 26 : 30}px`;
        hero.append(print);
        setTimeout(() => { print.style.opacity = "0"; }, 1500);
        setTimeout(() => print.remove(), 4600);
      }
      requestAnimationFrame(step);
    }
    if (running) requestAnimationFrame(step);
  };

  const apply = () => {
    swapCopy();
    dressCharacters();
    fillStocking();
    snowHero();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, { once: true });
  else apply();

  function applySeolbim() {
    document.documentElement.classList.add("seolbim-site");
    const apply = () => {
      document.querySelectorAll("[data-seolbim-text]").forEach((element) => { element.textContent = element.dataset.seolbimText; });
      document.querySelectorAll("[data-seolbim-html]").forEach((element) => { element.innerHTML = element.dataset.seolbimHtml; });
      dressImages("seolbim");
      const hero = document.querySelector(".home-hero");
      if (!hero) return;
      const scene = document.createElement("div");
      scene.className = "seolbim-scene";
      scene.setAttribute("aria-hidden", "true");
      scene.innerHTML = '<span class="seolbim-sun"></span><span class="seolbim-band"></span>'
        + '<span class="seolbim-parade"><img src="./website-assets/seolbim/cat-walk-1.png" alt=""><img src="./website-assets/seolbim/capybara-walk-1.png" alt=""><img src="./website-assets/seolbim/hedgehog-walk-1.png" alt=""></span>';
      hero.append(scene);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frames = scene.querySelectorAll(".seolbim-parade img");
      let frame = 1;
      setInterval(() => {
        frame = frame === 1 ? 2 : 1;
        frames.forEach((image) => { image.src = image.src.replace(/-walk-\d\.png$/, `-walk-${frame}.png`); });
      }, 220);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, { once: true });
    else apply();
  }

  // Swap character sprites for website-assets/<dir>/ costume versions (scripts/make_christmas_web_assets.py).
  function dressImages(dir) {
    document.querySelectorAll("img[src]").forEach((image) => {
      const src = image.getAttribute("src");
      const dressed = src
        .replace(/\.\/character-assets\/capybara-walk\.png$/, `./website-assets/${dir}/capybara-walk-1.png`)
        .replace(/\.\/character-assets\/([a-z-]+)\.png$/, (match, slug) => (/-(walk|jump)$/.test(slug) ? match : `./website-assets/${dir}/${slug}.png`))
        .replace(/\.\/website-assets\/walk\/([a-z-]+)-walk-(\d)\.png$/, (match, slug, frame) => `./website-assets/${dir}/${slug}-walk-${(Number(frame) % 2) + 1}.png`);
      if (dressed === src) return;
      image.addEventListener("error", () => image.setAttribute("src", src), { once: true }); // costume not drawn yet
      image.setAttribute("src", dressed);
    });
  }

  function applySpring() {
    const petals = Array.from({ length: 16 }, (_, i) => `<span class="spring-petal" style="--x:${(i * 6.3 + 3) % 100}%;--d:${7 + (i % 5) * 1.6}s;--delay:-${(i * 1.3) % 9}s;--s:${.7 + (i % 3) * .25}"></span>`).join("");
    applyTheme("spring", `${petals}<span class="spring-meadow"></span>`);
  }

  function applySummer() {
    const bubbles = Array.from({ length: 10 }, (_, i) => `<span class="summer-bubble" style="--x:${(i * 9.7 + 4) % 100}%;--d:${6 + (i % 4) * 1.5}s;--delay:-${(i * 1.7) % 8}s;--s:${.6 + (i % 3) * .3}"></span>`).join("");
    applyTheme("summer", `<span class="summer-sun"></span><span class="summer-cloud"></span><span class="summer-cloud is-small"></span>${bubbles}<span class="summer-sea"></span><span class="summer-sand"></span><span class="summer-ball"></span>`);
  }

  function applyHalloween() {
    const bats = Array.from({ length: 6 }, (_, i) => `<span class="halloween-bat" style="--y:${14 + (i * 23) % 60}%;--d:${14 + (i % 3) * 5}s;--delay:-${i * 3.1}s">🦇</span>`).join("");
    applyTheme("halloween", `<span class="halloween-moon"></span>${bats}<span class="halloween-hill"></span>`);
  }

  // Seasonal home theme: <season>-site class, data-<season>-* copy, costume sprites, and a hero scene with a walking parade.
  function applyTheme(season, decorations) {
    document.documentElement.classList.add(`${season}-site`);
    const apply = () => {
      document.querySelectorAll(`[data-${season}-text]`).forEach((element) => { element.textContent = element.getAttribute(`data-${season}-text`); });
      document.querySelectorAll(`[data-${season}-html]`).forEach((element) => { element.innerHTML = element.getAttribute(`data-${season}-html`); });
      dressImages(season);
      const hero = document.querySelector(".home-hero");
      if (!hero) return;
      const scene = document.createElement("div");
      scene.className = `${season}-scene`;
      scene.setAttribute("aria-hidden", "true");
      scene.innerHTML = `${decorations}<span class="${season}-parade">${["cat", "capybara", "hedgehog"].map((slug) => `<img src="./website-assets/${season}/${slug}-walk-1.png" alt="">`).join("")}</span>`;
      hero.append(scene);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frames = scene.querySelectorAll(`.${season}-parade img`);
      let frame = 1;
      setInterval(() => {
        frame = frame === 1 ? 2 : 1;
        frames.forEach((image) => { image.src = image.src.replace(/-walk-\d\.png$/, `-walk-${frame}.png`); });
      }, 220);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, { once: true });
    else apply();
  }
})();

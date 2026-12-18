(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const select = (buttons, active) => {
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button === active)));
  };
  const dateKey = (now = new Date()) => {
    const two = n => String(n).padStart(2, "0");
    return now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
  };

  function startClock() {
    const ui=byId("study-clock")?.dataset;
    const ctrl = ui?.control?.split("/") || ["Start","Reset","5 min break","Pause","Resume","Back to focus","Start again"];
    const messages = ui?.status?.split("/") || ["Ready for a little focus time?","Ready for a break?","Focusing together.","A little time to yourself.","Focus paused.","Break paused.","Focus complete. Take a moment for yourself.","Break complete. Ready to return?"];
    const clock = byId("clock");
    const status = byId("clock-message");
    const toggle = byId("clock-toggle");
    const rest = byId("clock-break");
    const choices = document.querySelectorAll(".timer-widget [data-minutes]");
    let focus = document.querySelector('.timer-widget [aria-pressed="true"]');
    let onBreak = false;
    let remaining = Number(focus.dataset.minutes) * 60000;
    let deadline = null;
    let interval = null;

    function showTime(ms) {
      const seconds = Math.ceil(ms / 1000);
      const display = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
        String(seconds % 60).padStart(2, "0");
      if (clock.textContent !== display) clock.textContent = display;
    }
    function stop() {
      clearInterval(interval);
      interval = null;
      deadline = null;
    }
    function update() {
      if (deadline === null) return;
      remaining = Math.max(0, deadline - Date.now());
      showTime(remaining);
      if (remaining === 0) {
        stop();
        toggle.textContent = ctrl[6];
        status.textContent = onBreak ? messages[7] : messages[6];
      }
    }
    function reset() {
      stop();
      remaining = (onBreak ? 5 : Number(focus.dataset.minutes)) * 60000;
      showTime(remaining);
      select(choices, onBreak ? null : focus);
      status.textContent = onBreak ? messages[1] : messages[0];
      rest.textContent = onBreak ? ctrl[5] : ctrl[2];
      toggle.textContent = ctrl[0];
    }
    function run() {
      if (remaining === 0) reset();
      deadline = Date.now() + remaining;
      toggle.textContent = ctrl[3];
      status.textContent = onBreak ? messages[3] : messages[2];
      interval = setInterval(update, 250);
    }
    toggle.addEventListener("click", () => {
      if (deadline === null) {
        run();
      } else {
        update();
        if (remaining === 0) return;
        stop();
        toggle.textContent = ctrl[4];
        status.textContent = onBreak ? messages[5] : messages[4];
      }
    });
    byId("clock-reset").addEventListener("click", reset);
    choices.forEach(button => button.addEventListener("click", () => {
      if (!onBreak && focus === button) return;
      onBreak = false;
      focus = button;
      reset();
    }));
    rest.addEventListener("click", () => {
      onBreak = !onBreak;
      reset();
      if (onBreak) run();
    });
    // Throttled background tabs catch up from the deadline in a single tick.
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
  }

  function startWater() {
    const key = "pupwell.water.today.v1";
    const input = byId("drink-size");
    const buttons = document.querySelectorAll(".water-widget [data-unit]");
    const total = byId("water-total");
    const status = byId("water-message");
    const storageNote = byId("water-storage");
    const undo = byId("drink-undo");
    const clear = byId("drink-clear");
    const history = document.querySelector(".drink-history");
    const list = byId("drink-list");
    const ozToMl = 29.5735295625;
    const units = {ml: "mL", oz: "fl oz"};
    const format = new Intl.NumberFormat("en-US", {maximumFractionDigits: 2});
    let day = dateKey();
    let unit = "ml";
    let drinks = [];
    let local = true;
    let confirmClear = false;

    function memoryOnly() {
      local = false;
      storageNote.textContent = "Browser storage is unavailable. Changes only last while this page is open.";
    }
    function load() {
      if (!local) return;
      drinks = [];
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        let data;
        try { data = JSON.parse(raw); }
        catch { localStorage.removeItem(key); return; }
        if (data && data.day === day && Array.isArray(data.drinks) &&
            data.drinks.every(ml => Number.isFinite(ml) && ml > 0 && ml <= 1e7)) {
          drinks = data.drinks;
          if (data.unit === "oz" || data.unit === "ml") unit = data.unit;
        } else {
          localStorage.removeItem(key);
        }
      } catch { memoryOnly(); }
    }
    function save() {
      if (!local) return;
      try {
        if (drinks.length) localStorage.setItem(key, JSON.stringify({day, drinks, unit}));
        else localStorage.removeItem(key);
      } catch { memoryOnly(); }
    }
    const amount = ml => format.format(unit === "oz" ? ml / ozToMl : ml) + " " + units[unit];
    function disarmClear() {
      confirmClear = false;
      clear.textContent = "Clear today";
    }
    function draw(message) {
      disarmClear();
      input.removeAttribute("aria-invalid");
      select(buttons, Array.from(buttons).find(b => b.dataset.unit === unit));
      byId("drink-unit").textContent = "(" + units[unit] + ")";
      const sum = drinks.reduce((a, b) => a + b, 0);
      total.textContent = amount(sum);
      undo.disabled = clear.disabled = history.hidden = drinks.length === 0;
      const count = drinks.length + (drinks.length === 1 ? " drink" : " drinks");
      byId("history-label").textContent = count + " today";
      list.replaceChildren(...drinks.map(ml => {
        const item = document.createElement("li");
        item.textContent = amount(ml);
        return item;
      }));
      status.textContent = message || (drinks.length ? count + " logged today." : "No drinks logged yet.");
    }
    function checkDay() {
      const today = dateKey();
      if (day === today) return;
      day = today;
      load();
      if (!local) drinks = [];
      draw();
    }
    load();
    if (unit === "oz") input.value = "8";
    draw();
    buttons.forEach(button => button.addEventListener("click", () => {
      checkDay();
      if (unit === button.dataset.unit) return;
      unit = button.dataset.unit;
      input.value = unit === "oz" ? "8" : "250";
      save();
      draw();
    }));
    byId("drink-form").addEventListener("submit", event => {
      event.preventDefault();
      checkDay();
      disarmClear();
      const value = input.valueAsNumber;
      if (!Number.isFinite(value) || value <= 0 || !input.validity.valid || value > 99999) {
        input.setAttribute("aria-invalid", "true");
        status.textContent = "Enter a drink size from 0.01 to 99,999 with up to two decimal places.";
        input.focus();
        return;
      }
      const ml = unit === "oz" ? value * ozToMl : value;
      drinks.push(ml);
      save();
      draw("Added " + amount(ml) + ". Total today " + amount(drinks.reduce((a,b) => a+b, 0)) + ".");
    });
    undo.addEventListener("click", () => {
      checkDay();
      if (!drinks.length) return;
      const removed = drinks.pop();
      save();
      draw("Removed " + amount(removed) + (drinks.length ? "." : ". The log is empty."));
    });
    clear.addEventListener("click", () => {
      checkDay();
      if (!drinks.length) return;
      if (!confirmClear) {
        confirmClear = true;
        clear.textContent = "Confirm clear";
        status.textContent = "Clear all of today’s drinks? Press Confirm clear to empty the log.";
        return;
      }
      drinks = [];
      save();
      draw();
      input.focus();
    });
    clear.addEventListener("blur", () => {
      if (confirmClear) draw();
    });
    window.addEventListener("storage", event => {
      if (local && (event.key === key || event.key === null)) {
        day = dateKey();
        const currentUnit = unit;
        load();
        unit = currentUnit;
        draw();
      }
    });
    function waitForMidnight() {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      setTimeout(() => { checkDay(); waitForMidnight(); }, tomorrow - now + 100);
    }
    waitForMidnight();
    document.addEventListener("visibilitychange", checkDay);
    window.addEventListener("pageshow", checkDay);
  }

  function startJournal() {
    const card = byId("prompt-text");
    const entry = byId("entry-text");
    const message = byId("entry-message");
    const topics = document.querySelectorAll(".journal-widget [data-topic]");
    const prompts = {
      wins: [
        card.textContent.trim(),
        "What did you try today that you would have put off a month ago?",
        "Which moment would you like to replay for a friend?",
        "Who made something a little easier for you today? What did they do?",
        "What did you make time for, even on a busy day?",
        "What small detail did you notice that made you smile?",
        "Which part of an unfinished task did you manage to do?"
      ],
      release: [
        "What can wait until you have a little more room for it?",
        "Which expectation could you soften for the rest of today?",
        "What would you say to a friend who had the day you just had?",
        "Is there a decision you can leave open until you know more?",
        "What’s one thing you’d like to put down for the evening?",
        "Which part of a complicated day would you like to leave on this page?",
        "What could someone else help you carry tomorrow?"
      ],
      tomorrow: [
        "What would make the first ten minutes of tomorrow a little gentler?",
        "Which familiar part of the day could hold a small moment just for you?",
        "What’s one thing you’d enjoy looking forward to tomorrow?",
        "What would you like to have within reach when you sit down to work?",
        "If tomorrow gets busy, what’s the smallest version of your plan?",
        "Who might enjoy a quick hello from you tomorrow?",
        "What would you like to remember when you close the door behind you?"
      ]
    };
    let topic = "wins";
    let writtenPrompt = "";
    const seen = {wins: 0, release: -1, tomorrow: -1};

    function next() {
      const list = prompts[topic];
      seen[topic] = (seen[topic] + 1) % list.length;
      card.textContent = list[seen[topic]];
      message.textContent = entry.value.trim() ? "Your writing is still here. Downloads keep the prompt you started with." : "";
    }
    topics.forEach(button => button.addEventListener("click", () => {
      if (button.dataset.topic === topic) return;
      topic = button.dataset.topic;
      select(topics, button);
      next();
    }));
    byId("prompt-next").addEventListener("click", next);
    entry.addEventListener("input", () => {
      if (!entry.value.trim()) writtenPrompt = "";
      else if (!writtenPrompt) writtenPrompt = card.textContent;
      message.textContent = "";
    });
    byId("entry-download").addEventListener("click", () => {
      const prompt = writtenPrompt || card.textContent;
      const text = [dateKey(), prompt, entry.value].join("\n\n") + "\n";
      const a = document.createElement("a");
      let url;
      try {
        url = URL.createObjectURL(new Blob([text], {type: "text/plain;charset=utf-8"}));
        a.href = url;
        a.download = "pupwell-journal-" + dateKey() + ".txt";
        document.body.append(a);
        a.click();
        message.textContent = "Check your downloads for " + a.download + ".";
      } catch {
        message.textContent = "Couldn’t download here. Copy your words into a note before leaving.";
      } finally {
        a.remove();
        if (url) setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    });
  }

  if (byId("clock")) startClock();
  if (byId("drink-form")) startWater();
  if (byId("prompt-text")) startJournal();
})();

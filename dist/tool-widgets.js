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
    const form = byId("drink-form");
    const log = form.closest(".water-log");
    const size = byId("drink-size");
    const unit = byId("drink-unit");
    const list = byId("drink-list");
    const actions = log.querySelector(".log-actions");
    const confirm = log.querySelector(".log-confirm");
    const error = byId("water-message");
    const format = new Intl.NumberFormat(document.documentElement.lang, {maximumFractionDigits: 2});
    const ui = log.dataset;
    const mlPerUSoz = 29.5735295625;
    const entries = [];

    function draw() {
      const total = entries.reduce((sum, entry) => sum + entry.ml, 0);
      byId("water-total").textContent = format.format(total) + " mL";
      byId("water-ounces").textContent = (total > 0 && total / mlPerUSoz < .005
        ? "<" + format.format(0.01) : format.format(total / mlPerUSoz)) + " US fl oz";
      list.hidden = actions.hidden = !entries.length;
      confirm.hidden = true;
      list.replaceChildren();
      entries.forEach(({label}, i) => {
        const row = document.createElement("li");
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = ui.remove || "Remove";
        remove.setAttribute("aria-label", (ui.entry || "Remove entry {n}").replace("{n}", i + 1) + ", " + label);
        remove.onclick = () => {
          entries.splice(i, 1);
          draw();
          (list.children[Math.min(i, entries.length - 1)]?.querySelector("button") || size).focus();
        };
        row.append(label, remove);
        list.append(row);
      });
    }
    size.oninput = () => {
      error.hidden = true;
      size.removeAttribute("aria-invalid");
    };
    form.onsubmit = event => {
      event.preventDefault();
      const raw = size.value.normalize("NFKC").trim().replace(",", ".");
      const amount = Number(raw);
      if (!/^(?:\d+|\d*\.\d{1,2})$/.test(raw) || amount <= 0) {
        error.hidden = false;
        error.textContent = ui.error || "Enter a positive amount with up to two decimals, like 8.5.";
        size.setAttribute("aria-invalid", "true");
        size.focus();
        return;
      }
      const oz = unit.value === "oz";
      entries.push({ml: oz ? amount * mlPerUSoz : amount,
                    label: format.format(amount) + (oz ? " US fl oz" : " mL")});
      size.value = "";
      draw();
      list.scrollTop = list.scrollHeight;
    };
    byId("drink-clear").onclick = () => {
      confirm.hidden = false;
      actions.hidden = true;
      byId("drink-keep").focus();
    };
    byId("drink-keep").onclick = () => {
      confirm.hidden = true;
      actions.hidden = false;
      byId("drink-clear").focus();
    };
    byId("drink-confirm").onclick = () => {
      entries.length = 0;
      draw();
      size.focus();
    };
    byId("drink-print").onclick = () => window.print();
    log.hidden = false;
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

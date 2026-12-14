"""Static, English controls for the standalone browser tools."""


def widget(slug):
    if slug == "puppy-focus-timer":
        return """
<section class="widget timer-widget" aria-label="Focus timer">
  <div class="pool" aria-hidden="true">
    <img class="water-scene" src="/assets/pool.webp" alt="" fetchpriority="high">
    <img class="float" src="/assets/float.svg" alt="">
  </div>
  <div class="clock-panel">
    <div class="tabs" role="group" aria-label="Focus duration">
      <button type="button" data-minutes="5" aria-pressed="false">5 min</button>
      <button type="button" data-minutes="15" aria-pressed="false">15 min</button>
      <button type="button" data-minutes="25" aria-pressed="true">25 min</button>
      <button type="button" data-minutes="45" aria-pressed="false">45 min</button>
    </div>
    <div id="clock" class="metric" role="timer" aria-label="Time remaining" aria-live="off">25:00</div>
    <p id="clock-message" class="fine" role="status">Ready for a little focus time?</p>
    <div class="row">
      <button type="button" id="clock-toggle" class="primary">Start</button>
      <button type="button" id="clock-reset">Reset</button>
      <button type="button" id="clock-break">5 min break</button>
    </div>
    <p class="fine">Keep this page open. The timer ends quietly. Picking another duration resets the clock.</p>
  </div>
  <noscript>Enable JavaScript to start the timer.</noscript>
</section>"""
    raise ValueError("Unsupported widget")

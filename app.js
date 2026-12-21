(() => {
  const experience = document.getElementById("experience");
  const gate = document.getElementById("gate");
  const stage = document.getElementById("stage");
  const openBtn = document.getElementById("openBtn");
  const gateStatus = document.getElementById("gateStatus");
  const videoFrame = document.getElementById("videoFrame");
  const introVideo = document.getElementById("introVideo");
  const loopVideo = document.getElementById("loopVideo");
  const stageLoading = document.getElementById("stageLoading");
  const stageError = document.getElementById("stageError");
  const retryBtn = document.getElementById("retryBtn");
  const replayBtn = document.getElementById("replayBtn");
  const toggleNoteBtn = document.getElementById("toggleNoteBtn");

  const NOTE_REVEAL_SECONDS = 2.4;
  let noteTimer = null;
  let loopArmed = false;

  function clearNoteTimer() {
    if (noteTimer !== null) {
      window.clearTimeout(noteTimer);
      noteTimer = null;
    }
  }

  function showLoading(visible) {
    stageLoading.hidden = !visible;
  }

  function showError(visible) {
    stageError.hidden = !visible;
  }

  function switchToLoop() {
    if (videoFrame.dataset.phase === "loop") return;
    videoFrame.dataset.phase = "loop";
    experience.dataset.note = "visible";

    loopVideo.currentTime = 0;
    const playPromise = loopVideo.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        showError(true);
      });
    }
  }

  function unlockLoopVideo() {
    if (loopArmed) return;
    loopArmed = true;
    const attempt = loopVideo.play();
    if (attempt && typeof attempt.then === "function") {
      attempt
        .then(() => {
          if (videoFrame.dataset.phase !== "loop") {
            loopVideo.pause();
            loopVideo.currentTime = 0;
          }
        })
        .catch(() => {
          // Will retry when intro ends
        });
    }
  }

  async function startBouquet(fromReplay = false) {
    clearNoteTimer();
    showError(false);
    showLoading(true);
    videoFrame.dataset.phase = "intro";

    if (!fromReplay) {
      experience.dataset.state = "playing";
      gate.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("tabindex", "-1");
      stage.setAttribute("aria-hidden", "false");
      replayBtn.focus({ preventScroll: true });
    }

    if (fromReplay) {
      experience.dataset.note = "";
    }

    loopVideo.pause();
    loopVideo.currentTime = 0;
    introVideo.pause();
    introVideo.currentTime = 0;

    unlockLoopVideo();

    try {
      await introVideo.play();
      showLoading(false);
      noteTimer = window.setTimeout(() => {
        experience.dataset.note = "visible";
      }, NOTE_REVEAL_SECONDS * 1000);
    } catch {
      showLoading(false);
      showError(true);
    }
  }

  introVideo.addEventListener("timeupdate", () => {
    if (introVideo.currentTime >= NOTE_REVEAL_SECONDS) {
      experience.dataset.note = "visible";
      clearNoteTimer();
    }
  });

  introVideo.addEventListener("ended", () => {
    switchToLoop();
  });

  introVideo.addEventListener("waiting", () => {
    if (experience.dataset.state === "playing" && videoFrame.dataset.phase !== "loop") {
      showLoading(true);
    }
  });

  introVideo.addEventListener("playing", () => {
    showLoading(false);
  });

  introVideo.addEventListener("error", () => {
    if (experience.dataset.state === "playing") {
      showLoading(false);
      showError(true);
    } else {
      gateStatus.textContent = "No se encontró el video. Probá recargar la página.";
    }
  });

  openBtn.addEventListener("click", () => {
    gateStatus.textContent = "";
    startBouquet(false);
  });

  replayBtn.addEventListener("click", () => {
    startBouquet(true);
  });

  retryBtn.addEventListener("click", () => {
    startBouquet(true);
  });

  toggleNoteBtn.addEventListener("click", () => {
    const isHidden = experience.dataset.noteHidden === "true";
    const nextHidden = !isHidden;
    experience.dataset.noteHidden = String(nextHidden);
    toggleNoteBtn.setAttribute("aria-pressed", String(nextHidden));
    toggleNoteBtn.textContent = nextHidden ? "Mostrar mensaje" : "Solo el ramo";
  });

  // Escape reveals the message again if hidden
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && experience.dataset.noteHidden === "true") {
      experience.dataset.noteHidden = "false";
      toggleNoteBtn.setAttribute("aria-pressed", "false");
      toggleNoteBtn.textContent = "Solo el ramo";
    }
  });

  // Begin buffering gently while on the gate screen
  introVideo.load();
})();

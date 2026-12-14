// StarFlash — Interactive Flash Card Engine + Printable Sheet Generator

(function () {
  const STORAGE_KEY = "starflash_progress_v1";

  const SUBJECTS = {
    addition: {
      label: "Addition",
      levels: window.ADDITION_LEVELS || []
    },
    subtraction: {
      label: "Subtraction",
      levels: window.SUBTRACTION_LEVELS || []
    },
    reading: {
      label: "Reading",
      levels: window.READING_LEVELS || []
    }
  };

  // App state
  const state = {
    subject: "addition",
    level: 1,
    deckIndices: [],
    pos: 0,
    isFlipped: false,
    filterUnmastered: false,
    showDots: true,
    sessionMissed: new Set(),
    sessionComplete: false,
    mastered: loadProgress()
  };

  // DOM refs
  const dom = {
    subjectTabs: document.querySelectorAll(".subject-tab"),
    levelGrid: document.getElementById("level-grid"),
    totalStars: document.getElementById("total-stars"),
    levelTitle: document.getElementById("level-title"),
    levelSubtitle: document.getElementById("level-subtitle"),
    btnShuffle: document.getElementById("btn-shuffle"),
    btnFilterMissed: document.getElementById("btn-filter-missed"),
    btnToggleDots: document.getElementById("btn-toggle-dots"),
    btnResetLevel: document.getElementById("btn-reset-level"),
    cardCounter: document.getElementById("card-counter"),
    progressFill: document.getElementById("progress-fill"),
    levelMastery: document.getElementById("level-mastery"),
    cardStage: document.getElementById("card-stage"),
    flashcard: document.getElementById("flashcard"),
    cardBadgeFront: document.getElementById("card-badge-front"),
    cardBadgeBack: document.getElementById("card-badge-back"),
    cardStatusDot: document.getElementById("card-status-dot"),
    frontMain: document.getElementById("front-main"),
    frontDots: document.getElementById("front-dots"),
    backMain: document.getElementById("back-main"),
    backSub: document.getElementById("back-sub"),
    backTip: document.getElementById("back-tip"),
    btnSpeakFront: document.getElementById("btn-speak-front"),
    btnSpeakBack: document.getElementById("btn-speak-back"),
    actionBar: document.getElementById("action-bar"),
    btnPrev: document.getElementById("btn-prev"),
    btnNext: document.getElementById("btn-next"),
    btnGotIt: document.getElementById("btn-got-it"),
    btnReview: document.getElementById("btn-review"),
    celebrationBox: document.getElementById("celebration-box"),
    celebrationTitle: document.getElementById("celebration-title"),
    celebrationText: document.getElementById("celebration-text"),
    btnPracticeAgain: document.getElementById("btn-practice-again"),
    btnPracticeMissedNow: document.getElementById("btn-practice-missed-now"),
    btnNextLevel: document.getElementById("btn-next-level"),
    btnPrintOpen: document.getElementById("btn-print-open"),
    printModal: document.getElementById("print-modal"),
    printModalDesc: document.getElementById("print-modal-desc"),
    btnPrintClose: document.getElementById("btn-print-close"),
    btnPrintCancel: document.getElementById("btn-print-cancel"),
    btnPrintNow: document.getElementById("btn-print-now"),
    printArea: document.getElementById("print-area")
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.mastered));
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  function levelKey(subject, level) {
    return `${subject}_L${level}`;
  }

  function getMasteredSet(subject, level) {
    const arr = state.mastered[levelKey(subject, level)] || [];
    return new Set(arr);
  }

  function setCardMastered(subject, level, cardIdx, isMastered) {
    const key = levelKey(subject, level);
    const set = getMasteredSet(subject, level);
    if (isMastered) set.add(cardIdx);
    else set.delete(cardIdx);
    state.mastered[key] = Array.from(set);
    saveProgress();
  }

  function getCurrentLevelData() {
    const list = SUBJECTS[state.subject].levels;
    return list[state.level - 1] || list[0];
  }

  function buildDeckIndices(shuffle = false) {
    const levelData = getCurrentLevelData();
    const masteredSet = getMasteredSet(state.subject, state.level);
    let indices = levelData.cards.map((_, idx) => idx);

    if (state.filterUnmastered) {
      const unmastered = indices.filter((idx) => !masteredSet.has(idx));
      if (unmastered.length > 0) {
        indices = unmastered;
      } else {
        state.filterUnmastered = false;
      }
    }

    if (shuffle) {
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
    }

    state.deckIndices = indices;
    state.pos = 0;
    state.isFlipped = false;
    state.sessionComplete = false;
    state.sessionMissed.clear();
  }

  function renderLevelGrid() {
    const levels = SUBJECTS[state.subject].levels;
    let totalMastered = 0;
    let totalCards = 0;

    dom.levelGrid.innerHTML = "";
    levels.forEach((lvl) => {
      const mCount = getMasteredSet(state.subject, lvl.level).size;
      const cCount = lvl.cards.length;
      totalMastered += mCount;
      totalCards += cCount;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-pill";
      if (lvl.level === state.level) btn.classList.add("active");
      if (mCount >= cCount && cCount > 0) btn.classList.add("completed");
      btn.title = `${lvl.title} (${mCount}/${cCount} mastered)`;
      btn.innerHTML = `
        <span class="level-pill-num">L${lvl.level}</span>
        <span class="level-pill-count">${mCount}/${cCount}</span>
      `;
      btn.addEventListener("click", () => {
        state.level = lvl.level;
        state.filterUnmastered = false;
        buildDeckIndices(false);
        renderAll();
      });
      dom.levelGrid.appendChild(btn);
    });

    dom.totalStars.textContent = `★ ${totalMastered} / ${totalCards} Mastered`;
  }

  function renderDots(card) {
    dom.frontDots.innerHTML = "";
    if (
      state.subject === "reading" ||
      !state.showDots ||
      card.a > 15 ||
      card.b > 15 ||
      card.answer > 20
    ) {
      dom.frontDots.classList.add("hidden");
      return;
    }

    dom.frontDots.classList.remove("hidden");

    if (state.subject === "addition") {
      const groupA = document.createElement("div");
      groupA.className = "dot-group";
      for (let i = 0; i < card.a; i++) {
        const d = document.createElement("span");
        d.className = "dot a";
        groupA.appendChild(d);
      }
      const op = document.createElement("span");
      op.className = "dot-op";
      op.textContent = "+";

      const groupB = document.createElement("div");
      groupB.className = "dot-group";
      for (let i = 0; i < card.b; i++) {
        const d = document.createElement("span");
        d.className = "dot b";
        groupB.appendChild(d);
      }

      if (card.a > 0) dom.frontDots.appendChild(groupA);
      if (card.a > 0 && card.b > 0) dom.frontDots.appendChild(op);
      if (card.b > 0) dom.frontDots.appendChild(groupB);
    } else if (state.subject === "subtraction") {
      const group = document.createElement("div");
      group.className = "dot-group";
      group.style.maxWidth = "260px";
      const remain = card.a - card.b;
      for (let i = 0; i < remain; i++) {
        const d = document.createElement("span");
        d.className = "dot a";
        group.appendChild(d);
      }
      for (let i = 0; i < card.b; i++) {
        const d = document.createElement("span");
        d.className = "dot crossed";
        group.appendChild(d);
      }
      dom.frontDots.appendChild(group);
    }
  }

  function renderCard() {
    const levelData = getCurrentLevelData();
    const masteredSet = getMasteredSet(state.subject, state.level);

    dom.levelTitle.textContent = levelData.title;
    dom.levelSubtitle.textContent = levelData.subtitle;
    dom.levelMastery.textContent = `${masteredSet.size} / ${levelData.cards.length} Got It`;

    dom.btnFilterMissed.classList.toggle("active", state.filterUnmastered);
    dom.btnToggleDots.classList.toggle("hidden", state.subject === "reading");
    dom.btnToggleDots.classList.toggle("active", state.showDots);

    if (state.sessionComplete) {
      dom.cardStage.classList.add("hidden");
      dom.actionBar.classList.add("hidden");
      dom.celebrationBox.classList.remove("hidden");

      const missedCount = state.sessionMissed.size;
      if (missedCount === 0) {
        dom.celebrationTitle.textContent = `Level ${state.level} Complete!`;
        dom.celebrationText.textContent = `Amazing work! You went through all ${state.deckIndices.length} cards without missing a beat.`;
        dom.btnPracticeMissedNow.classList.add("hidden");
      } else {
        dom.celebrationTitle.textContent = `Great Practice on Level ${state.level}!`;
        dom.celebrationText.textContent = `You finished the set! ${missedCount} card${missedCount === 1 ? "" : "s"} marked to practice again.`;
        dom.btnPracticeMissedNow.classList.remove("hidden");
        dom.btnPracticeMissedNow.textContent = `Practice ${missedCount} Missed Card${missedCount === 1 ? "" : "s"}`;
      }

      dom.btnNextLevel.classList.toggle("hidden", state.level >= 10);
      dom.progressFill.style.width = "100%";
      dom.cardCounter.textContent = `Finished ${state.deckIndices.length} of ${state.deckIndices.length}`;
      return;
    }

    dom.cardStage.classList.remove("hidden");
    dom.actionBar.classList.remove("hidden");
    dom.celebrationBox.classList.add("hidden");

    const cardIdx = state.deckIndices[state.pos];
    const card = levelData.cards[cardIdx];
    const isMastered = masteredSet.has(cardIdx);

    dom.cardCounter.textContent = `Card ${state.pos + 1} of ${state.deckIndices.length}`;
    const pct = Math.round(((state.pos + 1) / state.deckIndices.length) * 100);
    dom.progressFill.style.width = `${pct}%`;

    dom.cardBadgeFront.textContent = `Level ${state.level} · #${cardIdx + 1}`;
    dom.cardStatusDot.classList.toggle("hidden", !isMastered);
    dom.flashcard.classList.toggle("flipped", state.isFlipped);

    if (state.subject === "reading") {
      dom.frontMain.textContent = card.word;
      dom.frontMain.classList.toggle("long-word", card.word.length >= 10);
      dom.frontDots.classList.add("hidden");

      dom.cardBadgeBack.textContent = "Sound It Out";
      dom.backMain.textContent = card.word;
      dom.backMain.classList.toggle("long-word", card.word.length >= 10);
      dom.backSub.textContent = card.phonics;
      dom.backTip.textContent = `“${card.sentence}”`;
    } else {
      dom.frontMain.textContent = card.front;
      dom.frontMain.classList.remove("long-word");
      renderDots(card);

      dom.cardBadgeBack.textContent = "Answer";
      dom.backMain.textContent = String(card.answer);
      dom.backMain.classList.remove("long-word");
      dom.backSub.textContent = `${card.front} = ${card.answer}`;
      dom.backTip.textContent = card.tip;
    }

    dom.btnPrev.disabled = state.pos === 0;
  }

  function renderAll() {
    document.body.dataset.subject = state.subject;
    dom.subjectTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.subject === state.subject);
    });
    renderLevelGrid();
    renderCard();
  }

  function flipCard() {
    if (state.sessionComplete) return;
    state.isFlipped = !state.isFlipped;
    dom.flashcard.classList.toggle("flipped", state.isFlipped);
    if (state.isFlipped) {
      speakOnFlip();
    } else if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function advanceCard() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (state.pos + 1 >= state.deckIndices.length) {
      state.sessionComplete = true;
      renderAll();
    } else {
      state.pos += 1;
      state.isFlipped = false;
      renderCard();
    }
  }

  function prevCard() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (state.pos > 0) {
      state.pos -= 1;
      state.isFlipped = false;
      renderCard();
    }
  }

  function markGotIt() {
    if (state.sessionComplete) return;
    const cardIdx = state.deckIndices[state.pos];
    setCardMastered(state.subject, state.level, cardIdx, true);
    state.sessionMissed.delete(cardIdx);
    renderLevelGrid();
    advanceCard();
  }

  function markPracticeAgain() {
    if (state.sessionComplete) return;
    const cardIdx = state.deckIndices[state.pos];
    setCardMastered(state.subject, state.level, cardIdx, false);
    state.sessionMissed.add(cardIdx);
    renderLevelGrid();
    advanceCard();
  }

  // Speech synthesis
  function speakText(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = 0.88;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  }

  function speakOnFlip() {
    if (state.sessionComplete) return;
    const levelData = getCurrentLevelData();
    const card = levelData.cards[state.deckIndices[state.pos]];
    if (state.subject === "reading") {
      speakText(card.word);
    } else {
      const opWord = state.subject === "addition" ? "plus" : "minus";
      speakText(`${card.a} ${opWord} ${card.b} equals ${card.answer}`);
    }
  }

  function speakCurrentCard(forceBack = false) {
    if (state.sessionComplete) return;
    const levelData = getCurrentLevelData();
    const card = levelData.cards[state.deckIndices[state.pos]];
    const speakingBack = forceBack || state.isFlipped;

    if (state.subject === "reading") {
      if (speakingBack) {
        speakText(`${card.word}. ${card.sentence}`);
      } else {
        speakText(card.word);
      }
    } else {
      const opWord = state.subject === "addition" ? "plus" : "minus";
      if (speakingBack) {
        speakText(`${card.a} ${opWord} ${card.b} equals ${card.answer}`);
      } else {
        speakText(`${card.a} ${opWord} ${card.b}`);
      }
    }
  }

  // =========================================================
  // Printable Card Sheet Generator
  // =========================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildPrintSheets(layout) {
    const levelData = getCurrentLevelData();
    const subjectLabel = SUBJECTS[state.subject].label;
    const cards = levelData.cards;
    dom.printArea.innerHTML = "";

    if (layout === "foldable") {
      // 8 foldable cards per page (2 cols x 4 rows)
      const perPage = 8;
      const totalPages = Math.ceil(cards.length / perPage);

      for (let p = 0; p < totalPages; p++) {
        const slice = cards.slice(p * perPage, (p + 1) * perPage);
        const page = document.createElement("div");
        page.className = "print-page";

        const header = `
          <div class="print-page-header">
            <span>StarFlash · ${escapeHtml(subjectLabel)} — ${escapeHtml(levelData.title)}</span>
            <span>Cut dashed border · Fold dotted center · Page ${p + 1} of ${totalPages}</span>
          </div>
        `;

        const itemsHtml = slice
          .map((card, i) => {
            const num = p * perPage + i + 1;
            if (state.subject === "reading") {
              const smallCls = card.word.length >= 10 ? " small" : "";
              return `
                <div class="fold-card">
                  <div class="fold-half fold-front">
                    <span class="fold-label">Reading L${state.level} · #${num}</span>
                    <div class="fold-main${smallCls}">${escapeHtml(card.word)}</div>
                    <span class="fold-label">Front</span>
                  </div>
                  <div class="fold-half">
                    <span class="fold-label">${escapeHtml(card.phonics)}</span>
                    <div class="fold-detail">“${escapeHtml(card.sentence)}”</div>
                    <span class="fold-label">Back</span>
                  </div>
                </div>
              `;
            } else {
              return `
                <div class="fold-card">
                  <div class="fold-half fold-front">
                    <span class="fold-label">${escapeHtml(subjectLabel)} L${state.level} · #${num}</span>
                    <div class="fold-main">${escapeHtml(card.front)}</div>
                    <span class="fold-label">Front</span>
                  </div>
                  <div class="fold-half">
                    <span class="fold-label">Answer</span>
                    <div class="fold-answer">${escapeHtml(card.answer)}</div>
                    <div class="fold-detail">${escapeHtml(card.front)} = ${escapeHtml(card.answer)}</div>
                  </div>
                </div>
              `;
            }
          })
          .join("");

        page.innerHTML = `${header}<div class="print-grid-foldable">${itemsHtml}</div>`;
        dom.printArea.appendChild(page);
      }
    } else {
      // Cut-out fronts (10 per page) + 1-page compact Answer Key
      const perPage = 10;
      const totalCardPages = Math.ceil(cards.length / perPage);

      for (let p = 0; p < totalCardPages; p++) {
        const slice = cards.slice(p * perPage, (p + 1) * perPage);
        const page = document.createElement("div");
        page.className = "print-page";

        const header = `
          <div class="print-page-header">
            <span>StarFlash · ${escapeHtml(subjectLabel)} — ${escapeHtml(levelData.title)}</span>
            <span>Cut-Out Fronts · Page ${p + 1} of ${totalCardPages}</span>
          </div>
        `;

        const itemsHtml = slice
          .map((card, i) => {
            const num = p * perPage + i + 1;
            const mainText = state.subject === "reading" ? card.word : card.front;
            const smallCls = state.subject === "reading" && card.word.length >= 10 ? " small" : "";
            return `
              <div class="front-only-card">
                <span class="fold-label">${escapeHtml(subjectLabel)} Level ${state.level} · #${num}</span>
                <div class="front-only-main${smallCls}">${escapeHtml(mainText)}</div>
                <span class="fold-label">StarFlash</span>
              </div>
            `;
          })
          .join("");

        page.innerHTML = `${header}<div class="print-grid-fronts">${itemsHtml}</div>`;
        dom.printArea.appendChild(page);
      }

      // Answer Key Page
      const keyPage = document.createElement("div");
      keyPage.className = "print-page";
      const keyItems = cards
        .map((card, idx) => {
          const num = idx + 1;
          if (state.subject === "reading") {
            return `<div class="answer-key-item"><strong>#${num} ${escapeHtml(card.word)}</strong> (${escapeHtml(card.phonics)})</div>`;
          }
          return `<div class="answer-key-item"><strong>#${num}</strong> ${escapeHtml(card.front)} = <strong>${escapeHtml(card.answer)}</strong></div>`;
        })
        .join("");

      keyPage.innerHTML = `
        <div class="print-page-header">
          <span>Answer Key · ${escapeHtml(subjectLabel)} — ${escapeHtml(levelData.title)}</span>
          <span>50 Cards</span>
        </div>
        <div class="answer-key-grid">${keyItems}</div>
      `;
      dom.printArea.appendChild(keyPage);
    }
  }

  // =========================================================
  // Event Listeners
  // =========================================================
  dom.subjectTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.subject = tab.dataset.subject;
      state.filterUnmastered = false;
      buildDeckIndices(false);
      renderAll();
    });
  });

  dom.flashcard.addEventListener("click", (e) => {
    if (e.target.closest(".btn-speak")) return;
    flipCard();
  });

  dom.btnSpeakFront.addEventListener("click", (e) => {
    e.stopPropagation();
    speakCurrentCard(false);
  });

  dom.btnSpeakBack.addEventListener("click", (e) => {
    e.stopPropagation();
    speakCurrentCard(true);
  });

  dom.btnPrev.addEventListener("click", prevCard);
  dom.btnNext.addEventListener("click", advanceCard);
  dom.btnGotIt.addEventListener("click", markGotIt);
  dom.btnReview.addEventListener("click", markPracticeAgain);

  dom.btnShuffle.addEventListener("click", () => {
    buildDeckIndices(true);
    renderAll();
  });

  dom.btnFilterMissed.addEventListener("click", () => {
    const masteredSet = getMasteredSet(state.subject, state.level);
    const total = getCurrentLevelData().cards.length;
    if (!state.filterUnmastered && masteredSet.size >= total) {
      alert("You have already mastered all 50 cards in this level! Click Reset if you want to start fresh.");
      return;
    }
    state.filterUnmastered = !state.filterUnmastered;
    buildDeckIndices(false);
    renderAll();
  });

  dom.btnToggleDots.addEventListener("click", () => {
    state.showDots = !state.showDots;
    renderCard();
  });

  dom.btnResetLevel.addEventListener("click", () => {
    const ok = confirm(`Reset mastery stars for ${SUBJECTS[state.subject].label} Level ${state.level}?`);
    if (!ok) return;
    delete state.mastered[levelKey(state.subject, state.level)];
    saveProgress();
    state.filterUnmastered = false;
    buildDeckIndices(false);
    renderAll();
  });

  dom.btnPracticeAgain.addEventListener("click", () => {
    state.filterUnmastered = false;
    buildDeckIndices(true);
    renderAll();
  });

  dom.btnPracticeMissedNow.addEventListener("click", () => {
    state.deckIndices = Array.from(state.sessionMissed);
    state.pos = 0;
    state.isFlipped = false;
    state.sessionComplete = false;
    state.sessionMissed.clear();
    renderAll();
  });

  dom.btnNextLevel.addEventListener("click", () => {
    if (state.level < 10) {
      state.level += 1;
      state.filterUnmastered = false;
      buildDeckIndices(false);
      renderAll();
    }
  });

  // Print Modal
  function openPrintModal() {
    const levelData = getCurrentLevelData();
    dom.printModalDesc.textContent = `Print all ${levelData.cards.length} cards for ${SUBJECTS[state.subject].label} — ${levelData.title}.`;
    dom.printModal.classList.remove("hidden");
  }

  function closePrintModal() {
    dom.printModal.classList.add("hidden");
  }

  dom.btnPrintOpen.addEventListener("click", openPrintModal);
  dom.btnPrintClose.addEventListener("click", closePrintModal);
  dom.btnPrintCancel.addEventListener("click", closePrintModal);
  dom.printModal.addEventListener("click", (e) => {
    if (e.target === dom.printModal) closePrintModal();
  });

  dom.btnPrintNow.addEventListener("click", () => {
    const checked = document.querySelector('input[name="print-layout"]:checked');
    const layout = checked ? checked.value : "foldable";
    buildPrintSheets(layout);
    closePrintModal();
    window.print();
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (!dom.printModal.classList.contains("hidden")) {
      if (e.key === "Escape") closePrintModal();
      return;
    }
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

    if (e.code === "Space" || e.key === "Enter") {
      if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
      e.preventDefault();
      flipCard();
    } else if (e.key === "ArrowRight") {
      advanceCard();
    } else if (e.key === "ArrowLeft") {
      prevCard();
    } else if (e.key === "g" || e.key === "G") {
      markGotIt();
    } else if (e.key === "r" || e.key === "R") {
      markPracticeAgain();
    } else if (e.key === "s" || e.key === "S") {
      speakCurrentCard();
    }
  });

  // Init
  buildDeckIndices(false);
  renderAll();
})();

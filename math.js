// 1,000 Math Flash Cards:
// - 10 progressive levels of 50 Addition cards (500 cards)
// - 10 progressive levels of 50 Subtraction cards (500 cards)
// Tailored for Early Learners (Ages 5-7, K-1st building up to 2nd grade 2-digit math)

(function () {
  // Deterministic PRNG so every level always has the same consistent 50 cards
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(arr, seed) {
    const out = arr.slice();
    const rand = mulberry32(seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // Pick exactly `count` items from `pool`. If pool.length < count, cycle through
  // shuffled copies so every core fact is practiced evenly without back-to-back repeats.
  function pickCards(pool, count, seed) {
    const unique = [];
    const seen = new Set();
    for (const item of pool) {
      const key = `${item.a}${item.op}${item.b}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }

    const result = [];
    let round = 0;
    while (result.length < count) {
      const batch = seededShuffle(unique, seed + round * 997);
      for (const item of batch) {
        if (result.length >= count) break;
        // Avoid immediate duplicate at round boundary
        if (result.length > 0) {
          const prev = result[result.length - 1];
          if (prev.a === item.a && prev.b === item.b && prev.op === item.op) {
            continue;
          }
        }
        result.push(item);
      }
      round++;
    }
    return result;
  }

  function addTip(a, b) {
    if (b === 0 || a === 0) return "Adding 0 keeps the number the same!";
    if (a === b) return `Double fact! Two ${a}s make ${a + b}.`;
    if (a + b === 10) return "Friendly 10 pair!";
    if (a >= 10 || b >= 10) {
      const onesA = a % 10;
      const onesB = b % 10;
      if (onesA + onesB >= 10) {
        return `Add the ones (${onesA} + ${onesB} = ${onesA + onesB}), carry 1 ten, then add the tens.`;
      }
      return `Add the tens (${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10}) and the ones (${onesA} + ${onesB}).`;
    }
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    return `Start at ${big} and count up ${small}.`;
  }

  function subTip(a, b) {
    if (b === 0) return "Taking away 0 leaves the number the same!";
    if (a === b) return "Any number minus itself is 0!";
    if (b === 1) return `Just count back 1 from ${a}.`;
    if (a >= 20 && b >= 10) {
      const onesA = a % 10;
      const onesB = b % 10;
      if (onesA < onesB) {
        return `Borrow 1 ten so ${onesA} becomes ${onesA + 10}, then subtract ${onesB}.`;
      }
      return `Subtract the tens (${Math.floor(a / 10) * 10} − ${Math.floor(b / 10) * 10}) and the ones (${onesA} − ${onesB}).`;
    }
    if (a > 10 && b < 10 && (a % 10) < b) {
      const toTen = a % 10;
      const rem = b - toTen;
      return `Jump back ${toTen} to ${a - toTen}, then back ${rem} more.`;
    }
    return `Start at ${a} and count back ${b}.`;
  }

  function makeAddCard(a, b) {
    return {
      a,
      b,
      op: "+",
      front: `${a} + ${b}`,
      answer: a + b,
      tip: addTip(a, b)
    };
  }

  function makeSubCard(a, b) {
    return {
      a,
      b,
      op: "−",
      front: `${a} − ${b}`,
      answer: a - b,
      tip: subTip(a, b)
    };
  }

  function buildAdditionLevels() {
    const levels = [];

    // Level 1: Sums up to 5
    {
      const pool = [];
      for (let a = 0; a <= 5; a++) {
        for (let b = 0; b <= 5 - a; b++) {
          pool.push(makeAddCard(a, b));
        }
      }
      levels.push({
        level: 1,
        title: "Level 1: Sums up to 5",
        subtitle: "First addition facts (0 to 5)",
        cards: pickCards(pool, 50, 101)
      });
    }

    // Level 2: Sums up to 10 (focus on 6..10 plus a few warm-ups)
    {
      const pool = [];
      for (let a = 1; a <= 9; a++) {
        for (let b = 1; b <= 10 - a; b++) {
          if (a + b >= 5 && a + b <= 10) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 2,
        title: "Level 2: Sums up to 10",
        subtitle: "Making 10 & single-digit sums",
        cards: pickCards(pool, 50, 102)
      });
    }

    // Level 3: Sums up to 12
    {
      const pool = [];
      for (let a = 2; a <= 10; a++) {
        for (let b = 2; b <= 10; b++) {
          if (a + b >= 8 && a + b <= 12) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 3,
        title: "Level 3: Sums up to 12",
        subtitle: "Crossing 10 with confidence",
        cards: pickCards(pool, 50, 103)
      });
    }

    // Level 4: Sums up to 15
    {
      const pool = [];
      for (let a = 3; a <= 12; a++) {
        for (let b = 3; b <= 12; b++) {
          if (a + b >= 11 && a + b <= 15) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 4,
        title: "Level 4: Sums up to 15",
        subtitle: "Building teen-number facts",
        cards: pickCards(pool, 50, 104)
      });
    }

    // Level 5: Sums up to 20
    {
      const pool = [];
      for (let a = 4; a <= 15; a++) {
        for (let b = 4; b <= 15; b++) {
          if (a + b >= 13 && a + b <= 20) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 5,
        title: "Level 5: Sums up to 20",
        subtitle: "Mastering all facts to 20",
        cards: pickCards(pool, 50, 105)
      });
    }

    // Level 6: Adding 10s & 2-digit + 1-digit (no regrouping)
    {
      const pool = [];
      for (let a = 11; a <= 58; a++) {
        const onesA = a % 10;
        for (let b = 1; b <= 9 - onesA; b++) {
          if (onesA > 0) pool.push(makeAddCard(a, b));
        }
      }
      // Also include clean tens like 20 + 10, 30 + 20
      for (let t1 = 10; t1 <= 60; t1 += 10) {
        for (let t2 = 10; t2 <= 30; t2 += 10) {
          pool.push(makeAddCard(t1, t2));
        }
      }
      levels.push({
        level: 6,
        title: "Level 6: 2-Digit + 1-Digit (Easy)",
        subtitle: "Adding ones & tens without carrying",
        cards: pickCards(pool, 50, 106)
      });
    }

    // Level 7: 2-digit + 1-digit WITH regrouping
    {
      const pool = [];
      for (let a = 14; a <= 69; a++) {
        const onesA = a % 10;
        if (onesA < 3) continue;
        for (let b = 10 - onesA; b <= 9; b++) {
          pool.push(makeAddCard(a, b));
        }
      }
      levels.push({
        level: 7,
        title: "Level 7: 2-Digit + 1-Digit (Carrying)",
        subtitle: "Jumping into the next ten",
        cards: pickCards(pool, 50, 107)
      });
    }

    // Level 8: 2-digit + 2-digit (no regrouping)
    {
      const pool = [];
      for (let a = 11; a <= 68; a++) {
        const tA = Math.floor(a / 10);
        const oA = a % 10;
        if (oA === 0) continue;
        for (let b = 11; b <= 58; b++) {
          const tB = Math.floor(b / 10);
          const oB = b % 10;
          if (oB > 0 && oA + oB <= 9 && tA + tB <= 9) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 8,
        title: "Level 8: 2-Digit + 2-Digit (Easy)",
        subtitle: "Adding tens and ones without carrying",
        cards: pickCards(pool, 50, 108)
      });
    }

    // Level 9: 2-digit + 2-digit WITH regrouping (sums <= 99)
    {
      const pool = [];
      for (let a = 15; a <= 79; a++) {
        const oA = a % 10;
        if (oA < 2) continue;
        for (let b = 15; b <= 79; b++) {
          const oB = b % 10;
          if (oA + oB >= 10 && a + b <= 99) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 9,
        title: "Level 9: 2-Digit + 2-Digit (Carrying)",
        subtitle: "Regrouping ones into tens (up to 99)",
        cards: pickCards(pool, 50, 109)
      });
    }

    // Level 10: Challenge 2-digit addition (sums 100 to 160)
    {
      const pool = [];
      for (let a = 35; a <= 89; a++) {
        for (let b = 25; b <= 79; b++) {
          if (a + b >= 100 && a + b <= 160 && (a % 10) + (b % 10) >= 10) {
            pool.push(makeAddCard(a, b));
          }
        }
      }
      levels.push({
        level: 10,
        title: "Level 10: Super Math Challenge",
        subtitle: "Big 2-digit addition over 100!",
        cards: pickCards(pool, 50, 110)
      });
    }

    return levels;
  }

  function buildSubtractionLevels() {
    const levels = [];

    // Level 1: Subtracting within 5
    {
      const pool = [];
      for (let a = 1; a <= 5; a++) {
        for (let b = 0; b <= a; b++) {
          pool.push(makeSubCard(a, b));
        }
      }
      levels.push({
        level: 1,
        title: "Level 1: Subtract within 5",
        subtitle: "First take-away facts (0 to 5)",
        cards: pickCards(pool, 50, 201)
      });
    }

    // Level 2: Subtracting within 10
    {
      const pool = [];
      for (let a = 5; a <= 10; a++) {
        for (let b = 1; b <= a; b++) {
          pool.push(makeSubCard(a, b));
        }
      }
      levels.push({
        level: 2,
        title: "Level 2: Subtract within 10",
        subtitle: "Taking away from 5 to 10",
        cards: pickCards(pool, 50, 202)
      });
    }

    // Level 3: Subtracting from 10 to 12
    {
      const pool = [];
      for (let a = 9; a <= 12; a++) {
        for (let b = 2; b <= a - 1; b++) {
          pool.push(makeSubCard(a, b));
        }
      }
      levels.push({
        level: 3,
        title: "Level 3: Subtract from 10–12",
        subtitle: "Counting back across 10",
        cards: pickCards(pool, 50, 203)
      });
    }

    // Level 4: Subtracting within 15
    {
      const pool = [];
      for (let a = 11; a <= 15; a++) {
        for (let b = 2; b <= 11; b++) {
          if (a - b >= 1) pool.push(makeSubCard(a, b));
        }
      }
      levels.push({
        level: 4,
        title: "Level 4: Subtract within 15",
        subtitle: "Building teen-number subtraction",
        cards: pickCards(pool, 50, 204)
      });
    }

    // Level 5: Subtracting within 20
    {
      const pool = [];
      for (let a = 13; a <= 20; a++) {
        for (let b = 4; b <= 14; b++) {
          if (a - b >= 1 && a - b <= 15) pool.push(makeSubCard(a, b));
        }
      }
      levels.push({
        level: 5,
        title: "Level 5: Subtract within 20",
        subtitle: "Mastering subtraction facts to 20",
        cards: pickCards(pool, 50, 205)
      });
    }

    // Level 6: Subtracting 10s & 2-digit − 1-digit (no borrowing)
    {
      const pool = [];
      for (let a = 22; a <= 69; a++) {
        const oA = a % 10;
        for (let b = 1; b <= oA; b++) {
          pool.push(makeSubCard(a, b));
        }
      }
      for (let t1 = 30; t1 <= 90; t1 += 10) {
        for (let t2 = 10; t2 < t1; t2 += 10) {
          pool.push(makeSubCard(t1, t2));
        }
      }
      levels.push({
        level: 6,
        title: "Level 6: 2-Digit − 1-Digit (Easy)",
        subtitle: "Taking away ones & tens without borrowing",
        cards: pickCards(pool, 50, 206)
      });
    }

    // Level 7: 2-digit − 1-digit WITH borrowing
    {
      const pool = [];
      for (let a = 21; a <= 75; a++) {
        const oA = a % 10;
        if (oA > 7) continue;
        for (let b = oA + 1; b <= 9; b++) {
          pool.push(makeSubCard(a, b));
        }
      }
      levels.push({
        level: 7,
        title: "Level 7: 2-Digit − 1-Digit (Borrowing)",
        subtitle: "Crossing down into the lower ten",
        cards: pickCards(pool, 50, 207)
      });
    }

    // Level 8: 2-digit − 2-digit (no borrowing)
    {
      const pool = [];
      for (let a = 24; a <= 98; a++) {
        const tA = Math.floor(a / 10);
        const oA = a % 10;
        if (oA < 2) continue;
        for (let b = 11; b < a; b++) {
          const tB = Math.floor(b / 10);
          const oB = b % 10;
          if (oB >= 1 && oB <= oA && tB < tA) {
            pool.push(makeSubCard(a, b));
          }
        }
      }
      levels.push({
        level: 8,
        title: "Level 8: 2-Digit − 2-Digit (Easy)",
        subtitle: "Subtracting tens and ones without borrowing",
        cards: pickCards(pool, 50, 208)
      });
    }

    // Level 9: 2-digit − 2-digit WITH borrowing
    {
      const pool = [];
      for (let a = 31; a <= 87; a++) {
        const oA = a % 10;
        if (oA > 7) continue;
        for (let b = 12; b <= a - 12; b++) {
          const oB = b % 10;
          if (oB > oA) {
            pool.push(makeSubCard(a, b));
          }
        }
      }
      levels.push({
        level: 9,
        title: "Level 9: 2-Digit − 2-Digit (Borrowing)",
        subtitle: "Regrouping tens to subtract ones",
        cards: pickCards(pool, 50, 209)
      });
    }

    // Level 10: Challenge subtraction (from 60 to 100, with borrowing & zeros)
    {
      const pool = [];
      for (let a = 60; a <= 100; a++) {
        const oA = a % 10;
        for (let b = 23; b <= a - 15; b++) {
          const oB = b % 10;
          if (oB > oA && oB >= 3) {
            pool.push(makeSubCard(a, b));
          }
        }
      }
      levels.push({
        level: 10,
        title: "Level 10: Super Subtraction Challenge",
        subtitle: "Tough 2-digit subtraction up to 100!",
        cards: pickCards(pool, 50, 210)
      });
    }

    return levels;
  }

  window.ADDITION_LEVELS = buildAdditionLevels();
  window.SUBTRACTION_LEVELS = buildSubtractionLevels();
})();

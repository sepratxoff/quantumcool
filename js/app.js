/**
 * Mission: Quantum Willow! — Interactive Bilingual Kids STEM Lab
 * Copyright (c) 2026 DBB Capital Ventures LLC. All rights reserved.
 */

// Self-contained zero-CDN celebratory confetti burst
    window.confetti = function(opts) {
      try {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const count = (opts && opts.particleCount) || 80;
        const cv = document.createElement('canvas');
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
        document.body.appendChild(cv);
        const w = cv.width = window.innerWidth;
        const h = cv.height = window.innerHeight;
        const ctx = cv.getContext('2d');
        const palette = ['#4f46e5', '#06b6d4', '#fbbf24', '#10b981', '#ec4899', '#8b5cf6'];
        const parts = Array.from({ length: count }, () => ({
          x: w * 0.5,
          y: h * ((opts && opts.origin && opts.origin.y) || 0.65),
          vx: (Math.random() - 0.5) * 14,
          vy: -Math.random() * 13 - 4,
          size: Math.random() * 7 + 4,
          rot: Math.random() * 6.28,
          vr: (Math.random() - 0.5) * 0.25,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 1
        }));
        function tick() {
          ctx.clearRect(0, 0, w, h);
          let alive = 0;
          parts.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.34;
            p.rot += p.vr;
            p.life -= 0.014;
            if (p.life > 0 && p.y < h + 20) {
              alive++;
              ctx.save();
              ctx.globalAlpha = Math.max(0, p.life);
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rot);
              ctx.fillStyle = p.color;
              ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
              ctx.restore();
            }
          });
          if (alive > 0) requestAnimationFrame(tick);
          else cv.remove();
        }
        requestAnimationFrame(tick);
      } catch (e) {}
    };
    // =====================================================
    // STATE & STORAGE
    // =====================================================
    const state = {
      activeTab: 'meet',
      soundEnabled: true,
      speaking: false,
      badges: { meet: false, maze: false, shield: false, time: false, quiz: false },
      freezeStop: 0,
      bitVal: 0,
      qubitSpinning: true,
      raceTarget: 9,
      raceRunning: false,
      gridSize: 3,
      gridWobbles: [],
      earthExp: 0,
      showZeros: false,
      quizAnswers: {},
      cadetName: '',
      lang: 'en',
      lightsOff: true,
      gradeLevel: 'lower',
      entangledLinked: true,
      twinRolls: 0,
      twinMatches: 0,
      shieldManualMode: false,
      activeWobbles: [],
      manualCountdownTimer: null,
      resetArmed: false
    };

    let audioCtx = null;
    let raceInterval = null;
    let healTimeout = null;
    let toastTimeout = null;
    let timeChart = null;
    let atomAnimId = null;
    let atoms = [];

    function loadSavedState() {
      try {
        const raw = localStorage.getItem('willow_kids_quest_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            if (parsed.badges && typeof parsed.badges === 'object') {
              ['meet', 'maze', 'shield', 'time', 'quiz'].forEach((k) => {
                state.badges[k] = Boolean(parsed.badges[k]);
              });
            }
            if (typeof parsed.cadetName === 'string') {
              state.cadetName = parsed.cadetName.slice(0, 28);
            }
            if (parsed.gradeLevel === 'upper' || parsed.gradeLevel === 'lower') {
              state.gradeLevel = parsed.gradeLevel;
            }
            if (typeof parsed.lightsOffV2 === 'boolean') {
              state.lightsOff = parsed.lightsOffV2;
            }
            if (parsed.lang === 'es' || parsed.lang === 'en') {
              state.lang = parsed.lang;
            }
          }
        }
      } catch (e) {
        // Ignore storage restrictions in sandboxed preview
      }
    }

    function persistState() {
      try {
        localStorage.setItem('willow_kids_quest_v1', JSON.stringify({
          badges: state.badges,
          cadetName: state.cadetName,
          gradeLevel: state.gradeLevel,
          lightsOffV2: state.lightsOff,
          lang: state.lang
        }));
      } catch (e) {
        // Ignore storage restrictions
      }
    }

    // =====================================================
    // SYNTHESIZED WEB AUDIO SFX (Gesture-gated)
    // =====================================================
    function playTone(freq, durationSec, type, secondFreq) {
      if (!state.soundEnabled) return;
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        if (secondFreq) {
          osc.frequency.exponentialRampToValueAtTime(secondFreq, now + durationSec);
        }
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + durationSec);
      } catch (e) {
        // Ignore audio errors
      }
    }

    function playStarChime() {
      playTone(523.25, 0.14, 'triangle', 659.25);
      setTimeout(() => playTone(783.99, 0.22, 'triangle', 1046.5), 120);
    }

    // =====================================================
    // TOAST & BADGE SYSTEM
    // =====================================================
    function showToast(icon, title, msg) {
      const box = document.getElementById('toast-box');
      document.getElementById('toast-icon').textContent = icon;
      document.getElementById('toast-title').textContent = title;
      document.getElementById('toast-msg').textContent = msg;
      box.classList.remove('opacity-0', 'translate-y-3');
      box.classList.add('opacity-100', 'translate-y-0');
      if (toastTimeout) clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        box.classList.add('opacity-0', 'translate-y-3');
        box.classList.remove('opacity-100', 'translate-y-0');
      }, 3400);
    }

    function awardBadge(key, label) {
      if (state.badges[key]) return;
      state.badges[key] = true;
      persistState();
      updateBadgeUI();
      playStarChime();
      showToast('⭐', 'Quantum Star Earned!', label);
      const total = Object.values(state.badges).filter(Boolean).length;
      if (total === 5 && typeof window.confetti === 'function') {
        window.confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 } });
      }
    }

    // =====================================================
    // COMPLETE BILINGUAL DICTIONARY (ENGLISH & ESPAÑOL)
    // =====================================================
    const I18N_DOM = {
      en: {
        skipLink: 'Skip to Lab Content',
        siteTitle: 'Mission: Quantum Willow!',
        siteTag: 'Kids STEM Lab',
        siteSub: "Google's super-cold 105-qubit quantum lab",
        wordBankBtn: 'Word Bank',
        tab1: '1. Meet Willow',
        tab2: '2. Bit vs. Qubit Race',
        tab3: '3. Team Qubit Shield',
        tab4: '4. Cosmic Time Machine',
        tab5: '5. Future Lab & Quiz',
        mtab1: 'Meet',
        mtab2: 'Race',
        mtab3: 'Shield',
        mtab4: 'Time',
        mtab5: 'Quiz',
        heroImgCap: '✨ Golden Chandelier Fridge + Tiny 105-Qubit Willow Chip',
        st1Loc: 'Station 1 • Santa Barbara, California',
        heroH2: 'Say Hello to <span class="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-500">Willow</span>, the Tiny Chip With Cosmic Superpowers!',
        tapWord: 'Tap a Science Word:',
        chipQubit: '📖 Qubit',
        chipMk: '📖 Millikelvin',
        chipSep: '📖 Septillion',
        stat1: 'Super Qubits',
        stat2: "Willow's Time",
        stat3: 'Colder Than Space',
        exp1Tag: 'Hands-On Experiment #1',
        exp1H3: '🧊 The Quantum Freeze-O-Meter: Why Does Willow Live in a Golden Chandelier?',
        exp1Sub: 'Qubits are super shy! Even tiny heat jiggles ruin their magic. Slide all the way to the right to chill Willow down and earn your first Quantum Star!',
        atomMic: '🔬 Atom Microscope',
        freezeSliderLbl: 'Drag the Freeze Slider from Warmest to Coldest:',
        fbtn0: '🏫 Classroom (72°F)',
        fbtn1: '🍦 Freezer (0°F)',
        fbtn2: '🌌 Deep Space (-455°F)',
        fbtn3: '❄️ Willow Lab (-459.64°F)',
        nextTo2: 'Next Station: Bit vs. Qubit Race!',
        bitTag: 'Regular Computers (Phones & Laptops)',
        bitH3: '💡 A Regular "Bit" Is Like a Light Switch',
        bitDesc: 'Every regular computer thinks using billions of tiny switches called <strong>bits</strong>. A bit can only be <strong>0 (OFF)</strong> or <strong>1 (ON)</strong>—never both at the same time!',
        flipBitBtn: 'Flip Regular Bit Switch (0 ↔ 1)',
        qubitTag: "Google's Willow Chip (105 Qubits)",
        qubitH3: '🪙 A "Qubit" Is Like a Magic Spinning Coin!',
        qubitDesc: 'When a coin is flat on a table, it\'s Heads or Tails. While it\'s <strong>spinning</strong>, it\'s a blur of both! Scientists call this <button type="button" data-vocab="superposition" class="vocab-chip">superposition</button>—until you slap your hand down to check it.',
        measureQubitBtn: '✋ Catch & Measure Qubit!',
        spinQubitBtn: '🌀 Spin Into Superposition Again!',
        entTag: 'Bonus Quantum Superpower',
        entH3: '🔗 Spooky Twin Qubits: Test Quantum <button type="button" data-vocab="entanglement" class="underline decoration-dashed decoration-cyan-300 text-cyan-300 hover:text-amber-300">Entanglement</button>!',
        entDesc: 'Albert Einstein called this "spooky action at a distance!" Link two twin qubits, send one to Earth and one to Mars, and roll them—entangled twins <strong>always</strong> land matching!',
        rollTwinsBtn: '🎲 Measure Both Twins!',
        twinALbl: '🌍 Twin Qubit A (Earth Lab)',
        twinBLbl: '🪐 Twin Qubit B (Mars Base)',
        exp2Tag: 'Hands-On Experiment #2',
        exp2H3: '🏁 The Giant Puzzle Maze Race: Flashlight Runner vs. Quantum Wave!',
        exp2Desc: 'Imagine finding the secret treasure door among <strong>12 twisting hallways</strong>. A regular computer checks hallways one at a time. Willow sends a quantum wave down <strong>all hallways together</strong> and cancels out the dead ends!',
        mazeOptA: 'Puzzle A (Secret Door #10)',
        mazeOptB: 'Puzzle B (Secret Door #12)',
        mazeOptC: 'Puzzle C (Secret Door #8)',
        startRaceBtn: '🚀 Start Race!',
        cBotTitle: '🤖 Regular Bit Bot (One by One)',
        qWaveTitle: '🌊 Willow Quantum Wave (All at Once!)',
        mazeFact: '<strong>Mind-Blowing Scale:</strong> Twelve hallways is easy—but with <strong>105 qubits</strong>, Willow explores a web of possibilities bigger than 2¹⁰⁵ (that\'s over <strong>40 nonillion—40 followed by 30 zeros</strong>—combinations at once!).',
        nextTo3: 'Next Station: Team Qubit Shield!',
        exp3Tag: 'Hands-On Experiment #3 • 30-Year Mystery Solved!',
        exp3H2: '🛡️ Team Qubit Shield: How Willow Fixes "Oopsies" Without Looking!',
        st3Step1: "Step 1: Pick Willow's Buddy Grid Size",
        grid3Btn: '3×3 Team',
        grid5Btn: '5×5 Team',
        grid7Btn: '7×7 Super Shield',
        st3Step2: 'Step 2: Choose Repair Mode & Zap!',
        modeAutoBtn: '🤖 Willow Auto-Heal',
        modeManualBtn: '👆 You Fix It! Game',
        mistakeRateLbl: 'Mistake Rate:',
        legData: 'Secret Data Qubit',
        legHelper: 'Helper Buddy Qubit',
        legWobble: 'Wobble!',
        shieldFact: '<strong>Cool Science Fact:</strong> On Willow\'s <strong>7×7 grid</strong>, the team protected quantum memory <strong>2.4 times longer</strong> than the single best physical qubit could survive on its own (~100 microseconds—a 5× jump over Google\'s 2019 Sycamore chip!).',
        nextTo4: 'Next Station: The Cosmic Time Machine!',
        st4ImgCap: '🌍 How many Planet Earths of computers does it take?',
        exp4Tag: 'Hands-On Experiment #4 • The Ultimate Showdown',
        exp4H2: '🌍 1 Tiny Willow Chip vs. EVERY Computer on Planet Earth!',
        allEarthNeedLbl: 'All Computers on Earth Combined Still Need:',
        allEarthNeedVal: '141 Quintillion Years! (10.2 Billion Universe Lifetimes)',
        zerosDrawerHtml: '<div><span class="text-cyan-300 font-sans font-bold">Willow\'s Time:</span> 5 minutes (300 seconds)</div><div><span class="text-emerald-300 font-sans font-bold">All Earth\'s Computers:</span> 141,000,000,000,000,000,000 years (1.41 × 10²⁰)</div><div><span class="text-slate-300 font-sans font-bold">1 Supercomputer:</span> 10,000,000,000,000,000,000,000,000 years (10²⁵)</div><div><span class="text-pink-300 font-sans font-bold">Age of Universe:</span> 13,800,000,000 years (1.38 × 10¹⁰)</div>',
        planetH3: '🎛️ Crank Up the Planet-O-Meter! How Many Earths Would You Need?',
        planetSub: "Tap a preset button or drag the slider to clone Planet Earth's computers and see if they can catch Willow's 5-minute snack break!",
        epBtn0: '🖥️ 1 Supercomputer (Frontier)',
        epBtn1: '🌍 1× All Computers on Earth Today',
        epBtn2: '🪐 1 Million Earths',
        epBtn3: '🌌 10.2 Billion Earths (1 Universe Age)',
        epBtn4: '⚡ 15 Septillion Earths (Tie 5 Minutes!)',
        armySizeLbl: 'Computer Army Size:',
        kpi1Title: '⏳ Time Needed to Finish',
        kpi1Sub: 'Willow finishes in under 5 minutes!',
        kpi2Title: '🌌 Universe Lifetimes (13.8B yr)',
        kpi2Sub: 'Since the Big Bang 13.8 billion years ago',
        kpi3Title: '📊 Loading Bar Since the Big Bang',
        translatorHdr: '🕰️ Kid Time Translator: What Does That Time Feel Like?',
        mileSnack: '🍎 5-Min Snack<br><span class="text-[10px] font-normal">Willow\'s Time</span>',
        mileDino: '🦖 T-Rex Walked<br><span class="text-[10px] font-normal">66 Million yr</span>',
        mileSun: '☀️ Sun\'s Fuel Left<br><span class="text-[10px] font-normal">5 Billion yr</span>',
        mileBang: '💥 Big Bang Age<br><span class="text-[10px] font-normal">13.8 Billion yr</span>',
        mileMulti: '🌌 Billions of Universes<br><span class="text-[10px] font-normal">10²⁰+ Years</span>',
        chartHdr: '📏 Power-of-10 Time Ruler (Each step right is 10× longer!)',
        chartSub: 'Measured in Powers of 10 Seconds (Log₁₀ Scale)',
        nextTo5: 'Final Station: Future Lab & Quantum Quiz!',
        st5Tag: 'Future Science Lab',
        st5H2: '🚀 Wait—Will Willow Make Minecraft Run Faster?',
        fut1H3: '1. Life-Saving Medicines',
        fut1P: 'Molecules are made of quantum atoms! Quantum computers will test how new medicines fit inside the human body way faster than lab guesswork.',
        fut2H3: '2. Super Electric Batteries',
        fut2P: 'Designing lighter, longer-lasting batteries for electric cars, buses, and solar grids by simulating new chemical recipes atom by atom.',
        fut3H3: '3. Clean Star Power (Fusion)',
        fut3P: 'Helping engineers model clean fusion energy—the same kind of power that makes the Sun and stars shine!',
        quizTag: 'Hands-On Challenge #5',
        quizH3: '🏆 Junior Quantum Scientist Quiz!',
        quizSub: 'Answer all 5 questions to unlock your final Quantum Star and print or display your Official Lab Badge!',
        scoreLbl: 'Score:',
        retryQuizBtn: '🔄 Try Quiz Again',
        certSup: 'Official STEM Explorer Award',
        certH4: '🎓 Junior Quantum Scientist Badge',
        nameLbl: 'Your First Name:',
        certIntro: 'This certifies that',
        certBody: "explored Google's 105-qubit Willow chip, quantum superposition, team error shields, and cosmic supercomputer math!",
        printCertBtn: '🖨️ Print Official Certificate',
        copyScoreBtn: '📋 Copy Explorer Score Card',
        footGlossaryBtn: '📖 Quantum Word Bank',
        footTeacherBtn: '🍎 10-Min Teacher & Parent Lesson Guide (Grades 2–6)',
        dbbCopyHdr: '&copy; 2026 DBB Capital Ventures LLC. All rights reserved.',
        dbbOwnedP1: 'Owned and operated by <strong>DBB Capital Ventures LLC</strong>. All original educational content, interactive simulations, visual assets, and site design are proprietary to DBB Capital Ventures LLC and may not be reproduced, redistributed, or used commercially without written permission.',
        dbbOwnedP2: 'Educational science figures reference published research on the 105-qubit Willow processor and global supercomputing benchmarks. Google and Willow are trademarks of Google LLC, which does not sponsor or endorse this site.',
        glossTag: 'Pop-Up Science Dictionary',
        glossH3: '📖 Quantum Word Bank',
        closeBtn1: '✕ Close',
        teachTag: 'Educator & Family Companion',
        teachH3: '🍎 10-Minute Classroom & Home Guide',
        closeBtn2: '✕ Close'
      },
      es: {
        skipLink: 'Saltar al contenido del laboratorio',
        siteTitle: '¡Misión: Quantum Willow!',
        siteTag: 'Laboratorio STEM',
        siteSub: 'El súper laboratorio cuántico de 105 cúbits de Google',
        wordBankBtn: 'Glosario',
        tab1: '1. Conoce a Willow',
        tab2: '2. Carrera Bit vs. Cúbit',
        tab3: '3. Escudo Cuántico',
        tab4: '4. Máquina del Tiempo',
        tab5: '5. Futuro y Quiz',
        mtab1: 'Willow',
        mtab2: 'Carrera',
        mtab3: 'Escudo',
        mtab4: 'Tiempo',
        mtab5: 'Quiz',
        heroImgCap: '✨ Refrigerador Dorado + Pequeño Chip Willow de 105 Cúbits',
        st1Loc: 'Estación 1 • Santa Bárbara, California',
        heroH2: '¡Saluda a <span class="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-500">Willow</span>, el Pequeño Chip con Superpoderes Cósmicos!',
        tapWord: 'Toca una Palabra Científica:',
        chipQubit: '📖 Cúbit',
        chipMk: '📖 Milikelvin',
        chipSep: '📖 10²⁵ Años',
        stat1: 'Súper Cúbits',
        stat2: 'Tiempo de Willow',
        stat3: 'Más Frío que el Espacio',
        exp1Tag: 'Experimento Práctico #1',
        exp1H3: '🧊 El Congelómetro Cuántico: ¿Por Qué Vive Willow en un Candelabro Dorado?',
        exp1Sub: '¡Los cúbits son súper tímidos! Hasta las vibraciones más pequeñas de calor arruinan su magia. ¡Desliza todo hacia la derecha para enfriar a Willow y ganar tu primera Estrella Cuántica!',
        atomMic: '🔬 Microscopio Atómico',
        freezeSliderLbl: 'Desliza del Más Cálido al Más Frío:',
        fbtn0: '🏫 Salón (72°F / 22°C)',
        fbtn1: '🍦 Congelador (-18°C)',
        fbtn2: '🌌 Espacio (-270.4°C)',
        fbtn3: '❄️ Lab Willow (-273.13°C)',
        nextTo2: 'Siguiente Estación: ¡Carrera Bit vs. Cúbit!',
        bitTag: 'Computadoras Regulares (Teléfonos y Laptops)',
        bitH3: '💡 Un "Bit" Regular Es Como un Interruptor de Luz',
        bitDesc: 'Toda computadora normal piensa con miles de millones de pequeños interruptores llamados <strong>bits</strong>. ¡Un bit solo puede ser <strong>0 (APAGADO)</strong> o <strong>1 (ENCENDIDO)</strong>, nunca ambos a la vez!',
        flipBitBtn: 'Cambiar Interruptor Bit (0 ↔ 1)',
        qubitTag: 'Chip Willow de Google (105 Cúbits)',
        qubitH3: '🪙 ¡Un "Cúbit" Es Como una Moneda Mágica Girando!',
        qubitDesc: 'Cuando una moneda está quieta en la mesa, es Cara o Cruz. ¡Mientras <strong>gira</strong>, es una mezcla de ambas! Los científicos llaman a esto <button type="button" data-vocab="superposition" class="vocab-chip">superposición</button>—hasta que pones tu mano encima para mirarla.',
        measureQubitBtn: '✋ ¡Atrapar y Medir Cúbit!',
        spinQubitBtn: '🌀 ¡Girar en Superposición Otra Vez!',
        entTag: 'Superpoder Cuántico Extra',
        entH3: '🔗 Cúbits Gemelos: ¡Prueba el <button type="button" data-vocab="entanglement" class="underline decoration-dashed decoration-cyan-300 text-cyan-300 hover:text-amber-300">Entrelazamiento</button> Cuántico!',
        entDesc: '¡Albert Einstein lo llamó "acción fantasmal a distancia"! Conecta dos cúbits gemelos, envía uno a la Tierra y otro a Marte, y mídelos: ¡los gemelos entrelazados <strong>siempre</strong> caen iguales!',
        rollTwinsBtn: '🎲 ¡Medir Ambos Gemelos!',
        twinALbl: '🌍 Cúbit Gemelo A (Lab Tierra)',
        twinBLbl: '🪐 Cúbit Gemelo B (Base Marte)',
        exp2Tag: 'Experimento Práctico #2',
        exp2H3: '🏁 La Carrera del Laberinto: ¡Corredor con Linterna vs. Ola Cuántica!',
        exp2Desc: 'Imagina buscar la puerta del tesoro entre <strong>12 pasillos secretos</strong>. Una computadora normal revisa pasillo por pasillo. ¡Willow envía una ola cuántica por <strong>todos los pasillos al mismo tiempo</strong> y descarta los callejones sin salida!',
        mazeOptA: 'Reto A (Puerta Secreta #10)',
        mazeOptB: 'Reto B (Puerta Secreta #12)',
        mazeOptC: 'Reto C (Puerta Secreta #8)',
        startRaceBtn: '🚀 ¡Iniciar Carrera!',
        cBotTitle: '🤖 Robot Bit Regular (Uno por Uno)',
        qWaveTitle: '🌊 Ola Cuántica Willow (¡Todos a la Vez!)',
        mazeFact: '<strong>Escala Asombrosa:</strong> Doce pasillos es fácil—pero con <strong>105 cúbits</strong>, Willow explora una red mayor que 2¹⁰⁵ (¡más de <strong>40 seguidos de 30 ceros</strong> de combinaciones al mismo tiempo!).',
        nextTo3: 'Siguiente Estación: ¡Escudo de Equipo Cuántico!',
        exp3Tag: 'Experimento Práctico #3 • ¡Misterio de 30 Años Resuelto!',
        exp3H2: '🛡️ Escudo de Equipo Cuántico: ¡Cómo Willow Corrige Errores Sin Espiar!',
        st3Step1: 'Paso 1: Elige el Tamaño de la Cuadrícula de Willow',
        grid3Btn: 'Equipo 3×3',
        grid5Btn: 'Equipo 5×5',
        grid7Btn: 'Súper Escudo 7×7',
        st3Step2: 'Paso 2: ¡Elige Modo de Reparación y Lanza Rayos!',
        modeAutoBtn: '🤖 Auto-Curación Willow',
        modeManualBtn: '👆 Juego: ¡Arréglalo Tú!',
        mistakeRateLbl: 'Tasa de Errores:',
        legData: 'Cúbit Secreto',
        legHelper: 'Cúbit Ayudante',
        legWobble: '¡Tambaleo!',
        shieldFact: '<strong>Dato Científico Genial:</strong> En la cuadrícula <strong>7×7</strong> de Willow, el equipo protegió la memoria cuántica <strong>2.4 veces más tiempo</strong> de lo que sobrevive el mejor cúbit individual por sí solo (~100 microsegundos, ¡5× más que el chip Sycamore de 2019!).',
        nextTo4: 'Siguiente Estación: ¡La Máquina del Tiempo Cósmica!',
        st4ImgCap: '🌍 ¿Cuántos planetas Tierra llenos de computadoras se necesitan?',
        exp4Tag: 'Experimento Práctico #4 • El Duelo Definitivo',
        exp4H2: '🌍 ¡1 Pequeño Chip Willow vs. TODAS las Computadoras del Planeta Tierra!',
        allEarthNeedLbl: 'Todas las Computadoras de la Tierra Juntas Aún Necesitan:',
        allEarthNeedVal: '¡1.41 × 10²⁰ Años! (10.2 Mil Millones de Vidas del Universo)',
        zerosDrawerHtml: '<div><span class="text-cyan-300 font-sans font-bold">Tiempo de Willow:</span> 5 minutos (300 segundos)</div><div><span class="text-emerald-300 font-sans font-bold">Todas las Computadoras de la Tierra:</span> 141,000,000,000,000,000,000 años (1.41 × 10²⁰)</div><div><span class="text-slate-300 font-sans font-bold">1 Supercomputadora:</span> 10,000,000,000,000,000,000,000,000 años (10²⁵)</div><div><span class="text-pink-300 font-sans font-bold">Edad del Universo:</span> 13,800,000,000 años (13.8 mil millones)</div>',
        planetH3: '🎛️ ¡Sube el Planetómetro! ¿Cuántas Tierras Necesitarías?',
        planetSub: '¡Toca un botón o mueve el control para clonar las computadoras de la Tierra y ver si alcanzan la merienda de 5 minutos de Willow!',
        epBtn0: '🖥️ 1 Supercomputadora (Frontier)',
        epBtn1: '🌍 1× Todas las Computadoras de la Tierra',
        epBtn2: '🪐 1 Millón de Tierras',
        epBtn3: '🌌 10.2 Mil Millones de Tierras (1 Edad del Universo)',
        epBtn4: '⚡ 1.5 × 10²⁵ Tierras (¡Empatar 5 Minutos!)',
        armySizeLbl: 'Tamaño del Ejército de Computadoras:',
        kpi1Title: '⏳ Tiempo Necesario para Terminar',
        kpi1Sub: '¡Willow termina en menos de 5 minutos!',
        kpi2Title: '🌌 Vidas del Universo (13.8B años)',
        kpi2Sub: 'Desde el Big Bang hace 13.8 mil millones de años',
        kpi3Title: '📊 Barra de Carga Desde el Big Bang',
        translatorHdr: '🕰️ Traductor de Tiempo para Niños: ¿Cómo se Siente Ese Tiempo?',
        mileSnack: '🍎 Merienda 5 Min<br><span class="text-[10px] font-normal">Tiempo Willow</span>',
        mileDino: '🦖 Era del T-Rex<br><span class="text-[10px] font-normal">66 Millones años</span>',
        mileSun: '☀️ Combustible del Sol<br><span class="text-[10px] font-normal">5 Mil Millones años</span>',
        mileBang: '💥 Edad del Big Bang<br><span class="text-[10px] font-normal">13.8 Mil Millones</span>',
        mileMulti: '🌌 Miles de Millones de Universos<br><span class="text-[10px] font-normal">10²⁰+ Años</span>',
        chartHdr: '📏 Regla del Tiempo en Potencias de 10 (¡Cada paso multiplica ×10!)',
        chartSub: 'Medido en Potencias de 10 Segundos (Escala Log₁₀)',
        nextTo5: 'Estación Final: ¡Laboratorio del Futuro y Quiz!',
        st5Tag: 'Laboratorio del Futuro',
        st5H2: '🚀 Espera... ¿Willow Hará que Minecraft Corra Más Rápido?',
        fut1H3: '1. Medicinas que Salvan Vidas',
        fut1P: '¡Las moléculas están hechas de átomos cuánticos! Las computadoras cuánticas probarán cómo funcionan nuevas medicinas en el cuerpo humano mucho más rápido.',
        fut2H3: '2. Súper Baterías Eléctricas',
        fut2P: 'Diseñar baterías más ligeras y duraderas para autos eléctricos, autobuses y energía solar simulando recetas químicas átomo por átomo.',
        fut3H3: '3. Energía Limpia de Estrellas (Fusión)',
        fut3P: '¡Ayudar a los ingenieros a modelar energía limpia de fusión, la misma energía que hace brillar al Sol y a las estrellas!',
        quizTag: 'Reto Práctico #5',
        quizH3: '🏆 ¡Quiz de Joven Científico Cuántico!',
        quizSub: '¡Responde las 5 preguntas para desbloquear tu última Estrella Cuántica e imprimir tu Insignia Oficial!',
        scoreLbl: 'Puntaje:',
        retryQuizBtn: '🔄 Intentar Quiz de Nuevo',
        certSup: 'Premio Oficial Explorador STEM',
        certH4: '🎓 Insignia de Joven Científico Cuántico',
        nameLbl: 'Tu Nombre:',
        certIntro: 'Este certificado acredita que',
        certBody: '¡exploró el chip Willow de 105 cúbits de Google, la superposición cuántica, los escudos de equipo contra errores y las matemáticas cósmicas!',
        printCertBtn: '🖨️ Imprimir Certificado Oficial',
        copyScoreBtn: '📋 Copiar Tarjeta de Puntaje',
        footGlossaryBtn: '📖 Banco de Palabras Cuánticas',
        footTeacherBtn: '🍎 Guía de 10 Min para Maestros y Padres (2.º a 6.º Grado)',
        dbbCopyHdr: '&copy; 2026 DBB Capital Ventures LLC. Todos los derechos reservados.',
        dbbOwnedP1: 'Propiedad y operación de <strong>DBB Capital Ventures LLC</strong>. Todo el contenido educativo original, simulaciones interactivas, ilustraciones y diseño del sitio son propiedad exclusiva de DBB Capital Ventures LLC; queda prohibida su reproducción, redistribución o uso comercial sin autorización por escrito.',
        dbbOwnedP2: 'Las cifras científicas educativas hacen referencia a investigaciones publicadas sobre el procesador Willow de 105 cúbits y métricas globales de supercomputación. Google y Willow son marcas comerciales de Google LLC, entidad que no patrocina ni respalda este sitio.',
        glossTag: 'Diccionario Científico Interactivo',
        glossH3: '📖 Banco de Palabras Cuánticas',
        closeBtn1: '✕ Cerrar',
        teachTag: 'Guía para Educadores y Familias',
        teachH3: '🍎 Guía de 10 Minutos para el Salón y Casa',
        closeBtn2: '✕ Cerrar'
      }
    };

    const TEACHER_GUIDE_HTML = {
      en: '<div class="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">' +
            '<div class="font-black text-indigo-950">🎯 Grade 2–6 Standards Connections (TEKS &amp; NGSS)</div>' +
            '<p><strong>Math (Place Value &amp; Exponents):</strong> Comparing powers of 10 from 10² seconds (5 minutes) to 10¹⁷ seconds (age of the universe) and 10²⁵ years (10 septillion).</p>' +
            '<p><strong>Physical Science (Thermal Energy):</strong> Particle motion slows as temperature drops toward absolute zero (15 millikelvin inside Willow\'s dilution refrigerator vs. 2.725 K in deep space).</p>' +
            '<p><strong>Computing Systems:</strong> Classical binary bits (0 or 1 switches) vs. quantum qubits (superposition, entanglement, and surface-code team error correction).</p>' +
          '</div>' +
          '<div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">' +
            '<div class="font-black text-amber-950">✋ 3 Unplugged Desk Activities (Zero Hardware Needed!)</div>' +
            '<p><strong>1. Spinning Coin Superposition (2 min):</strong> Place a penny flat (Heads = 1, Tails = 0), then spin it. While spinning, ask: "Is it Heads or Tails right now?" Slap a hand over it to model quantum measurement!</p>' +
            '<p><strong>2. Buddy-Check Whisper Shield (4 min):</strong> Play "Telephone" in a single line (errors pile up!), then play in a 3×3 buddy grid where neighbors check if whispers match without saying the secret word aloud.</p>' +
            '<p><strong>3. The 25-Zero Paper Strip (4 min):</strong> Write "10" followed by 24 more zeros across the board and compare it to 10 digits (13.8 billion years since the Big Bang) so kids see why every zero multiplies by 10!</p>' +
          '</div>' +
          '<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">' +
            '<div class="font-black text-emerald-950">💡 Keyboard &amp; Classroom Sharing Tips</div>' +
            '<p>Press keys <strong>1–5</strong> to jump between stations, <strong>L</strong> for Lights On/Off, <strong>E</strong> for Español/English, toggle <strong>Gr 2–3 / Gr 4–6+</strong> to match reading level, and tap <strong>New Student (Reset Stars)</strong> between iPad turns.</p>' +
          '</div>',
      es: '<div class="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">' +
            '<div class="font-black text-indigo-950">🎯 Conexiones Curriculares de 2.º a 6.º Grado (TEKS y NGSS)</div>' +
            '<p><strong>Matemáticas (Valor Posicional y Potencias de 10):</strong> Comparar potencias de 10 desde 10² segundos (5 minutos) hasta 10¹⁷ segundos (edad del universo) y 10²⁵ años.</p>' +
            '<p><strong>Ciencias Físicas (Energía Térmica):</strong> El movimiento de las partículas disminuye al acercarse al cero absoluto (15 milikelvin en el refrigerador de Willow frente a 2.725 K en el espacio profundo).</p>' +
            '<p><strong>Sistemas de Computación:</strong> Bits binarios clásicos (interruptores 0 o 1) frente a cúbits cuánticos (superposición, entrelazamiento y corrección de errores en equipo).</p>' +
          '</div>' +
          '<div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">' +
            '<div class="font-black text-amber-950">✋ 3 Actividades Sin Pantallas en el Pupitre</div>' +
            '<p><strong>1. Moneda Giratoria en Superposición (2 min):</strong> Pon una moneda plana (Cara = 1, Cruz = 0) y luego hazla girar. Mientras gira, pregunta: "¿Es Cara o Cruz ahora mismo?" ¡Atrápala con la mano para simular una medición cuántica!</p>' +
            '<p><strong>2. Escudo de Susurros en Equipo (4 min):</strong> Jueguen al "Teléfono Descompuesto" en fila (¡los errores crecen!) y luego en cuadrícula 3×3 donde compañeros verifican si coinciden sin revelar la palabra secreta.</p>' +
            '<p><strong>3. La Tira de 25 Ceros (4 min):</strong> Escribe un 1 seguido de 25 ceros en el pizarrón y compáralo con la edad del universo (13,800,000,000 años) para visualizar cómo cada cero multiplica por 10.</p>' +
          '</div>' +
          '<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">' +
            '<div class="font-black text-emerald-950">💡 Atajos de Teclado y Uso en Clase</div>' +
            '<p>Presiona <strong>1–5</strong> para cambiar de estación, <strong>L</strong> para Luz Encendida/Apagada, <strong>E</strong> para Español/Inglés, cambia entre <strong>2.º–3.º / 4.º–6.º+</strong> según el nivel lector y usa <strong>Nuevo Estudiante</strong> al compartir iPads.</p>' +
          '</div>'
    };

    function isEs() {
      return state.lang === 'es';
    }

    function updateBadgeUI() {
      const keys = ['meet', 'maze', 'shield', 'time', 'quiz'];
      let earned = 0;
      keys.forEach((k) => {
        const dot = document.getElementById('badge-dot-' + k);
        const mdot = document.getElementById('badge-mdot-' + k);
        if (state.badges[k]) {
          earned += 1;
          if (dot) dot.classList.remove('hidden');
          if (mdot) mdot.classList.remove('hidden');
        } else {
          if (dot) dot.classList.add('hidden');
          if (mdot) mdot.classList.add('hidden');
        }
      });

      document.getElementById('star-count-text').textContent = isEs()
        ? (earned + ' / 5 Estrellas')
        : (earned + ' / 5 Stars');
      const filled = '⭐'.repeat(earned) + '☆'.repeat(5 - earned);
      document.getElementById('cert-stars-visual').textContent = filled;

      const ranksEn = [
        'Curious Cadet (0/5)',
        'Qubit Scout (1/5)',
        'Superposition Pilot (2/5)',
        'Shield Engineer (3/5)',
        'Cosmic Time Traveler (4/5)',
        'Master Quantum Scientist! (5/5)'
      ];
      const ranksEs = [
        'Cadete Curioso (0/5)',
        'Explorador de Cúbits (1/5)',
        'Piloto de Superposición (2/5)',
        'Ingeniero de Escudo (3/5)',
        'Viajero del Tiempo Cósmico (4/5)',
        '¡Maestro Científico Cuántico! (5/5)'
      ];
      document.getElementById('cert-rank-label').textContent = (isEs() ? ranksEs : ranksEn)[earned];
    }

    // =====================================================
    // NAVIGATION & READ ALOUD (EN + ES)
    // =====================================================
    const STATION_SPEECH = {
      en: {
        meet: "Welcome to Mission Quantum Willow! Google's Willow chip has 105 quantum bits called qubits. Inside its golden chandelier fridge, it gets 180 times colder than outer space, and it solved a 5-minute puzzle that all the computers on Earth couldn't finish since the Big Bang!",
        maze: "Station 2: Bit versus Qubit! A regular computer bit is like a light switch, either 0 or 1. A quantum qubit is like a spinning coin that can explore 0 and 1 together. Press Start Race to watch Willow's quantum wave search all 12 maze hallways at once!",
        shield: "Station 3: Team Qubit Shield! Qubits are super delicate, so Willow links them into 3 by 3, 5 by 5, and 7 by 7 buddy grids. Every time the grid gets bigger, the mistake rate gets cut in half!",
        time: "Station 4: The Cosmic Time Machine! One supercomputer would need 10 septillion years to match Willow's 5-minute test. Even all computers on Earth combined would take 141 quintillion years—that's over 10 billion lifetimes of the universe!",
        quiz: "Station 5: Future Lab and Quiz! Quantum chips won't replace your gaming console, because they are built for molecule puzzles like new medicines, better electric car batteries, and clean star energy. Take the 5-question quiz to earn your badge!"
      },
      es: {
        meet: "¡Bienvenidos a Misión Quantum Willow! El chip Willow de Google tiene 105 bits cuánticos llamados cúbits. Dentro de su refrigerador dorado se enfría 180 veces más que el espacio profundo, ¡y resolvió en 5 minutos un reto que todas las computadoras de la Tierra juntas no terminarían desde el Big Bang!",
        maze: "Estación 2: ¡Bit contra Cúbit! Un bit normal es como un interruptor de luz, 0 o 1. Un cúbit cuántico es como una moneda girando que explora 0 y 1 al mismo tiempo. ¡Presiona Iniciar Carrera para ver la ola cuántica recorrer los 12 pasillos a la vez!",
        shield: "Estación 3: ¡Escudo Cuántico en Equipo! Los cúbits son muy delicados, así que Willow los une en cuadrículas de 3 por 3, 5 por 5 y 7 por 7. ¡Cada vez que el equipo crece, los errores se reducen a la mitad!",
        time: "Estación 4: ¡La Máquina del Tiempo Cósmica! Una supercomputadora tardaría 10 elevado a 25 años en igualar los 5 minutos de Willow. ¡Incluso todas las computadoras del planeta Tierra juntas tardarían más de 10 mil millones de vidas del universo!",
        quiz: "Estación 5: ¡Laboratorio del Futuro y Quiz! Los chips cuánticos no reemplazan tu consola de videojuegos; están hechos para misterios moleculares como nuevas medicinas, súper baterías eléctricas y energía limpia de fusión. ¡Responde las 5 preguntas para ganar tu insignia!"
      }
    };

    function readBtnIdleLabel() {
      return isEs() ? 'Léeme' : 'Read to Me';
    }

    function readBtnStopLabel() {
      return isEs() ? 'Detener' : 'Stop Voice';
    }

    function stopSpeech() {
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
      state.speaking = false;
      document.getElementById('read-aloud-label').textContent = readBtnIdleLabel();
    }

    function toggleReadAloud() {
      if (state.speaking) {
        stopSpeech();
        return;
      }
      try {
        if (!('speechSynthesis' in window)) {
          showToast('📖', isEs() ? 'Voz no disponible' : 'Read Aloud Unavailable', isEs() ? 'Tu navegador no admite lectura en voz alta aquí.' : 'Your browser does not support voice reading here.');
          return;
        }
        window.speechSynthesis.cancel();
        const bank = isEs() ? STATION_SPEECH.es : STATION_SPEECH.en;
        const utter = new SpeechSynthesisUtterance(bank[state.activeTab] || bank.meet);
        utter.lang = isEs() ? 'es-MX' : 'en-US';
        utter.rate = 0.98;
        utter.pitch = 1.04;
        utter.onend = () => {
          state.speaking = false;
          document.getElementById('read-aloud-label').textContent = readBtnIdleLabel();
        };
        utter.onerror = () => {
          state.speaking = false;
          document.getElementById('read-aloud-label').textContent = readBtnIdleLabel();
        };
        state.speaking = true;
        document.getElementById('read-aloud-label').textContent = readBtnStopLabel();
        window.speechSynthesis.speak(utter);
      } catch (e) {
        showToast('📖', isEs() ? 'Voz no disponible' : 'Read Aloud Unavailable', isEs() ? 'La reproducción de voz está bloqueada en esta vista.' : 'Voice playback is blocked in this browser view.');
      }
    }

    function switchTab(tabId) {
      const valid = ['meet', 'maze', 'shield', 'time', 'quiz'];
      if (!valid.includes(tabId)) return;
      stopSpeech();
      state.activeTab = tabId;
      playTone(440, 0.07, 'sine', 554.37);

      document.querySelectorAll('.station-panel').forEach((el) => {
        el.classList.toggle('active', el.id === 'panel-' + tabId);
      });

      document.querySelectorAll('.nav-tab').forEach((btn) => {
        const active = btn.dataset.tab === tabId;
        btn.className = active
          ? 'nav-tab px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center gap-1.5 bg-indigo-600 text-white shadow-sm'
          : 'nav-tab px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition flex items-center gap-1.5 bg-white hover:bg-indigo-50 text-slate-700 border border-slate-200';
      });

      document.querySelectorAll('.mobile-nav-tab').forEach((btn) => {
        const active = btn.dataset.tab === tabId;
        btn.className = active
          ? 'mobile-nav-tab relative min-h-[50px] rounded-xl flex flex-col items-center justify-center py-1 text-[11px] font-extrabold bg-indigo-600 text-white shadow-sm transition'
          : 'mobile-nav-tab relative min-h-[50px] rounded-xl flex flex-col items-center justify-center py-1 text-[11px] font-bold text-slate-600 hover:bg-indigo-50 transition';
        const mdot = btn.querySelector('[id^="badge-mdot-"]');
        if (mdot) {
          mdot.classList.toggle('text-amber-300', active);
          mdot.classList.toggle('text-amber-500', !active);
        }
      });

      try {
        if (window.location.hash !== '#' + tabId) {
          history.replaceState(null, '', '#' + tabId);
        }
      } catch (e) {}

      if (tabId === 'time') {
        renderTimeStation();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // =====================================================
    // STATION 1: FREEZE-O-METER (EN + ES)
    // =====================================================
    const FREEZE_STOPS = {
      en: [
        {
          emoji: '🏫',
          title: '1. Your School Classroom',
          temp: '72°F (22°C) • 295 Kelvin',
          desc: 'Comfy for humans! Atoms in the air are bouncing around like dodgeballs at recess—way too noisy and warm for quantum qubits to work.',
          status: '🥵 Too Hot & Jumpy!',
          statusColor: 'text-rose-600',
          jiggle: 'Atoms jiggling fast!',
          cardBg: 'bg-amber-50 border-amber-200'
        },
        {
          emoji: '🍦',
          title: '2. Kitchen Ice Cream Freezer',
          temp: '0°F (-18°C) • 255 Kelvin',
          desc: 'Cold enough to freeze popsicles solid, but to a delicate superconducting qubit, a kitchen freezer still feels like a roaring volcano!',
          status: '🧊 Still Way Too Warm!',
          statusColor: 'text-amber-600',
          jiggle: 'Still too much heat',
          cardBg: 'bg-sky-50 border-sky-200'
        },
        {
          emoji: '🌌',
          title: '3. Deep Outer Space Between Galaxies',
          temp: '-455°F (-270.4°C) • 2.725 Kelvin',
          desc: 'Far away from every star and planet, leftover glow from the Big Bang keeps deep space at 2.725 degrees above absolute zero. Almost cold enough—but not quite!',
          status: '🌠 Getting Close...',
          statusColor: 'text-indigo-600',
          jiggle: 'Tiny cosmic warmth',
          cardBg: 'bg-indigo-50 border-indigo-200'
        },
        {
          emoji: '❄️',
          title: "4. Willow's Golden Chandelier Fridge!",
          temp: '-459.64°F (-273.135°C) • 0.015 Kelvin (15 millikelvin)',
          desc: 'BINGO! At 15 thousandths of a degree above absolute zero—about 180 times colder than deep outer space—atoms go whisper-quiet and Willow’s 105 qubits wake up!',
          status: '✨ Quantum Magic Ready!',
          statusColor: 'text-emerald-600',
          jiggle: '180× colder than space!',
          cardBg: 'bg-cyan-50 border-cyan-300'
        }
      ],
      es: [
        {
          emoji: '🏫',
          title: '1. Tu Salón de Clases',
          temp: '22°C (72°F) • 295 Kelvin',
          desc: '¡Muy cómodo para nosotros! Pero los átomos del aire rebotan como pelotas en el recreo: demasiado ruido y calor para que funcionen los cúbits.',
          status: '🥵 ¡Muy Caliente y Ruidoso!',
          statusColor: 'text-rose-600',
          jiggle: '¡Átomos muy rápidos!',
          cardBg: 'bg-amber-50 border-amber-200'
        },
        {
          emoji: '🍦',
          title: '2. Congelador de Helados en Casa',
          temp: '-18°C (0°F) • 255 Kelvin',
          desc: 'Congela paletas de hielo, pero para un delicado cúbit superconductor, ¡un congelador de cocina todavía se siente como un volcán hirviendo!',
          status: '🧊 ¡Todavía Muy Tibio!',
          statusColor: 'text-amber-600',
          jiggle: 'Aún hay mucho calor',
          cardBg: 'bg-sky-50 border-sky-200'
        },
        {
          emoji: '🌌',
          title: '3. Espacio Profundo Entre Galaxias',
          temp: '-270.4°C (-455°F) • 2.725 Kelvin',
          desc: 'Lejos de toda estrella y planeta, el eco del Big Bang mantiene el espacio a 2.725 grados sobre el cero absoluto. ¡Casi lo bastante frío, pero falta un poco!',
          status: '🌠 ¡Ya Casi Llegamos!',
          statusColor: 'text-indigo-600',
          jiggle: 'Calor cósmico leve',
          cardBg: 'bg-indigo-50 border-indigo-200'
        },
        {
          emoji: '❄️',
          title: '4. ¡El Candelabro Dorado de Willow!',
          temp: '-273.135°C (-459.64°F) • 0.015 Kelvin (15 milikelvin)',
          desc: '¡BINGO! A 15 milésimas de grado sobre el cero absoluto—unas 180 veces más frío que el espacio profundo—los átomos quedan en silencio y ¡los 105 cúbits despiertan!',
          status: '✨ ¡Magia Cuántica Lista!',
          statusColor: 'text-emerald-600',
          jiggle: '¡180× más frío que el espacio!',
          cardBg: 'bg-cyan-50 border-cyan-300'
        }
      ]
    };

    function setFreezeStop(idx, silent) {
      const clamped = Math.max(0, Math.min(3, Number(idx) || 0));
      state.freezeStop = clamped;
      document.getElementById('freeze-slider').value = String(clamped);
      const list = isEs() ? FREEZE_STOPS.es : FREEZE_STOPS.en;
      const info = list[clamped];

      document.getElementById('freeze-emoji').textContent = info.emoji;
      document.getElementById('freeze-title').textContent = info.title;
      document.getElementById('freeze-temp').textContent = info.temp;
      document.getElementById('freeze-desc').textContent = info.desc;

      const st = document.getElementById('freeze-status');
      st.textContent = info.status;
      st.className = 'text-sm sm:text-base font-black ' + info.statusColor;
      document.getElementById('freeze-jiggle').textContent = info.jiggle;
      document.getElementById('freeze-card').className =
        'rounded-2xl p-5 sm:p-6 transition-all duration-300 border-2 grid grid-cols-1 md:grid-cols-12 gap-5 items-center ' + info.cardBg;

      document.querySelectorAll('.freeze-stop-btn').forEach((btn) => {
        const active = Number(btn.dataset.freeze) === clamped;
        btn.className = active
          ? 'freeze-stop-btn px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-indigo-600 bg-indigo-50 text-indigo-900 transition'
          : 'freeze-stop-btn px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-200 bg-slate-50 hover:bg-indigo-50 text-slate-700 transition';
      });

      if (!silent) {
        playTone(620 - clamped * 110, 0.09, 'sine');
        if (clamped === 3) {
          awardBadge('meet', isEs()
            ? '¡Enfriaste a Willow a 15 milikelvin—180× más frío que el espacio!'
            : 'Chilled Willow to 15 millikelvin—180× colder than outer space!');
        }
      }
    }

    // =====================================================
    // STATION 2: BIT SWITCH, QUBIT COIN & MAZE RACE
    // =====================================================
    function renderBitStatus() {
      const circle = document.getElementById('bit-circle');
      const txt = document.getElementById('bit-status-text');
      circle.textContent = String(state.bitVal);
      if (state.bitVal === 1) {
        circle.className = 'w-24 h-24 rounded-full flex items-center justify-center text-3xl font-black bg-amber-400 text-amber-950 shadow-md transition-all';
        txt.textContent = isEs() ? 'Interruptor ENCENDIDO (1) — ¡Solo 1, no 0!' : 'Switch is ON (1) — Only 1, not 0!';
      } else {
        circle.className = 'w-24 h-24 rounded-full flex items-center justify-center text-3xl font-black bg-slate-300 text-slate-800 shadow-inner transition-all';
        txt.textContent = isEs() ? 'Interruptor APAGADO (0) — ¡Solo 0, no 1!' : 'Switch is OFF (0) — Only 0, not 1!';
      }
    }

    function flipClassicalBit() {
      state.bitVal = state.bitVal === 0 ? 1 : 0;
      renderBitStatus();
      playTone(state.bitVal === 1 ? 587.33 : 392.0, 0.08, 'square');
    }

    function measureQubit() {
      if (!state.qubitSpinning) return;
      state.qubitSpinning = false;
      const landed = Math.random() < 0.5 ? 0 : 1;
      state.lastQubitLanded = landed;
      const circle = document.getElementById('qubit-circle');
      circle.classList.remove('qubit-spinning');
      circle.textContent = String(landed);
      circle.className = 'w-24 h-24 rounded-full flex items-center justify-center text-3xl font-black bg-emerald-500 text-white shadow-lg transition-all';
      document.getElementById('qubit-status-text').textContent = isEs()
        ? ('¡Medido! ¡Cayó en ' + landed + ' cuando miramos!')
        : ('Measured! It snapped to ' + landed + ' when we peeked!');
      document.getElementById('btn-measure-qubit').classList.add('hidden');
      document.getElementById('btn-spin-qubit').classList.remove('hidden');
      playTone(740, 0.12, 'triangle', 493.88);
    }

    function spinQubitAgain(silent) {
      state.qubitSpinning = true;
      const circle = document.getElementById('qubit-circle');
      circle.textContent = '0 + 1';
      circle.className = 'w-24 h-24 rounded-full flex items-center justify-center text-2xl font-black bg-gradient-to-tr from-indigo-600 via-violet-500 to-cyan-400 text-white shadow-lg qubit-spinning';
      document.getElementById('qubit-status-text').textContent = isEs()
        ? '¡Girando en Superposición (0 y 1 a la vez!)'
        : 'Spinning in Superposition (0 & 1 together!)';
      document.getElementById('btn-measure-qubit').classList.remove('hidden');
      document.getElementById('btn-spin-qubit').classList.add('hidden');
      if (!silent) playTone(440, 0.15, 'sine', 880);
    }

    function doorWord() {
      return isEs() ? 'Puerta #' : 'Door #';
    }

    function buildMazeBoards() {
      const cWrap = document.getElementById('classical-lanes');
      const qWrap = document.getElementById('quantum-lanes');
      cWrap.innerHTML = '';
      qWrap.innerHTML = '';
      for (let i = 0; i < 12; i++) {
        const cCell = document.createElement('div');
        cCell.id = 'c-lane-' + i;
        cCell.className = 'h-12 rounded-xl border border-slate-300 bg-white flex items-center justify-center text-xs font-extrabold text-slate-500 transition-all';
        cCell.textContent = doorWord() + (i + 1);
        cWrap.appendChild(cCell);

        const qCell = document.createElement('div');
        qCell.id = 'q-lane-' + i;
        qCell.className = 'h-12 rounded-xl border border-indigo-700 bg-indigo-900/70 flex items-center justify-center text-xs font-extrabold text-indigo-200 transition-all';
        qCell.textContent = doorWord() + (i + 1);
        qWrap.appendChild(qCell);
      }
      document.getElementById('classical-steps-badge').textContent = isEs() ? 'Intentos: 0 / 12' : 'Tries: 0 / 12';
      document.getElementById('quantum-steps-badge').textContent = isEs() ? 'Pasos de Ola: 0' : 'Wave Steps: 0';
      document.getElementById('classical-race-msg').textContent = isEs() ? 'Esperando en la línea de salida...' : 'Waiting at the starting line...';
      document.getElementById('quantum-race-msg').textContent = isEs() ? '¡Lista para recorrer todos los pasillos juntos!' : 'Ready to ripple through every hallway together!';
    }

    function startMazeRace() {
      if (raceInterval) {
        clearInterval(raceInterval);
        raceInterval = null;
      }
      state.raceTarget = Number(document.getElementById('maze-preset').value) || 9;
      buildMazeBoards();
      state.raceRunning = true;
      const btn = document.getElementById('btn-start-race');
      btn.disabled = true;
      btn.classList.add('opacity-60');

      setTimeout(() => {
        for (let i = 0; i < 12; i++) {
          const qc = document.getElementById('q-lane-' + i);
          if (qc) {
            qc.className = 'h-12 rounded-xl border-2 border-cyan-300 bg-cyan-500/30 flex items-center justify-center text-xs font-black text-cyan-100 transition-all scale-105';
            qc.textContent = isEs() ? '🌊 Ola' : '🌊 Wave';
          }
        }
        document.getElementById('quantum-steps-badge').textContent = isEs() ? 'Pasos de Ola: 1' : 'Wave Steps: 1';
        document.getElementById('quantum-race-msg').textContent = isEs()
          ? '¡Superposición! La ola entra en las 12 puertas a la vez...'
          : 'Superposition! Wave enters all 12 doors at once...';
        playTone(523.25, 0.14, 'sine', 783.99);
      }, 220);

      setTimeout(() => {
        for (let i = 0; i < 12; i++) {
          const qc = document.getElementById('q-lane-' + i);
          if (!qc) continue;
          if (i === state.raceTarget) {
            qc.className = 'h-12 rounded-xl border-2 border-amber-300 bg-amber-400 text-indigo-950 flex items-center justify-center text-xs font-black shadow-lg scale-105 transition-all';
            qc.textContent = isEs() ? '💎 ¡AQUÍ!' : '💎 FOUND!';
          } else {
            qc.className = 'h-12 rounded-xl border border-indigo-800 bg-indigo-950/60 flex items-center justify-center text-xs font-bold text-indigo-400 opacity-50 transition-all';
            qc.textContent = isEs() ? 'Descartada' : 'Canceled';
          }
        }
        document.getElementById('quantum-steps-badge').textContent = isEs() ? 'Pasos: ¡1 Ola (Ganador!)' : 'Wave Steps: 1 Ripple (Winner!)';
        document.getElementById('quantum-race-msg').textContent = isEs()
          ? ('🎉 ¡Willow halló la Puerta #' + (state.raceTarget + 1) + ' al instante mientras Robot Bit sigue buscando!')
          : ('🎉 Willow found Door #' + (state.raceTarget + 1) + ' right away while Bit Bot is still checking dead ends!');
      }, 650);

      let step = 0;
      raceInterval = setInterval(() => {
        const cell = document.getElementById('c-lane-' + step);
        document.getElementById('classical-steps-badge').textContent = (isEs() ? 'Intentos: ' : 'Tries: ') + (step + 1) + ' / 12';
        if (step === state.raceTarget) {
          if (cell) {
            cell.className = 'h-12 rounded-xl border-2 border-emerald-600 bg-emerald-100 text-emerald-950 flex items-center justify-center text-xs font-black transition-all';
            cell.textContent = '💎 ' + doorWord() + (step + 1);
          }
          document.getElementById('classical-race-msg').textContent = isEs()
            ? ('¡Uf! Robot Bit por fin halló la Puerta #' + (step + 1) + ' después de ' + (step + 1) + ' intentos separados.')
            : ('Whew! Regular Bit Bot finally found Door #' + (step + 1) + ' after ' + (step + 1) + ' separate tries!');
          clearInterval(raceInterval);
          raceInterval = null;
          state.raceRunning = false;
          btn.disabled = false;
          btn.classList.remove('opacity-60');
          awardBadge('maze', isEs() ? '¡Corriste Robot Bit contra la Ola Cuántica de Willow!' : 'Raced Classical Bit Bot against Willow’s Quantum Wave!');
        } else {
          if (cell) {
            cell.className = 'h-12 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center text-xs font-bold transition-all';
            cell.textContent = isEs() ? '❌ Vacía' : '❌ Empty';
          }
          document.getElementById('classical-race-msg').textContent = isEs()
            ? ('Revisando Puerta #' + (step + 1) + '... ¡nada, sin salida!')
            : ('Checking Door #' + (step + 1) + '... nope, dead end!');
          playTone(260 + step * 18, 0.05, 'square');
          step += 1;
        }
      }, 340);
    }

    // =====================================================
    // STATION 3: TEAM QUBIT ERROR SHIELD (EN + ES)
    // =====================================================
    const SHIELD_STATS = {
      en: {
        3: {
          rateLabel: 'Baseline (100% of 3×3 errors)',
          barWidth: '100%',
          barColor: 'bg-amber-500',
          labelColor: 'text-amber-700',
          explain: '3×3 Grid (9 spots): Small buddy team. Helper qubits catch simple slips, setting our starting benchmark.'
        },
        5: {
          rateLabel: 'Cut in Half! (50% of 3×3 errors)',
          barWidth: '50%',
          barColor: 'bg-cyan-500',
          labelColor: 'text-cyan-700',
          explain: '5×5 Grid (25 spots): Bigger team = fewer mistakes! Adding more qubits cut the error rate in HALF!'
        },
        7: {
          rateLabel: 'Cut in Half Again! (25% — 2.4× Longer Memory!)',
          barWidth: '25%',
          barColor: 'bg-emerald-500',
          labelColor: 'text-emerald-700',
          explain: '7×7 Super Shield (49 spots): Errors drop in half AGAIN, and quantum memory outlives a solo qubit by 2.4×!'
        }
      },
      es: {
        3: {
          rateLabel: 'Base Inicial (100% de errores 3×3)',
          barWidth: '100%',
          barColor: 'bg-amber-500',
          labelColor: 'text-amber-700',
          explain: 'Cuadrícula 3×3 (9 lugares): Equipo pequeño. Los cúbits ayudantes detectan tropiezos simples como punto de partida.'
        },
        5: {
          rateLabel: '¡A la Mitad! (50% de errores 3×3)',
          barWidth: '50%',
          barColor: 'bg-cyan-500',
          labelColor: 'text-cyan-700',
          explain: 'Cuadrícula 5×5 (25 lugares): ¡Equipo más grande = menos errores! ¡Sumar más cúbits redujo los errores A LA MITAD!'
        },
        7: {
          rateLabel: '¡Otra Vez a la Mitad! (25% — ¡2.4× Más Memoria!)',
          barWidth: '25%',
          barColor: 'bg-emerald-500',
          labelColor: 'text-emerald-700',
          explain: 'Súper Escudo 7×7 (49 lugares): ¡Los errores caen a la mitad OTRA VEZ y la memoria cuántica dura 2.4× más que un cúbit solo!'
        }
      }
    };

    function renderShieldGrid(wobbleIndices, healedIndices) {
      const n = state.gridSize;
      const stage = document.getElementById('qubit-grid-stage');
      stage.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, 1fr))';
      stage.innerHTML = '';

      const cellSize = n === 3 ? 'w-full aspect-square text-base sm:text-lg' : (n === 5 ? 'w-full aspect-square text-xs sm:text-sm' : 'w-full aspect-square text-[10px] sm:text-xs');
      const total = n * n;

      for (let i = 0; i < total; i++) {
        const isHelper = i % 2 === 1;
        const isWobble = wobbleIndices && wobbleIndices.includes(i);
        const isHealed = healedIndices && healedIndices.includes(i);

        const cell = document.createElement(isWobble && state.shieldManualMode ? 'button' : 'div');
        if (isWobble && state.shieldManualMode) {
          cell.type = 'button';
          cell.dataset.wobbleIdx = String(i);
        }
        if (isWobble) {
          cell.className = cellSize + ' rounded-full bg-rose-500 hover:bg-rose-400 text-white font-black flex items-center justify-center shadow-lg scale-110 transition-all cursor-pointer';
          cell.textContent = '!';
        } else if (isHealed) {
          cell.className = cellSize + ' rounded-full bg-amber-300 text-indigo-950 font-black flex items-center justify-center shadow-md transition-all';
          cell.textContent = '✓';
        } else if (isHelper) {
          cell.className = cellSize + ' rounded-lg bg-emerald-400/90 text-emerald-950 font-black flex items-center justify-center transition-all';
          cell.textContent = isEs() ? 'A' : 'H';
        } else {
          cell.className = cellSize + ' rounded-full bg-cyan-400/90 text-indigo-950 font-black flex items-center justify-center transition-all';
          cell.textContent = isEs() ? 'C' : 'Q';
        }
        stage.appendChild(cell);
      }

      const bank = isEs() ? SHIELD_STATS.es : SHIELD_STATS.en;
      const info = bank[n];
      const lbl = document.getElementById('shield-error-label');
      lbl.textContent = info.rateLabel;
      lbl.className = 'text-sm font-black ' + info.labelColor;

      const bar = document.getElementById('shield-error-bar');
      bar.style.width = info.barWidth;
      bar.className = 'h-full transition-all duration-500 ' + info.barColor;
      document.getElementById('shield-explain').textContent = info.explain;

      document.querySelectorAll('.grid-size-btn').forEach((btn) => {
        const active = Number(btn.dataset.grid) === n;
        btn.className = active
          ? 'grid-size-btn px-3 py-2.5 rounded-xl font-black text-xs sm:text-sm border-2 border-indigo-600 bg-indigo-600 text-white transition'
          : 'grid-size-btn px-3 py-2.5 rounded-xl font-black text-xs sm:text-sm border border-slate-300 bg-white hover:bg-indigo-50 text-slate-800 transition';
      });
    }

    function setShieldMode(manual) {
      state.shieldManualMode = Boolean(manual);
      if (healTimeout) clearTimeout(healTimeout);
      if (state.manualCountdownTimer) clearInterval(state.manualCountdownTimer);
      state.activeWobbles = [];

      document.getElementById('btn-mode-auto').className = !state.shieldManualMode
        ? 'min-h-[40px] px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-emerald-600 bg-emerald-50 text-emerald-950 transition'
        : 'min-h-[40px] px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-300 bg-white hover:bg-emerald-50 text-slate-700 transition';
      document.getElementById('btn-mode-manual').className = state.shieldManualMode
        ? 'min-h-[40px] px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-rose-600 bg-rose-50 text-rose-950 transition'
        : 'min-h-[40px] px-3 py-2 rounded-xl text-xs font-extrabold border border-slate-300 bg-white hover:bg-rose-50 text-slate-700 transition';

      document.getElementById('zap-btn-label').textContent = state.shieldManualMode
        ? (isEs() ? '¡Iniciar Reto de 3 Segundos!' : 'Start 3-Second Wobble Tap Challenge!')
        : (isEs() ? '¡Enviar Rayo Cósmico y Auto-Curar!' : 'Send Cosmic Wobble & Auto-Heal!');
      document.getElementById('shield-live-log').textContent = state.shieldManualMode
        ? (isEs() ? '👆 Modo Manual: ¡Toca cada "!" rojo antes de que acaben los 3.0 segundos!' : '👆 Manual Mode: Tap every red "!" wobble before the 3.0s timer runs out!')
        : (isEs() ? '🤖 Modo Auto-Curación: ¡Mira cómo los Cúbits Ayudantes verdes reparan errores al instante!' : '🤖 Auto-Heal Mode: Watch Willow’s green Helper Buddies heal wobbles automatically!');
      renderShieldGrid([], []);
    }

    function zapShieldGrid() {
      if (healTimeout) clearTimeout(healTimeout);
      if (state.manualCountdownTimer) clearInterval(state.manualCountdownTimer);
      const n = state.gridSize;
      const dataCells = [];
      for (let i = 0; i < n * n; i += 2) dataCells.push(i);

      const shuffled = dataCells.sort(() => Math.random() - 0.5);
      const count = state.shieldManualMode ? (n === 3 ? 2 : (n === 5 ? 4 : 5)) : (n === 3 ? 1 : 2);
      const wobbles = shuffled.slice(0, count);

      if (state.shieldManualMode) {
        state.activeWobbles = wobbles.slice();
        renderShieldGrid(state.activeWobbles, []);
        playTone(260, 0.12, 'sawtooth', 210);
        let remainingMs = 3000;
        document.getElementById('shield-live-log').textContent = isEs()
          ? ('⏱️ ¡RÁPIDO! ¡Toca los ' + state.activeWobbles.length + ' "!" rojos! (3.0s)')
          : ('⏱️ QUICK! Tap all ' + state.activeWobbles.length + ' red "!" wobbles! (3.0s left)');
        state.manualCountdownTimer = setInterval(() => {
          remainingMs -= 100;
          if (state.activeWobbles.length === 0) {
            clearInterval(state.manualCountdownTimer);
            state.manualCountdownTimer = null;
            return;
          }
          if (remainingMs <= 0) {
            clearInterval(state.manualCountdownTimer);
            state.manualCountdownTimer = null;
            state.activeWobbles = [];
            renderShieldGrid([], []);
            playTone(190, 0.2, 'sawtooth', 140);
            document.getElementById('shield-live-log').textContent = isEs()
              ? '💥 ¡Demasiado rápido para dedos humanos! Willow repara en microsegundos—¡prueba Auto-Curación o intenta otra vez!'
              : '💥 Too slow for human fingers! Willow heals wobbles in microseconds—try Auto-Heal or tap again!';
          } else {
            document.getElementById('shield-live-log').textContent = isEs()
              ? ('⏱️ ¡Faltan ' + state.activeWobbles.length + ' "!" rojos! (' + (remainingMs / 1000).toFixed(1) + 's)')
              : ('⏱️ Tap ' + state.activeWobbles.length + ' more red "!" wobble(s)! (' + (remainingMs / 1000).toFixed(1) + 's left)');
          }
        }, 100);
        return;
      }

      renderShieldGrid(wobbles, []);
      document.getElementById('shield-live-log').textContent = isEs()
        ? ('⚡ ¡Un rayo cósmico movió ' + wobbles.length + ' cúbit(s)! Los Ayudantes verdes detectaron el tambaleo...')
        : ('⚡ Cosmic ray bumped ' + wobbles.length + ' qubit(s)! Neighbor Helper Buddies (H) spotted the wobble...');
      playTone(220, 0.14, 'sawtooth', 180);

      healTimeout = setTimeout(() => {
        renderShieldGrid([], wobbles);
        document.getElementById('shield-live-log').textContent = isEs()
          ? '🛡️ ¡Auto-Curado en tiempo real sin espiar la respuesta cuántica secreta!'
          : '🛡️ Auto-Healed in real time without peeking at the secret quantum answer!';
        playTone(587.33, 0.16, 'triangle', 880);
        if (n === 7) {
          awardBadge('shield', isEs() ? '¡Probaste el Súper Escudo 7×7 de Willow!' : 'Tested Willow’s 7×7 Below-Threshold Error Shield!');
        }
      }, 750);
    }

    // =====================================================
    // STATION 4: COSMIC TIME MACHINE (EN + ES)
    // =====================================================
    const SEC_PER_YEAR = 31557600;
    const FRONTIERS_PER_EARTH = 95690 / 1.353;
    const LOG10_FRONTIER_YEARS = 25;
    const LOG10_EARTH_YEARS = LOG10_FRONTIER_YEARS - Math.log10(FRONTIERS_PER_EARTH);
    const UNIVERSE_YEARS = 1.38e10;
    const LOG10_WILLOW_SEC = Math.log10(300);
    const LOG10_UNIVERSE_SEC = Math.log10(UNIVERSE_YEARS * SEC_PER_YEAR);
    const LOG10_FRONTIER_SEC = LOG10_FRONTIER_YEARS + Math.log10(SEC_PER_YEAR);

    function formatFriendlyTime(log10Years) {
      const secLog = log10Years + Math.log10(SEC_PER_YEAR);
      if (isEs()) {
        if (secLog <= 2.6) return '~5 minutos (¡Empató a Willow!)';
        if (secLog < 4.5) return Math.max(6, Math.round(Math.pow(10, secLog) / 60)) + ' minutos';
        if (secLog < 7.5) return Math.max(1, Math.round(Math.pow(10, secLog) / 86400)).toLocaleString('es-MX') + ' días';
        const yrs = Math.pow(10, log10Years);
        if (log10Years >= 18) return (yrs / Math.pow(10, Math.floor(log10Years))).toFixed(2) + ' × 10^' + Math.floor(log10Years) + ' años';
        if (log10Years >= 12) return (yrs / 1e12).toFixed(yrs / 1e12 >= 100 ? 0 : 1) + ' billones de años (10¹²)';
        if (log10Years >= 9) return (yrs / 1e9).toFixed(yrs / 1e9 >= 100 ? 0 : 1) + ' mil millones de años';
        if (log10Years >= 6) return (yrs / 1e6).toFixed(yrs / 1e6 >= 100 ? 0 : 1) + ' millones de años';
        if (yrs >= 1) return Math.round(yrs).toLocaleString('es-MX') + ' años';
        return 'Menos de 1 año';
      }
      if (secLog <= 2.6) return '~5 minutes (Tied Willow!)';
      if (secLog < 4.5) return Math.max(6, Math.round(Math.pow(10, secLog) / 60)) + ' minutes';
      if (secLog < 7.5) return Math.max(1, Math.round(Math.pow(10, secLog) / 86400)).toLocaleString('en-US') + ' days';
      const yrs = Math.pow(10, log10Years);
      if (log10Years >= 24) return (yrs / 1e24).toFixed(yrs / 1e24 >= 10 ? 0 : 1) + ' septillion years';
      if (log10Years >= 21) return (yrs / 1e21).toFixed(yrs / 1e21 >= 10 ? 0 : 1) + ' sextillion years';
      if (log10Years >= 18) return (yrs / 1e18).toFixed(yrs / 1e18 >= 100 ? 0 : 1) + ' quintillion years';
      if (log10Years >= 15) return (yrs / 1e15).toFixed(yrs / 1e15 >= 100 ? 0 : 1) + ' quadrillion years';
      if (log10Years >= 12) return (yrs / 1e12).toFixed(yrs / 1e12 >= 100 ? 0 : 1) + ' trillion years';
      if (log10Years >= 9) return (yrs / 1e9).toFixed(yrs / 1e9 >= 100 ? 0 : 1) + ' billion years';
      if (log10Years >= 6) return (yrs / 1e6).toFixed(yrs / 1e6 >= 100 ? 0 : 1) + ' million years';
      if (yrs >= 1) return Math.round(yrs).toLocaleString('en-US') + ' years';
      return 'Less than 1 year';
    }

    function formatArmyBadge(exp) {
      if (isEs()) {
        if (Math.abs(exp - (-4.85)) < 0.1) return '1 Supercomputadora (Frontier)';
        if (exp < 0) return (Math.pow(10, exp) * 100).toFixed(2) + '% de las Computadoras de la Tierra';
        if (Math.abs(exp) < 0.08) return '1× Toda la Tierra Hoy (~70,700 Supercomputadoras)';
        if (exp >= 12) return '10^' + exp.toFixed(1) + ' Planetas Tierra';
        if (exp >= 9) return (Math.pow(10, exp - 9)).toFixed(1) + ' Mil Millones de Tierras';
        if (exp >= 6) return (Math.pow(10, exp - 6)).toFixed(0) + ' Millones de Tierras';
        if (exp >= 3) return (Math.pow(10, exp - 3)).toFixed(0) + ',000 Tierras';
        return Math.round(Math.pow(10, exp)) + '× Planetas Tierra';
      }
      if (Math.abs(exp - (-4.85)) < 0.1) return '1 Giant Supercomputer (Frontier)';
      if (exp < 0) return (Math.pow(10, exp) * 100).toFixed(2) + '% of Earth’s Computers';
      if (Math.abs(exp) < 0.08) return '1× All Earth Today (~70,700 Supercomputers)';
      if (exp >= 24) return (Math.pow(10, exp - 24)).toFixed(0) + ' Septillion Earths!';
      if (exp >= 21) return (Math.pow(10, exp - 21)).toFixed(0) + ' Sextillion Earths';
      if (exp >= 18) return (Math.pow(10, exp - 18)).toFixed(0) + ' Quintillion Earths';
      if (exp >= 15) return (Math.pow(10, exp - 15)).toFixed(0) + ' Quadrillion Earths';
      if (exp >= 12) return (Math.pow(10, exp - 12)).toFixed(0) + ' Trillion Earths';
      if (exp >= 9) return (Math.pow(10, exp - 9)).toFixed(1) + ' Billion Earths';
      if (exp >= 6) return (Math.pow(10, exp - 6)).toFixed(0) + ' Million Earths';
      if (exp >= 3) return (Math.pow(10, exp - 3)).toFixed(0) + ',000 Earths';
      return Math.round(Math.pow(10, exp)) + '× Planet Earths';
    }

    function renderTimeStation() {
      const exp = state.earthExp;
      document.getElementById('earth-slider').value = String(exp);
      document.getElementById('earth-army-badge').textContent = formatArmyBadge(exp);

      const log10Years = LOG10_EARTH_YEARS - exp;
      const log10Sec = Math.max(LOG10_WILLOW_SEC, log10Years + Math.log10(SEC_PER_YEAR));
      const univMult = Math.pow(10, log10Years) / UNIVERSE_YEARS;
      const pctDone = Math.min(100, (1 / univMult) * 100);

      document.getElementById('time-out-years').textContent = formatFriendlyTime(log10Years);

      if (isEs()) {
        if (univMult >= 1e12) {
          document.getElementById('time-out-universes').textContent = (univMult / 1e12).toFixed(0) + ' billones ×';
        } else if (univMult >= 1e9) {
          document.getElementById('time-out-universes').textContent = (univMult / 1e9).toFixed(1) + ' mil millones ×';
        } else if (univMult >= 1e6) {
          document.getElementById('time-out-universes').textContent = (univMult / 1e6).toFixed(1) + ' millones ×';
        } else if (univMult >= 10) {
          document.getElementById('time-out-universes').textContent = Math.round(univMult).toLocaleString('es-MX') + ' ×';
        } else if (univMult >= 0.01) {
          document.getElementById('time-out-universes').textContent = univMult.toFixed(2) + ' ×';
        } else {
          document.getElementById('time-out-universes').textContent = '¡Más rápido que 1 Universo!';
        }
      } else {
        if (univMult >= 1e12) {
          document.getElementById('time-out-universes').textContent = (univMult / 1e12).toFixed(0) + ' trillion ×';
        } else if (univMult >= 1e9) {
          document.getElementById('time-out-universes').textContent = (univMult / 1e9).toFixed(1) + ' billion ×';
        } else if (univMult >= 1e6) {
          document.getElementById('time-out-universes').textContent = (univMult / 1e6).toFixed(1) + ' million ×';
        } else if (univMult >= 10) {
          document.getElementById('time-out-universes').textContent = Math.round(univMult).toLocaleString('en-US') + ' ×';
        } else if (univMult >= 0.01) {
          document.getElementById('time-out-universes').textContent = univMult.toFixed(2) + ' ×';
        } else {
          document.getElementById('time-out-universes').textContent = 'Faster than 1 Universe Age!';
        }
      }

      if (pctDone >= 100) {
        document.getElementById('time-out-percent').textContent = isEs() ? '¡100% Terminado!' : '100% Finished!';
      } else if (pctDone >= 1) {
        document.getElementById('time-out-percent').textContent = pctDone.toFixed(1) + '%';
      } else if (pctDone >= 0.001) {
        document.getElementById('time-out-percent').textContent = pctDone.toFixed(4) + '%';
      } else {
        document.getElementById('time-out-percent').textContent = pctDone.toFixed(8) + '%';
      }
      document.getElementById('big-bang-bar').style.width = Math.max(1.5, Math.min(100, pctDone)) + '%';
      updateKidTimeMilestones(log10Years);

      document.querySelectorAll('.earth-preset-btn').forEach((btn) => {
        const target = parseFloat(btn.dataset.earthExp || '0');
        const active = Math.abs(target - exp) < 0.12;
        btn.className = active
          ? 'earth-preset-btn px-3.5 py-2 rounded-xl text-xs font-extrabold border-2 border-indigo-600 bg-indigo-600 text-white transition'
          : 'earth-preset-btn px-3.5 py-2 rounded-xl text-xs font-extrabold border border-slate-300 bg-slate-50 hover:bg-indigo-50 text-slate-800 transition';
      });

      const canvas = document.getElementById('kids-time-chart');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const cssW = Math.max(260, Math.floor(rect.width || 600));
      const cssH = Math.max(220, Math.floor(rect.height || 256));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const dataPoints = [
        Number(LOG10_WILLOW_SEC.toFixed(2)),
        Number(LOG10_UNIVERSE_SEC.toFixed(2)),
        Number(log10Sec.toFixed(2)),
        Number(LOG10_FRONTIER_SEC.toFixed(2))
      ];
      const humanLabels = isEs()
        ? ['~5 min (300 s)', '13.8 mil millones años', formatFriendlyTime(log10Years), '10²⁵ años']
        : ['~5 min (300 s)', '13.8 billion yr', formatFriendlyTime(log10Years), '10 septillion yr'];
      const isMobile = cssW < 500;
      const rowLabels = isEs()
        ? (isMobile
            ? ['⚡ Willow', '🌌 Universo', '🌍 Tu Ejército', '🖥️ 1 Frontier']
            : ['⚡ Chip Willow (105 Cúbits)', '🌌 Edad del Universo', '🌍 Tu Ejército de Computadoras', '🖥️ 1 Supercomputadora'])
        : (isMobile
            ? ['⚡ Willow', '🌌 Universe', '🌍 Your Army', '🖥️ 1 Frontier']
            : ['⚡ Willow Chip (105 Qubits)', '🌌 Age of the Universe', '🌍 Your Computer Army', '🖥️ 1 Frontier Supercomputer']);
      const colors = state.lightsOff ? ['#818cf8', '#64748b', '#34d399', '#94a3b8'] : ['#4f46e5', '#94a3b8', '#10b981', '#64748b'];

      const padLeft = isMobile ? 102 : 206;
      const padRight = isMobile ? 16 : 24;
      const padTop = 16;
      const padBottom = 34;
      const plotW = Math.max(120, cssW - padLeft - padRight);
      const plotH = cssH - padTop - padBottom;
      const maxVal = 35;

      const dark = Boolean(state.lightsOff);
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      [0, 10, 20, 30].forEach((tick) => {
        const tx = padLeft + (tick / maxVal) * plotW;
        ctx.strokeStyle = dark ? '#334155' : '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, padTop);
        ctx.lineTo(tx, padTop + plotH);
        ctx.stroke();

        ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
        const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³' };
        const sup = String(tick).split('').map((c) => supMap[c] || c).join('');
        ctx.fillText(tick === 0 ? '1 s' : ('10' + sup + ' s'), tx, padTop + plotH + 18);
      });

      const rowH = plotH / 4;
      const barH = Math.min(28, rowH * 0.56);
      dataPoints.forEach((val, idx) => {
        const cy = padTop + rowH * idx + rowH / 2;
        const bw = Math.max(6, (Math.min(maxVal, val) / maxVal) * plotW);

        ctx.fillStyle = dark ? '#f1f5f9' : '#0f172a';
        ctx.font = (isMobile ? '700 11px' : '700 12px') + ' Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(rowLabels[idx], padLeft - 10, cy);

        const bx = padLeft;
        const by = cy - barH / 2;
        const r = Math.min(7, barH / 2, bw / 2);
        ctx.fillStyle = colors[idx];
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw - r, by);
        ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
        ctx.lineTo(bx + bw, by + barH - r);
        ctx.quadraticCurveTo(bx + bw, by + barH, bx + bw - r, by + barH);
        ctx.lineTo(bx, by + barH);
        ctx.closePath();
        ctx.fill();

        const readout = humanLabels[idx];
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(readout).width;
        if (bx + bw + tw + 14 < cssW) {
          ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
          ctx.textAlign = 'left';
          ctx.fillText(readout, bx + bw + 7, cy);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'right';
          ctx.fillText(readout, bx + bw - 8, cy);
        }
      });
      timeChart = true;
    }

    // =====================================================
    // STATION 5: 5-QUESTION QUANTUM QUIZ (EN + ES)
    // =====================================================
    const QUIZ_BANK = {
      en: [
        {
          q: '1. How is a quantum "qubit" different from a regular computer "bit"?',
          options: [
            'A regular bit is bigger than a house',
            'A qubit can be in a spinning mix (superposition) of 0 and 1 before you measure it!',
            'A qubit runs on peanut butter'
          ],
          answer: 1,
          explain: 'Spot on! Like a spinning coin, a qubit explores combinations of 0 and 1 together!'
        },
        {
          q: '2. Why does Willow hang inside a golden chandelier refrigerator?',
          options: [
            'To chill it to 15 millikelvin—about 180 times colder than deep outer space!',
            'Because gold makes Wi-Fi louder',
            'To keep astronauts’ ice cream cold'
          ],
          answer: 0,
          explain: 'Yes! Extreme cold quiets down heat jiggles so Willow’s 105 qubits don’t lose their quantum magic.'
        },
        {
          q: '3. What 30-year problem did Willow solve with its 3×3, 5×5, and 7×7 buddy grids?',
          options: [
            'Making video game graphics brighter',
            'Cutting mistakes IN HALF as more qubits teamed up!',
            'Charging phones without a cord'
          ],
          answer: 1,
          explain: 'Bingo! Usually more qubits meant more noise—Willow proved bigger teams can make FEWER mistakes!'
        },
        {
          q: '4. If EVERY computer on Earth today started Willow’s 5-minute test at the Big Bang (13.8 billion years ago), would they be done today?',
          options: [
            'Yes, they would finish in 10 minutes',
            'They would be halfway done (50%)',
            'No! They would only be 0.00000001% done—it takes ~141 quintillion years!'
          ],
          answer: 2,
          explain: 'Mind-blowing, right?! Even every computer on Earth combined needs over 10 billion lifetimes of the universe!'
        },
        {
          q: '5. What real-world puzzles are future quantum chips being built to help humans solve?',
          options: [
            'Discovering new medicines, better electric batteries, and clean fusion energy',
            'Making TikTok videos scroll faster',
            'Typing book reports'
          ],
          answer: 0,
          explain: 'Awesome! Regular computers are great for everyday apps, while quantum computers model nature’s trickiest atoms and molecules!'
        }
      ],
      es: [
        {
          q: '1. ¿En qué se diferencia un "cúbit" cuántico de un "bit" normal?',
          options: [
            'Un bit normal es más grande que una casa',
            '¡Un cúbit puede estar en una mezcla giratoria (superposición) de 0 y 1 antes de medirlo!',
            'Un cúbit funciona con mantequilla de maní'
          ],
          answer: 1,
          explain: '¡Exacto! Como una moneda girando, ¡un cúbit explora combinaciones de 0 y 1 al mismo tiempo!'
        },
        {
          q: '2. ¿Por qué cuelga Willow dentro de un refrigerador dorado tipo candelabro?',
          options: [
            '¡Para enfriarlo a 15 milikelvin—unas 180 veces más frío que el espacio profundo!',
            'Porque el oro hace que el Wi-Fi suene más fuerte',
            'Para guardar el helado de los astronautas'
          ],
          answer: 0,
          explain: '¡Sí! El frío extremo calma las vibraciones de calor para que los 105 cúbits no pierdan su magia cuántica.'
        },
        {
          q: '3. ¿Qué misterio de 30 años resolvió Willow con sus cuadrículas de 3×3, 5×5 y 7×7?',
          options: [
            'Hacer más brillantes los videojuegos',
            '¡Reducir los errores A LA MITAD al unir más cúbits en equipo!',
            'Cargar teléfonos sin cables'
          ],
          answer: 1,
          explain: '¡Bingo! Antes más cúbits causaban más ruido; ¡Willow demostró que equipos más grandes cometen MENOS errores!'
        },
        {
          q: '4. Si TODAS las computadoras de la Tierra hubieran empezado el reto de 5 minutos de Willow en el Big Bang (hace 13.8 mil millones de años), ¿ya habrían terminado hoy?',
          options: [
            'Sí, terminarían en 10 minutos',
            'Irían a la mitad (50%)',
            '¡No! Apenas llevarían 0.00000001%—¡tardan ~1.41 × 10²⁰ años!'
          ],
          answer: 2,
          explain: '¡Increíble! Incluso todas las computadoras del mundo juntas necesitan más de 10 mil millones de vidas del universo.'
        },
        {
          q: '5. ¿Qué problemas reales ayudarán a resolver las futuras computadoras cuánticas?',
          options: [
            'Descubrir nuevas medicinas, mejores baterías eléctricas y energía limpia de fusión',
            'Hacer que los videos carguen más rápido',
            'Escribir tareas escolares'
          ],
          answer: 0,
          explain: '¡Genial! Las computadoras normales son ideales para apps diarias, mientras las cuánticas simulan átomos y moléculas complejas.'
        }
      ]
    };

    function renderQuiz() {
      const wrap = document.getElementById('quiz-container');
      wrap.innerHTML = '';
      let score = 0;
      const questions = isEs() ? QUIZ_BANK.es : QUIZ_BANK.en;

      questions.forEach((item, qIdx) => {
        const picked = state.quizAnswers[qIdx];
        if (picked === item.answer) score += 1;

        const card = document.createElement('div');
        card.className = 'p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3';

        const title = document.createElement('div');
        title.className = 'font-black text-slate-900 text-sm sm:text-base';
        title.textContent = item.q;
        card.appendChild(title);

        const optGrid = document.createElement('div');
        optGrid.className = 'space-y-2';

        item.options.forEach((optText, oIdx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.q = String(qIdx);
          btn.dataset.o = String(oIdx);

          let cls = 'quiz-opt-btn w-full text-left px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition ';
          if (picked === undefined) {
            cls += 'bg-white hover:bg-indigo-50 border-slate-200 text-slate-800';
          } else if (oIdx === item.answer) {
            cls += 'bg-emerald-100 border-emerald-500 text-emerald-950';
          } else if (picked === oIdx) {
            cls += 'bg-rose-100 border-rose-400 text-rose-900';
          } else {
            cls += 'bg-white border-slate-200 text-slate-400';
          }
          btn.className = cls;
          btn.textContent = optText;
          optGrid.appendChild(btn);
        });

        card.appendChild(optGrid);

        if (picked !== undefined) {
          const fb = document.createElement('div');
          const correct = picked === item.answer;
          fb.className = correct
            ? 'text-xs font-extrabold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200'
            : 'text-xs font-extrabold text-amber-900 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200';
          fb.textContent = (correct ? (isEs() ? '✅ ¡Correcto! ' : '✅ Correct! ') : (isEs() ? '💡 ¡Casi! ' : '💡 Almost! ')) + item.explain;
          card.appendChild(fb);
        }

        wrap.appendChild(card);
      });

      document.getElementById('quiz-score').textContent = String(score);
      if (Object.keys(state.quizAnswers).length === questions.length && score >= 4) {
        awardBadge('quiz', isEs()
          ? ('¡Obtuviste ' + score + '/5 en el Quiz de Joven Científico Cuántico!')
          : ('Scored ' + score + '/5 on the Junior Quantum Scientist Quiz!'));
      }
    }

    // =====================================================
    // UPGRADE HELPERS: LIGHTS, GRADE, GLOSSARY, ATOMS, TWINS, MILESTONES, I18N
    // =====================================================
    const VOCAB_ENTRIES = {
      en: [
        {
          key: 'qubit',
          word: 'Qubit',
          say: 'KYOO-bit',
          icon: '🪙',
          kid: 'Short for "quantum bit." While a regular computer bit can only be 0 or 1, a qubit can spin in a mix of 0 and 1 at the same time!',
          speak: 'Qubit. Short for quantum bit. Unlike a normal computer switch that is only 0 or 1, a qubit can explore a mix of 0 and 1 together!'
        },
        {
          key: 'superposition',
          word: 'Superposition',
          say: 'SOO-per-puh-ZISH-un',
          icon: '🌀',
          kid: 'Like a coin spinning on a desk—it is a blur of Heads and Tails together until you slap your hand down to measure it!',
          speak: 'Superposition. When a quantum particle exists in a combination of possibilities at the same time until it is measured.'
        },
        {
          key: 'entanglement',
          word: 'Entanglement',
          say: 'en-TANG-gul-ment',
          icon: '🔗',
          kid: 'A quantum buddy link! When two qubits are entangled, measuring one tells you what its twin will do—even far apart!',
          speak: 'Entanglement. A special quantum link between two or more qubits so their states stay connected as one team.'
        },
        {
          key: 'millikelvin',
          word: 'Millikelvin (15 mK)',
          say: 'MIL-ih-kel-vin',
          icon: '❄️',
          kid: 'One thousandth of a Kelvin above absolute zero! Willow runs around 15 millikelvin (-459.64°F)—180 times colder than deep outer space!',
          speak: 'Millikelvin. One thousandth of a degree above absolute zero. Willow runs at 15 millikelvin, about 180 times colder than outer space!'
        },
        {
          key: 'threshold',
          word: 'Below Threshold',
          say: 'bih-LOH THRESH-hold',
          icon: '🛡️',
          kid: 'The magic turning point Willow reached where adding MORE qubits to a team makes FEWER mistakes instead of more noise!',
          speak: 'Below Threshold. The historic error-correction milestone where scaling up to bigger qubit grids cuts errors down exponentially.'
        },
        {
          key: 'septillion',
          word: '10 Septillion (10²⁵)',
          say: 'sep-TIL-yun',
          icon: '🌌',
          kid: 'A 10 followed by 24 zeros (10,000,000,000,000,000,000,000,000)! That is how many years 1 supercomputer needs for Willow’s 5-minute test.',
          speak: 'Ten septillion. That is 1 followed by 25 zeros—725 trillion times longer than the entire age of the universe!'
        }
      ],
      es: [
        {
          key: 'qubit',
          word: 'Cúbit (Qubit)',
          say: 'KOO-bit',
          icon: '🪙',
          kid: 'Abreviatura de "bit cuántico". Mientras un bit normal solo es 0 o 1, ¡un cúbit puede girar en una mezcla de 0 y 1 al mismo tiempo!',
          speak: 'Cúbit. Es un bit cuántico. A diferencia de un interruptor normal que solo es cero o uno, un cúbit explora cero y uno al mismo tiempo.'
        },
        {
          key: 'superposition',
          word: 'Superposición',
          say: 'soo-per-poh-see-SYON',
          icon: '🌀',
          kid: '¡Como una moneda girando sobre la mesa: es Cara y Cruz a la vez hasta que la atrapas con tu mano para medirla!',
          speak: 'Superposición. Cuando una partícula cuántica existe en varias posibilidades al mismo tiempo antes de medirla.'
        },
        {
          key: 'entanglement',
          word: 'Entrelazamiento',
          say: 'en-treh-lah-sah-MYEN-toh',
          icon: '🔗',
          kid: '¡Una conexión cuántica gemela! Cuando dos cúbits están entrelazados, medir uno te dice al instante qué hará su gemelo.',
          speak: 'Entrelazamiento. Un vínculo cuántico especial entre dos cúbits para que sus estados siempre actúen coordinados.'
        },
        {
          key: 'millikelvin',
          word: 'Milikelvin (15 mK)',
          say: 'mee-lee-KEL-veen',
          icon: '❄️',
          kid: '¡Una milésima de grado sobre el cero absoluto! Willow opera a 15 milikelvin (-273.135°C), ¡180 veces más frío que el espacio profundo!',
          speak: 'Milikelvin. Una milésima de grado sobre el cero absoluto. Willow funciona a quince milikelvin, ciento ochenta veces más frío que el espacio.'
        },
        {
          key: 'threshold',
          word: 'Bajo el Umbral',
          say: 'BAH-hoh el oom-BRAL',
          icon: '🛡️',
          kid: '¡El logro histórico de Willow donde unir MÁS cúbits en equipo produce MENOS errores en vez de más ruido!',
          speak: 'Bajo el umbral. El punto histórico donde agrandar la cuadrícula de cúbits reduce los errores a la mitad en cada paso.'
        },
        {
          key: 'septillion',
          word: '10²⁵ Años (25 Ceros)',
          say: 'dyes a la veyn-tee-SEEN-ko',
          icon: '🌌',
          kid: '¡Un 1 seguido de 25 ceros (10,000,000,000,000,000,000,000,000)! Esos son los años que tardaría 1 supercomputadora en hacer el reto de 5 minutos de Willow.',
          speak: 'Diez elevado a veinticinco años. Es un uno seguido de veinticinco ceros: setecientos veinticinco billones de veces la edad del universo.'
        }
      ]
    };

    function applyLightsTheme() {
      document.body.classList.toggle('lights-off', Boolean(state.lightsOff));
      const btn = document.getElementById('btn-lights-toggle');
      const emoji = document.getElementById('lights-emoji');
      const lbl = document.getElementById('lights-label');
      if (btn && emoji && lbl) {
        btn.setAttribute('aria-pressed', state.lightsOff ? 'true' : 'false');
        if (state.lightsOff) {
          // Currently dark (Lights Off) -> button offers action "Lights On"
          emoji.textContent = '💡';
          lbl.textContent = isEs() ? 'Encender Luz' : 'Lights On';
          btn.className = 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-full text-xs sm:text-sm font-extrabold bg-amber-400 hover:bg-amber-300 text-indigo-950 border border-amber-300 shadow-md transition';
        } else {
          // Currently bright (Lights On) -> button offers action "Lights Off"
          emoji.textContent = '🌙';
          lbl.textContent = isEs() ? 'Apagar Luz' : 'Lights Off';
          btn.className = 'inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-full text-xs sm:text-sm font-extrabold bg-indigo-950 hover:bg-slate-900 text-cyan-300 border border-indigo-700 shadow-sm transition';
        }
      }
      if (state.activeTab === 'time') {
        renderTimeStation();
      }
    }

    function toggleLights() {
      state.lightsOff = !state.lightsOff;
      applyLightsTheme();
      persistState();
      playTone(state.lightsOff ? 329.63 : 659.25, 0.08, 'triangle', state.lightsOff ? 246.94 : 880);
      if (isEs()) {
        showToast(
          state.lightsOff ? '🌙' : '💡',
          state.lightsOff ? '¡Laboratorio Nocturno: Luz Apagada!' : '¡Laboratorio de Día: Luz Encendida!',
          state.lightsOff ? '¡Los cúbits de neón brillan en la oscuridad!' : '¡Luces brillantes del salón encendidas!'
        );
      } else {
        showToast(
          state.lightsOff ? '🌙' : '💡',
          state.lightsOff ? 'Quantum Night Lab: Lights Off!' : 'Daytime Science Lab: Lights On!',
          state.lightsOff ? 'Neon qubits glowing bright in the dark!' : 'Bright sunny classroom lights restored!'
        );
      }
    }

    function applyGradeLevel() {
      const upper = state.gradeLevel === 'upper';
      if (isEs()) {
        document.getElementById('grade-toggle-label').textContent = upper ? '🔬 4.º–6.º+' : '🎒 2.º–3.º';
        document.getElementById('hero-lead-1').innerHTML =
          'Creado por científicos de <strong>Google Quantum AI</strong>, Willow es un chip especial del tamaño de una galleta. ¡Adentro viven <strong>105 bits cuánticos llamados <button type="button" data-vocab="qubit" class="vocab-chip">cúbits</button>!</strong>';
        document.getElementById('hero-lead-2').innerHTML = upper
          ? 'En <strong>menos de 5 minutos (~300 segundos)</strong> en la prueba Random Circuit Sampling, Willow completó un cálculo que a <strong>toda la red mundial de 95.7 zettaFLOP/s</strong> le tomaría <strong>1.41 × 10²⁰ años</strong>—¡más de 10 mil millones de veces la edad del universo!'
          : 'En solo <strong>5 minutos</strong> (lo que tardas en comer una merienda en el recreo), Willow resolvió un rompecabezas gigante que a <strong>todos los teléfonos, laptops, consolas y supercomputadoras de la Tierra juntos</strong> les tomaría miles de millones de veces la edad del universo.';
        document.getElementById('shield-lead-text').innerHTML =
          'Durante casi <strong>30 años</strong>, los científicos tuvieron un gran problema: ¡los cúbits son tan delicados que sumar <em>más</em> cúbits causaba <em>más</em> errores! Willow es el primer chip en operar <button type="button" data-vocab="threshold" class="vocab-chip">bajo el umbral</button>: al crecer de <strong>3×3</strong> a <strong>5×5</strong> y <strong>7×7</strong>, ¡redujo los errores <strong>a la mitad</strong> en cada paso!';
        document.getElementById('time-lead-text').innerHTML =
          'Una supercomputadora gigante (<strong>Frontier</strong>) necesitaría <strong><button type="button" data-vocab="septillion" class="vocab-chip">10²⁵ años</button></strong> (un 1 seguido de 25 ceros) para terminar el reto de 5 minutos de Willow. ¿Y qué pasa si conectamos <strong>todos los teléfonos, tablets, consolas, servidores de IA y supercomputadoras de la Tierra hoy</strong> (~95.7 zettaFLOP/s = unas <strong>70,700 supercomputadoras Frontier</strong>)?';
        document.getElementById('future-lead-text').innerHTML = upper
          ? '<strong>¡No es para videojuegos diarios!</strong> Las CPUs y GPUs clásicas siguen siendo ideales para juegos, videos y tareas. La prueba de Willow demostró que la corrección de errores escala para que futuras máquinas cuánticas simulen química y física atómica:'
          : '<strong>¡No!</strong> Tu tablet, laptop y consola siguen siendo los campeones para YouTube, juegos y tareas. El reto de 5 minutos de Willow fue un <strong>vuelo de prueba</strong> (como el primer avión de los hermanos Wright) que demostró que los chips cuánticos pueden crecer sin fallar para ayudar a inventar:';
      } else {
        document.getElementById('grade-toggle-label').textContent = upper ? '🔬 Gr 4–6+' : '🎒 Gr 2–3';
        document.getElementById('hero-lead-1').innerHTML =
          'Built by scientists at <strong>Google Quantum AI</strong>, Willow is a special computer chip about the size of a cracker. Inside it live <strong>105 quantum bits—called <button type="button" data-vocab="qubit" class="vocab-chip">qubits</button>!</strong>';
        document.getElementById('hero-lead-2').innerHTML = upper
          ? 'In <strong>under 5 minutes (~300 seconds)</strong> on the Random Circuit Sampling benchmark, Willow completed a calculation that would take <strong>Earth’s entire 95.7 zettaFLOP/s computing grid</strong> roughly <strong>141 quintillion years</strong>—over 10 billion times the 13.8-billion-year age of the universe!'
          : 'In just <strong>5 minutes</strong> (about the time it takes to eat a recess snack), Willow solved a giant math puzzle that would take <strong>every single phone, laptop, game console, and supercomputer on Earth working together</strong> billions of times longer than the entire age of the universe!';
        document.getElementById('shield-lead-text').innerHTML =
          'For nearly <strong>30 years</strong>, quantum scientists had a giant headache: qubits are so delicate that adding <em>more</em> qubits always caused <em>more</em> mistakes! Willow is the first chip in history to go <button type="button" data-vocab="threshold" class="vocab-chip">below threshold</button>. By teaming qubits up in bigger buddy grids—from <strong>3×3</strong> to <strong>5×5</strong> to <strong>7×7</strong>—Willow cut mistakes <strong>in half</strong> every single step!';
        document.getElementById('time-lead-text').innerHTML =
          'One giant supercomputer (<strong>Frontier</strong>) would need <strong>10 <button type="button" data-vocab="septillion" class="vocab-chip">septillion</button> years</strong> to finish Willow\'s 5-minute puzzle. So what if we connected <strong>every phone, tablet, laptop, Xbox, PlayStation, AI server, and supercomputer on Earth today</strong> (~95.7 zettaFLOP/s = about <strong>70,700 Frontier supercomputers</strong>) into one mega-computer?';
        document.getElementById('future-lead-text').innerHTML = upper
          ? '<strong>Not for everyday gaming!</strong> Classical CPUs and GPUs remain best for video games, streaming, and web apps. Willow’s Random Circuit Sampling test proved fault-tolerant scaling works so future logical-qubit machines can simulate quantum chemistry and physics:'
          : '<strong>Nope!</strong> Your tablet, laptop, and game console are still the champions for YouTube, games, and homework. Willow’s 5-minute puzzle was a special <strong>test flight</strong> (like the Wright Brothers’ first airplane) proving quantum chips can grow without crashing. Next, scientists are building bigger quantum chips to help solve nature’s trickiest molecule puzzles:';
      }
    }

    function openGlossary(highlightKey) {
      const grid = document.getElementById('glossary-cards-grid');
      grid.innerHTML = '';
      const list = isEs() ? VOCAB_ENTRIES.es : VOCAB_ENTRIES.en;
      const sayBtnTxt = isEs() ? '🔊 Escuchar' : '🔊 Say It';
      const soundsLike = isEs() ? 'Se pronuncia: ' : 'Sounds like: ';
      list.forEach((entry) => {
        const isTarget = highlightKey && entry.key === highlightKey;
        const card = document.createElement('div');
        card.className = isTarget
          ? 'p-4 rounded-2xl border-2 border-indigo-600 bg-indigo-50 space-y-1.5 shadow-md'
          : 'p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1.5';
        card.innerHTML =
          '<div class="flex items-center justify-between gap-2">' +
            '<div class="font-black text-indigo-950 text-sm sm:text-base">' + entry.icon + ' ' + entry.word + '</div>' +
            '<button type="button" data-speak-word="' + entry.key + '" class="vocab-speak-btn px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold">' + sayBtnTxt + '</button>' +
          '</div>' +
          '<div class="text-[11px] font-extrabold uppercase tracking-wide text-cyan-800">' + soundsLike + entry.say + '</div>' +
          '<p class="text-xs text-slate-700 leading-relaxed">' + entry.kid + '</p>';
        grid.appendChild(card);
      });
      document.getElementById('modal-glossary').classList.remove('hidden');
      playTone(587.33, 0.08, 'sine');
    }

    function initAtomMicroscope() {
      const canvas = document.getElementById('atom-jiggle-canvas');
      if (!canvas) return;
      atoms = [];
      for (let i = 0; i < 16; i++) {
        atoms.push({
          x: Math.random() * 240 + 10,
          y: Math.random() * 90 + 10,
          vx: (Math.random() - 0.5) * 2.4,
          vy: (Math.random() - 0.5) * 2.4
        });
      }

      function stepAtoms() {
        if (state.activeTab === 'meet') {
          const rect = canvas.getBoundingClientRect();
          const w = Math.max(180, Math.floor(rect.width || 240));
          const h = Math.max(90, Math.floor(rect.height || 110));
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, w, h);

          const speeds = [2.8, 1.35, 0.35, 0.04];
          const mult = speeds[state.freezeStop] || 0.04;
          const colors = ['#fb7185', '#fbbf24', '#818cf8', '#22d3ee'];
          const dotColor = colors[state.freezeStop];

          [0.25, 0.5, 0.75].forEach((frac, idx) => {
            const qx = w * frac;
            const qy = h * 0.5;
            ctx.beginPath();
            ctx.arc(qx, qy, state.freezeStop === 3 ? 11 : 8, 0, Math.PI * 2);
            ctx.fillStyle = state.freezeStop === 3 ? 'rgba(34, 211, 238, 0.32)' : 'rgba(244, 63, 94, 0.18)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(qx, qy, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = state.freezeStop === 3 ? '#22d3ee' : '#94a3b8';
            ctx.fill();
            if (state.freezeStop === 3 && idx < 2) {
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(qx + 6, qy);
              ctx.lineTo(w * (frac + 0.25) - 6, qy);
              ctx.stroke();
            }
          });

          atoms.forEach((a) => {
            a.x += a.vx * mult;
            a.y += a.vy * mult;
            if (a.x < 5 || a.x > w - 5) a.vx *= -1;
            if (a.y < 5 || a.y > h - 5) a.vy *= -1;
            a.x = Math.max(5, Math.min(w - 5, a.x));
            a.y = Math.max(5, Math.min(h - 5, a.y));

            ctx.beginPath();
            ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = dotColor;
            ctx.fill();
          });
        }
        atomAnimId = requestAnimationFrame(stepAtoms);
      }
      if (atomAnimId) cancelAnimationFrame(atomAnimId);
      atomAnimId = requestAnimationFrame(stepAtoms);
    }

    function renderEntangleStatus() {
      const btn = document.getElementById('btn-toggle-entangle-link');
      btn.textContent = state.entangledLinked
        ? (isEs() ? '🔗 Modo: Gemelos Entrelazados' : '🔗 Mode: Entangled Twins')
        : (isEs() ? '🎲 Modo: Monedas Normales' : '🎲 Mode: Normal Unlinked Coins');
      document.getElementById('twin-beam-status').textContent = state.entangledLinked
        ? (isEs() ? '⚡ Enlace Cuántico Activo (100% Iguales) ⚡' : '⚡ Quantum Link Active (100% Sync) ⚡')
        : (isEs() ? '🔌 Sin Enlace (Azar 50/50)' : '🔌 Unlinked (Random 50/50 Chance)');
      const pct = state.twinRolls > 0 ? Math.round((state.twinMatches / state.twinRolls) * 100) : 100;
      document.getElementById('twin-tally-text').textContent = isEs()
        ? ('Tiros: ' + state.twinRolls + ' • Iguales: ' + state.twinMatches + ' (' + pct + '%)')
        : ('Rolls: ' + state.twinRolls + ' • Matched: ' + state.twinMatches + ' (' + pct + '%)');
      if (state.twinRolls === 0) {
        document.getElementById('twin-a-desc').textContent = isEs() ? 'Conectado y girando...' : 'Linked & spinning...';
        document.getElementById('twin-b-desc').textContent = isEs() ? 'Conectado y girando...' : 'Linked & spinning...';
      }
    }

    function rollEntangledTwins() {
      const a = Math.random() < 0.5 ? 0 : 1;
      const b = state.entangledLinked ? a : (Math.random() < 0.5 ? 0 : 1);
      state.twinRolls += 1;
      if (a === b) state.twinMatches += 1;

      document.getElementById('twin-a-val').textContent = String(a);
      document.getElementById('twin-b-val').textContent = String(b);
      document.getElementById('twin-a-desc').textContent = a === b
        ? (isEs() ? '¡Igual al gemelo en Marte!' : 'Matched Mars Twin!')
        : (isEs() ? 'Diferente a Marte' : 'Different from Mars');
      document.getElementById('twin-b-desc').textContent = a === b
        ? (isEs() ? '¡Igual al gemelo en la Tierra!' : 'Matched Earth Twin!')
        : (isEs() ? 'Diferente a la Tierra' : 'Different from Earth');

      renderEntangleStatus();
      playTone(a === b ? 698.46 : 310, 0.11, 'triangle', a === b ? 880 : 260);
    }

    function updateKidTimeMilestones(log10Years) {
      const ids = ['mile-snack', 'mile-dino', 'mile-sun', 'mile-bang', 'mile-multi'];
      let activeId = 'mile-multi';
      let tag = isEs() ? '¡Más Allá de la Historia Cósmica!' : 'Beyond Cosmic History!';
      let story = isEs()
        ? 'Si todos los teléfonos, laptops y supercomputadoras de la Tierra hubieran empezado en el Big Bang hace 13.8 mil millones de años, aún les faltarían miles de millones de vidas del universo—¡mientras Willow termina durante tu merienda de 5 minutos!'
        : 'If every phone, laptop, and supercomputer on Earth started at the Big Bang 13.8 billion years ago, they would still have billions of universe lifetimes left—while Willow finishes during a 5-minute recess snack!';

      const secLog = log10Years + Math.log10(SEC_PER_YEAR);
      if (secLog <= 3.2) {
        activeId = 'mile-snack';
        tag = isEs() ? '🍎 ¡Velocidad de Merienda!' : '🍎 Recess Snack Speed!';
        story = isEs()
          ? '¡Guau! Con ~1.5 × 10²⁵ Planetas Tierra (¡más de 10 veces todas las estrellas del universo observable!), las computadoras clásicas por fin empatan los 5 minutos de 1 pequeño chip Willow.'
          : 'Whoa—with ~15 SEPTILLION Earths (more than 10× all stars in the observable universe!), classical computers finally match 1 tiny Willow chip’s 5-minute snack break!';
      } else if (log10Years < 8.7) {
        activeId = 'mile-dino';
        tag = isEs() ? '🦖 Escala de Dinosaurios' : '🦖 Dinosaur Time Scale';
        story = isEs()
          ? 'Incluso con billones de Planetas Tierra unidos, esperarías decenas de millones de años—¡como haber empezado cuando el T-Rex caminaba por la Tierra!'
          : 'Even with trillions of Planet Earths teamed up, you would still wait tens of millions of years—like starting when T-Rex roamed Earth!';
      } else if (log10Years < 9.9) {
        activeId = 'mile-sun';
        tag = isEs() ? '☀️ Vida del Sol' : '☀️ Stellar Lifetime Scale';
        story = isEs()
          ? '¡Ese ejército de computadoras calcularía durante miles de millones de años, comparable a todo el combustible que le queda a nuestro Sol!'
          : 'That computer army would crunch numbers for billions of years—comparable to the remaining fuel lifetime of our Sun!';
      } else if (log10Years < 11.2) {
        activeId = 'mile-bang';
        tag = isEs() ? '💥 ¡Edad del Universo!' : '💥 Age of the Universe!';
        story = isEs()
          ? '¡Con ~10.2 MIL MILLONES de Tierras trabajando desde el Big Bang hace 13.8 mil millones de años, apenas llegarían al 100% hoy!'
          : 'At ~10.2 BILLION Earths, a classical computer fleet starting at the Big Bang 13.8 billion years ago would finally hit 100% right about today!';
      }

      document.getElementById('time-milestone-tag').textContent = tag;
      document.getElementById('time-kid-story').textContent = story;
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.className = id === activeId
          ? 'p-2 rounded-xl border-2 border-indigo-600 bg-indigo-50 text-indigo-950 scale-105 transition'
          : 'p-2 rounded-xl border border-amber-200 bg-white text-slate-600 opacity-80 transition';
      });
    }

    function copyScoreCard() {
      const earned = Object.values(state.badges).filter(Boolean).length;
      const who = state.cadetName || (isEs() ? 'Joven Explorador Cuántico' : 'Junior Quantum Explorer');
      const summary = isEs()
        ? ('⭐ ¡' + who + ' ganó ' + earned + '/5 Estrellas Cuánticas en Misión: Quantum Willow! (105 cúbits • 180× más frío que el espacio • ¡5 minutos vs. 1.41 × 10²⁰ años para todas las computadoras de la Tierra!)')
        : ('⭐ ' + who + ' earned ' + earned + '/5 Quantum Stars on Mission: Quantum Willow! (105 qubits • 180x colder than space • 5 minutes vs. 141 quintillion years for all computers on Earth!)');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(summary).then(() => {
            showToast('📋', isEs() ? '¡Tarjeta Copiada!' : 'Score Card Copied!', isEs() ? '¡Lista para pegar y compartir con tu familia o maestro!' : 'Ready to paste and share with family or your teacher!');
          }).catch(() => fallbackCopy(summary));
          return;
        }
      } catch (e) {}
      fallbackCopy(summary);
    }

    function fallbackCopy(text) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('📋', isEs() ? '¡Tarjeta Copiada!' : 'Score Card Copied!', isEs() ? '¡Lista para compartir!' : 'Ready to paste and share!');
      } catch (e) {
        showToast('⭐', isEs() ? 'Resumen' : 'Explorer Summary', text);
      }
    }

    function applyLanguage() {
      stopSpeech();
      const dict = isEs() ? I18N_DOM.es : I18N_DOM.en;
      document.documentElement.lang = isEs() ? 'es' : 'en';
      document.title = isEs()
        ? '¡Misión: Quantum Willow! — Laboratorio Cuántico Interactivo para Niños'
        : 'Mission: Quantum Willow! — Interactive Kids Quantum Computing Lab';

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const k = el.getAttribute('data-i18n');
        if (dict[k] !== undefined) el.textContent = dict[k];
      });
      document.querySelectorAll('[data-i18n-html]').forEach((el) => {
        const k = el.getAttribute('data-i18n-html');
        if (dict[k] !== undefined) el.innerHTML = dict[k];
      });

      const langBtn = document.getElementById('btn-lang-toggle');
      const langLbl = document.getElementById('lang-toggle-label');
      if (langBtn && langLbl) {
        langBtn.setAttribute('aria-pressed', isEs() ? 'true' : 'false');
        langLbl.textContent = isEs() ? 'English' : 'Español';
      }

      const nameInput = document.getElementById('cadet-name-input');
      if (nameInput) {
        nameInput.placeholder = isEs() ? 'Escribe tu nombre...' : 'Type your name...';
        if (!state.cadetName) {
          document.getElementById('cert-name-display').textContent = isEs() ? 'Futuro Explorador Cuántico' : 'Future Quantum Explorer';
        }
      }

      document.getElementById('read-aloud-label').textContent = readBtnIdleLabel();
      document.getElementById('sound-label').textContent = state.soundEnabled
        ? (isEs() ? 'Sonido' : 'SFX On')
        : (isEs() ? 'Silencio' : 'Muted');
      document.getElementById('btn-toggle-zeros').textContent = state.showZeros
        ? (isEs() ? '🙈 Ocultar Ceros' : '🙈 Hide Zeros')
        : (isEs() ? '👀 ¡Mostrar Todos los Ceros!' : '👀 Show All the Zeros!');
      document.getElementById('btn-reset-all-stars').textContent = state.resetArmed
        ? (isEs() ? '⚠️ Toca Otra Vez para Confirmar' : '⚠️ Tap Again to Confirm Reset')
        : (isEs() ? '🔄 Nuevo Estudiante (Reiniciar)' : '🔄 New Student (Reset Stars)');
      document.getElementById('teacher-guide-body').innerHTML = isEs() ? TEACHER_GUIDE_HTML.es : TEACHER_GUIDE_HTML.en;

      try {
        const d = new Date();
        document.getElementById('cert-date-stamp').textContent =
          'DBB Capital Ventures STEM Lab • ' + d.toLocaleDateString(isEs() ? 'es-MX' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      } catch (e) {}

      applyLightsTheme();
      applyGradeLevel();
      updateBadgeUI();
      setFreezeStop(state.freezeStop, true);
      renderBitStatus();
      if (state.qubitSpinning) {
        spinQubitAgain(true);
      } else {
        const landed = state.lastQubitLanded !== undefined ? state.lastQubitLanded : 1;
        document.getElementById('qubit-status-text').textContent = isEs()
          ? ('¡Medido! ¡Cayó en ' + landed + ' cuando miramos!')
          : ('Measured! It snapped to ' + landed + ' when we peeked!');
      }
      renderEntangleStatus();
      if (!state.raceRunning) buildMazeBoards();
      setShieldMode(state.shieldManualMode);
      renderTimeStation();
      renderQuiz();

      if (!document.getElementById('modal-glossary').classList.contains('hidden')) {
        openGlossary();
      }
    }

    function toggleLanguage() {
      state.lang = isEs() ? 'en' : 'es';
      applyLanguage();
      persistState();
      playTone(isEs() ? 587.33 : 523.25, 0.1, 'triangle', isEs() ? 783.99 : 659.25);
      showToast(
        '🌎',
        isEs() ? '¡Modo Español Activado!' : 'English Mode Active!',
        isEs() ? 'Todo el laboratorio, la voz y el certificado están en español.' : 'All lab experiments, voice, and certificates are now in English.'
      );
    }

    // =====================================================
    // INIT & EVENT LISTENERS
    // =====================================================
    window.addEventListener('DOMContentLoaded', () => {
      loadSavedState();

      // Populate saved name
      const nameInput = document.getElementById('cadet-name-input');
      if (state.cadetName) {
        nameInput.value = state.cadetName;
        document.getElementById('cert-name-display').textContent = state.cadetName;
      }

      // Header buttons
      document.getElementById('btn-lang-toggle').addEventListener('click', toggleLanguage);
      document.getElementById('btn-lights-toggle').addEventListener('click', toggleLights);
      document.getElementById('btn-read-aloud').addEventListener('click', toggleReadAloud);
      document.getElementById('btn-sound-toggle').addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        const btn = document.getElementById('btn-sound-toggle');
        btn.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
        document.getElementById('sound-label').textContent = state.soundEnabled ? (isEs() ? 'Sonido' : 'SFX On') : (isEs() ? 'Silencio' : 'Muted');
        if (state.soundEnabled) playTone(523.25, 0.08, 'sine');
      });

      // Nav tabs, Mobile bottom dock & Next Station buttons
      document.querySelectorAll('.nav-tab, .mobile-nav-tab').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });
      window.addEventListener('resize', () => {
        updateBadgeUI();
        if (state.activeTab === 'time' && timeChart) renderTimeStation();
      });
      document.querySelectorAll('.next-station-btn').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.goto));
      });

      // Station 1: Freeze-O-Meter
      document.getElementById('freeze-slider').addEventListener('input', (e) => {
        setFreezeStop(Number(e.target.value));
      });
      document.querySelectorAll('.freeze-stop-btn').forEach((btn) => {
        btn.addEventListener('click', () => setFreezeStop(Number(btn.dataset.freeze)));
      });

      // Station 2: Bit, Qubit, Maze
      document.getElementById('btn-flip-bit').addEventListener('click', flipClassicalBit);
      document.getElementById('btn-measure-qubit').addEventListener('click', measureQubit);
      document.getElementById('btn-spin-qubit').addEventListener('click', spinQubitAgain);
      document.getElementById('maze-preset').addEventListener('change', (e) => {
        if (!state.raceRunning) {
          state.raceTarget = Number(e.target.value) || 9;
          buildMazeBoards();
        }
      });
      document.getElementById('btn-start-race').addEventListener('click', startMazeRace);

      // Station 3: Team Shield
      document.querySelectorAll('.grid-size-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.gridSize = Number(btn.dataset.grid) || 3;
          renderShieldGrid([], []);
          playTone(380 + state.gridSize * 45, 0.08, 'triangle');
          if (state.gridSize === 7) {
            document.getElementById('shield-live-log').textContent = isEs()
              ? '¡Súper Escudo 7×7 activado! ¡Toca el botón verde para probarlo y ganar tu Estrella!'
              : '7×7 Super Shield armed! Hit "Send Cosmic Wobble" to test it and earn your Star!';
          }
        });
      });
      document.getElementById('btn-zap-grid').addEventListener('click', zapShieldGrid);

      // Station 4: Cosmic Time Machine
      document.getElementById('btn-toggle-zeros').addEventListener('click', () => {
        state.showZeros = !state.showZeros;
        document.getElementById('zeros-drawer').classList.toggle('hidden', !state.showZeros);
        document.getElementById('btn-toggle-zeros').textContent = state.showZeros ? (isEs() ? '🙈 Ocultar Ceros' : '🙈 Hide Zeros') : (isEs() ? '👀 ¡Mostrar Todos los Ceros!' : '👀 Show All the Zeros!');
        playTone(600, 0.07, 'sine');
      });
      document.getElementById('earth-slider').addEventListener('input', (e) => {
        state.earthExp = parseFloat(e.target.value) || 0;
        renderTimeStation();
        awardBadge('time', isEs() ? '¡Pilotaste la Máquina del Tiempo Cósmica!' : 'Piloted the Multi-Earth Cosmic Time Machine!');
      });
      document.querySelectorAll('.earth-preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.earthExp = parseFloat(btn.dataset.earthExp) || 0;
          renderTimeStation();
          playTone(520, 0.08, 'sine');
          awardBadge('time', isEs() ? '¡Pilotaste la Máquina del Tiempo Cósmica!' : 'Piloted the Multi-Earth Cosmic Time Machine!');
        });
      });

      // Station 5: Quiz & Certificate
      document.getElementById('quiz-container').addEventListener('click', (e) => {
        const btn = e.target.closest('.quiz-opt-btn');
        if (!btn) return;
        const qIdx = Number(btn.dataset.q);
        const oIdx = Number(btn.dataset.o);
        state.quizAnswers[qIdx] = oIdx;
        const qList = isEs() ? QUIZ_BANK.es : QUIZ_BANK.en;
        const isRight = qList[qIdx].answer === oIdx;
        playTone(isRight ? 659.25 : 240, 0.12, isRight ? 'triangle' : 'sawtooth', isRight ? 880 : 200);
        renderQuiz();
      });

      document.getElementById('btn-reset-quiz').addEventListener('click', () => {
        state.quizAnswers = {};
        renderQuiz();
        playTone(400, 0.08, 'sine');
      });

      nameInput.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        state.cadetName = val.slice(0, 28);
        document.getElementById('cert-name-display').textContent = state.cadetName || (isEs() ? 'Futuro Explorador Cuántico' : 'Future Quantum Explorer');
        persistState();
      });

      // Upgrade listeners: Grade toggle, Glossary, Teacher Guide, Entanglement, Manual Shield, Print/Copy/Reset, Keyboard & URL Hash
      document.getElementById('btn-grade-toggle').addEventListener('click', () => {
        state.gradeLevel = state.gradeLevel === 'lower' ? 'upper' : 'lower';
        applyLightsTheme();
      applyGradeLevel();
        persistState();
        playTone(540, 0.08, 'sine');
        showToast('📚', isEs() ? (state.gradeLevel === 'upper' ? 'Modo 4.º a 6.º+ Grado' : 'Modo 2.º a 3.º Grado') : (state.gradeLevel === 'upper' ? 'Grades 4–6+ Mode' : 'Grades 2–3 Mode'), isEs() ? '¡Nivel de lectura actualizado!' : 'Adjusted lab reading level!');
      });

      document.getElementById('btn-open-glossary').addEventListener('click', () => openGlossary());
      document.getElementById('btn-footer-glossary').addEventListener('click', () => openGlossary());
      document.getElementById('btn-close-glossary').addEventListener('click', () => {
        document.getElementById('modal-glossary').classList.add('hidden');
      });
      document.getElementById('modal-glossary').addEventListener('click', (e) => {
        if (e.target.id === 'modal-glossary') document.getElementById('modal-glossary').classList.add('hidden');
        const speakBtn = e.target.closest('.vocab-speak-btn');
        if (speakBtn) {
          const vList = isEs() ? VOCAB_ENTRIES.es : VOCAB_ENTRIES.en;
          const entry = vList.find((v) => v.key === speakBtn.dataset.speakWord);
          if (entry && 'speechSynthesis' in window) {
            try {
              window.speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(entry.speak);
              u.lang = isEs() ? 'es-MX' : 'en-US';
              window.speechSynthesis.speak(u);
            } catch (err) {}
          }
        }
      });

      document.body.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-vocab]');
        if (chip) openGlossary(chip.getAttribute('data-vocab'));
      });

      document.getElementById('btn-footer-teacher').addEventListener('click', () => {
        document.getElementById('modal-teacher').classList.remove('hidden');
        playTone(523.25, 0.08, 'sine');
      });
      document.getElementById('btn-close-teacher').addEventListener('click', () => {
        document.getElementById('modal-teacher').classList.add('hidden');
      });
      document.getElementById('modal-teacher').addEventListener('click', (e) => {
        if (e.target.id === 'modal-teacher') document.getElementById('modal-teacher').classList.add('hidden');
      });

      // Entanglement Twin Controls
      document.getElementById('btn-toggle-entangle-link').addEventListener('click', () => {
        state.entangledLinked = !state.entangledLinked;
        state.twinRolls = 0;
        state.twinMatches = 0;
        renderEntangleStatus();
        playTone(state.entangledLinked ? 660 : 330, 0.08, 'sine');
      });
      document.getElementById('btn-roll-twins').addEventListener('click', rollEntangledTwins);

      // Manual vs Auto Shield Controls
      document.getElementById('btn-mode-auto').addEventListener('click', () => setShieldMode(false));
      document.getElementById('btn-mode-manual').addEventListener('click', () => setShieldMode(true));
      document.getElementById('qubit-grid-stage').addEventListener('click', (e) => {
        const wobBtn = e.target.closest('[data-wobble-idx]');
        if (!wobBtn || !state.shieldManualMode) return;
        const idx = Number(wobBtn.dataset.wobbleIdx);
        state.activeWobbles = state.activeWobbles.filter((w) => w !== idx);
        playTone(740, 0.07, 'triangle', 987.77);
        renderShieldGrid(state.activeWobbles, [idx]);
        if (state.activeWobbles.length === 0) {
          if (state.manualCountdownTimer) {
            clearInterval(state.manualCountdownTimer);
            state.manualCountdownTimer = null;
          }
          document.getElementById('shield-live-log').textContent = isEs()
            ? '🎉 ¡Grandes reflejos! Reparaste todos a tiempo—¡Willow hace eso miles de veces por segundo!'
            : '🎉 Awesome reflexes! You fixed every wobble in time—Willow does that thousands of times per second!';
          if (state.gridSize === 7) {
            awardBadge('shield', isEs() ? '¡Superaste el Reto 7×7 del Escudo de Willow!' : 'Beat the 7×7 Wobble Challenge & Tested Willow’s Shield!');
          }
        }
      });

      // Print Certificate, Copy Score Card & Two-Tap Classroom Reset
      document.getElementById('btn-print-cert').addEventListener('click', () => {
        try {
          window.print();
        } catch (e) {
          showToast('🖨️', 'Print Ready', 'Use your browser Print menu (Ctrl+P / Cmd+P) to print your badge!');
        }
      });
      document.getElementById('btn-copy-score').addEventListener('click', copyScoreCard);

      const resetStarsBtn = document.getElementById('btn-reset-all-stars');
      resetStarsBtn.addEventListener('click', () => {
        if (!state.resetArmed) {
          state.resetArmed = true;
          resetStarsBtn.textContent = isEs() ? '⚠️ Toca Otra Vez para Confirmar' : '⚠️ Tap Again to Confirm Reset';
          setTimeout(() => {
            state.resetArmed = false;
            resetStarsBtn.textContent = isEs() ? '🔄 Nuevo Estudiante (Reiniciar)' : '🔄 New Student (Reset Stars)';
          }, 3200);
          return;
        }
        state.resetArmed = false;
        state.badges = { meet: false, maze: false, shield: false, time: false, quiz: false };
        state.quizAnswers = {};
        state.cadetName = '';
        nameInput.value = '';
        document.getElementById('cert-name-display').textContent = isEs() ? 'Futuro Explorador Cuántico' : 'Future Quantum Explorer';
        resetStarsBtn.textContent = isEs() ? '🔄 Nuevo Estudiante (Reiniciar)' : '🔄 New Student (Reset Stars)';
        persistState();
        updateBadgeUI();
        renderQuiz();
        showToast('🔄', isEs() ? '¡Laboratorio Reiniciado!' : 'Lab Reset for Next Student!', isEs() ? 'Las 5 Estrellas Cuánticas están listas para ganarse de nuevo.' : 'All 5 Quantum Stars are ready to earn again.');
      });

      // Keyboard Shortcuts (1-5 stations & Escape closes modals)
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          document.getElementById('modal-glossary').classList.add('hidden');
          document.getElementById('modal-teacher').classList.add('hidden');
          return;
        }
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (e.key === 'l' || e.key === 'L') { toggleLights(); return; }
        if (e.key === 'e' || e.key === 'E') { toggleLanguage(); return; }
        const map = { '1': 'meet', '2': 'maze', '3': 'shield', '4': 'time', '5': 'quiz' };
        if (map[e.key]) switchTab(map[e.key]);
      });

      try {
        const params = new URLSearchParams(window.location.search || '');
        if (params.get('lang') === 'es') state.lang = 'es';
        else if (params.get('lang') === 'en') state.lang = 'en';
      } catch (e) {}

      initAtomMicroscope();
      applyLanguage();

      const initHash = (window.location.hash || '').replace('#', '');
      if (['meet', 'maze', 'shield', 'time', 'quiz'].includes(initHash)) {
        switchTab(initHash);
      }
    });

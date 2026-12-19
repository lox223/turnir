/* Echo challenges, records, ore and ticket tiers are all verified by the server. */
window.createMineEcho = (sounds, telegram, service) => {
  'use strict';
  const $ = id => document.getElementById(id);
  const mine=$('tab-mine'),room=$('echo-room'),start=$('echo-play'),board=$('echo-pads'),track=$('echo-track'),pads=[];
  const text=(ru,en)=>document.documentElement.lang==='en'?en:ru;
  const colors=['#52dfff','#6caaff','#9977ff','#f486fe','#ffad54','#ff738d','#6ce9ad','#4fe6dc','#f9d55c'];
  const palettes=[colors,['#93ffe5','#66fcff','#64bdff','#8d99ff','#db8aff','#f8b5ff','#bde9ff','#80b3ff','#6de9c1'],['#ffd969','#ffa938','#ff7a47','#ff9ea0','#ffe599','#ff8a28','#ff5e65','#ffc352','#fff1ac']];
  // Each position keeps its own cut when the player changes the color palette.
  const cuts = [
    [[42,4],[62,29],[56,56],[42,68],[28,56],[22,29]],
    [[22,14],[62,14],[74,30],[42,66],[10,30]],
    [[42,6],[67,20],[67,50],[42,65],[17,50],[17,20]],
    [[42,4],[72,36],[42,68],[12,36]],
    [[42,4],[50,24],[72,19],[60,37],[72,54],[51,50],[42,68],[33,50],[12,54],[24,37],[12,19],[34,24]],
    [[42,23],[55,12],[68,16],[74,31],[66,44],[42,64],[18,44],[10,31],[16,16],[29,12]],
    [[25,10],[59,10],[67,19],[67,53],[59,62],[25,62],[17,53],[17,19]],
    [[42,4],[64,32],[66,45],[57,60],[42,66],[27,60],[18,45],[20,32]],
    [[42,4],[73,27],[61,62],[23,62],[11,27]]
  ];
  function jewel(index) {
    const rim = cuts[index];
    const inset = rim.map(([x,y]) => [42 + (x-42)*.58, 33 + (y-36)*.56]);
    const faces = rim.map((point,i) => {
      const j = (i+1) % rim.length;
      const brightness = (68 - point[1] - point[0]*.63) / 88;
      const pigment = brightness > 0 ? '#fff' : '#09113b';
      const edge = Math.min(.86, .16 + Math.abs(brightness));
      return `<path d="M${point} L${rim[j]} ${inset[j]}Z" fill="${pigment}" opacity="${edge}"/>
        <path d="M${point} L${inset[j]} ${inset[i]}Z" fill="${pigment}" opacity="${edge*.43}"/>`;
    }).join('');
    return `<svg viewBox="0 0 84 80" aria-hidden="true">
      <ellipse cx="42" cy="71" rx="23" ry="3" fill="currentColor" opacity=".19"/>
      <polygon points="${rim.join(' ')}" fill="currentColor" stroke="#081523" stroke-width="4" stroke-linejoin="round"/>
      ${faces}
      <polygon points="${inset.join(' ')}" fill="#fff" fill-opacity=".08" stroke="white" stroke-opacity=".35" stroke-width=".8"/>
      <path d="M${rim[0]} L${inset[0]} ${inset[1]}" stroke="white" stroke-width="1.25" fill="none" opacity=".78"/>
      <path d="M31 19l1.5 5.5L38 26l-5.5 1.5L31 33l-1.5-5.5L24 26l5.5-1.5Z" fill="white" opacity=".9"/>
    </svg>`;
  }
  colors.forEach((color, i) => {
    const pad = document.createElement('button');
    pad.type = 'button';
    pad.style.setProperty('--ore', color);
    pad.innerHTML = jewel(i) + '<span>' + (i+1) + '</span>';
    pad.addEventListener('click', () => guess(i));
    board.append(pad);
    pads.push(pad);
  });
  let active = false;
  let phase = 'ready';
  let pattern = [], expected = [], answer = [];
  let score = 0, best = 0, earned = 0, oreToday = 0, oreLimit = 100;
  let mode = 'loading', token = null, retryRequest = null;
  let timer, flashTimer, step = 0, replayUsed = false;
  let feedback = '', pickedWrong = false, practice = false;
  let issuedAt = 0, pauseRequested = false, resumeInput = false;
  const skinKey = 'yooskins.mine.echo.theme.v2.' + (telegram?.initDataUnsafe?.user?.id || 'guest');
  let skin = 0;
  try {
    const saved = Number(localStorage.getItem(skinKey));
    if ([0, 1, 2].includes(saved)) skin = saved;
  } catch (_) {}
  const themeButtons = [...$('echo-themes').querySelectorAll('button')];
  const unlocks = [0, 5, 8];
  const allowed = () => window.YooSponsor?.allowed !== false;
  const visible = () => active && allowed() && !document.hidden;
  const rule = () => (score === 10 ? 9 : score) % 3;
  const mirror = index => index + 2 - 2 * (index % 3);
  // Reversing the sequence and reflecting a column are both their own inverse.
  function transform(notes) {
    if (rule() === 1) return [...notes].reverse();
    if (rule() === 2) return notes.map(mirror);
    return [...notes];
  }

  function updateTheme() {
    const names = [text('Классика','Classic'), text('Север','Aurora'), text('Магма','Magma')];
    const current = best >= unlocks[skin] ? skin : 0;
    themeButtons.forEach((button, i) => {
      const locked = best < unlocks[i];
      button.disabled = locked || !['ready', 'end'].includes(phase);
      button.setAttribute('aria-pressed', String(current === i));
      button.textContent = names[i] + (locked ? ' · ' + unlocks[i] : '');
    });
    pads.forEach((pad,i) => pad.style.setProperty('--ore', palettes[current][i]));
  }
  themeButtons.forEach((button, index) => {
    button.onclick = () => {
      if (button.disabled) return;
      skin = index;
      try { localStorage.setItem(skinKey, String(skin)); } catch (_) {}
      updateTheme();
    };
  });

  function sync() {
    const data = service?.echoState();
    if (data) {
      mode = data.status;
      best = Math.max(best, data.best || 0);
      earned = data.earned || 0;
      oreToday = data.ore_today || 0;
      oreLimit = data.ore_limit || 100;
    }
    if (active) draw();
  }
  document.addEventListener('mine-state', sync);

  function clearLights() {
    clearTimeout(flashTimer);
    pads.forEach(pad => pad.classList.remove('lit', 'wrong', 'expected'));
  }
  function progress() {
    const length = phase === 'win' ? score + 2 : pattern.length || 3;
    const count = phase === 'win' ? length : phase === 'show' ? step : answer.length;
    $('echo-count').textContent = count + ' / ' + length;
    track.replaceChildren(...Array.from({length}, (_,i) => {
      const segment = document.createElement('i');
      if (i < count) segment.className = phase === 'show' ? 'heard' : 'filled';
      if (pickedWrong && i === count - 1) segment.className = 'missed';
      return segment;
    }));
  }
  function draw() {
    const rules = [
      [text('По порядку','In order'), text('Повтори мелодию с первой ноты.','Repeat from the first note.'), 'M4 16h23m-8-8 8 8-8 8M4 9v14'],
      [text('С конца','Reverse order'), text('Начни с последней ноты и иди к первой.','Play from the last note to the first.'), 'M28 16H5m8-8-8 8 8 8M28 9v14'],
      [text('Зеркало','Mirror'), text('В каждом ряду меняй левый и правый местами.','Swap left and right in each row. Keep the order.'), 'M16 3v26M12 16H2l5-5m-5 5 5 5m13-5h10l-5-5m5 5-5 5']
    ];
    const currentRule = phase === 'win' ? (score - 1) % 3 : rule();
    const [title, hint, glyph] = rules[currentRule];
    const prompts = {
      ready: text('Запомни 3 ноты','Remember 3 notes'),
      show: text('Слушай и запоминай','Watch and listen'),
      turn: text('Твой ход','Your turn'),
      saving: text('Проверяем…','Checking…'),
      retry: text('Нужен повтор запроса','Retry needed'),
      paused: text('Пауза','Paused'),
      win: text('Верно!','Correct!'),
      end: score === 10 ? text('Все 10 раундов пройдены!','All 10 rounds complete!') :
        pickedWrong ? text('Ошибка на ноте ','Missed note ')+answer.length : text('Серия завершена','Streak over')
    };
    room.dataset.phase = phase;
    room.dataset.echoRule = String(currentRule);
    $('echo-rule').textContent = title;
    $('echo-hint').textContent = hint;
    $('echo-glyph').setAttribute('d', glyph);
    $('echo-round-label').textContent = text('Раунд','Round');
    $('echo-best-label').textContent = text('Рекорд','Best');
    $('echo-themes-title').textContent = text('Цвет кристаллов','Crystal colors');
    $('echo-streak-label').textContent = text('Серия','Streak');
    $('echo-round').textContent = Math.min(10, score + (phase === 'win' ? 0 : 1));
    $('echo-status').textContent = prompts[phase];
    $('echo-score').textContent = score;
    $('echo-best').textContent = best;
    $('echo-earned').textContent = earned + ' / 3';
    $('echo-early').classList.toggle('paid', earned >= 1);
    $('echo-late').classList.toggle('paid', earned >= 3);
    $('echo-early').textContent = (earned >= 1 ? '✓ ' : '') + text('2 раунда · +1','2 rounds · +1');
    $('echo-late').textContent = (earned >= 3 ? '✓ ' : '') + text('4 раунда · +2','4 rounds · +2');
    const training = token ? practice : mode === 'practice';
    $('echo-info').textContent = feedback || (training && earned < 3 ?
      text('Тренировка · для билетов вступи в розыгрыш','Practice · join the giveaway to earn tickets') :
      text('Руда за день · ','Ore today · ') + oreToday + ' / ' + oreLimit);
    const buttons = {
      ready: text('Начать игру','Play'),
      show: text('Запоминай…','Listen…'),
      saving: text('Подожди…','Please wait…'),
      win: text('Следующий раунд…','Next round…'),
      turn: replayUsed ? text('Повтор использован','Replay used') : text('Повторить мелодию · 1 раз за игру','Replay melody · once per game'),
      paused: text('Продолжить раунд','Resume round'),
      retry: text('Повторить запрос','Retry request'),
      end: text('Сыграть ещё','Play again')
    };
    start.textContent = buttons[phase];
    start.disabled = !visible() || ['show','win','saving'].includes(phase) || (phase === 'turn' && replayUsed);
    board.setAttribute('aria-label', text('Кристаллы','Crystals'));
    pads.forEach((pad,i) => {
      pad.disabled = !visible() || phase !== 'turn';
      pad.setAttribute('aria-label', text('Кристалл ','Crystal ') + (i+1));
    });
    updateTheme();
    progress();
  }

  function sound(index, short = false) {
    if (visible()) {
      try { sounds?.echoNote?.(index, short); } catch (_) {}
    }
  }
  function light(index, playback) {
    clearLights();
    pads[index].classList.add('lit');
    flashTimer = setTimeout(clearLights, playback ? 385 : 180);
    sound(index, !playback);
  }
  function fitBoard() {
    if (!room.getBoundingClientRect || !visible()) return;
    const top = room.getBoundingClientRect().top;
    const bottom = start.getBoundingClientRect().bottom;
    const viewport = window.visualViewport?.height || window.innerHeight;
    if (top < 0 || bottom > viewport - 8) {
      const space = Math.max(8, (viewport - (bottom-top)) / 2);
      window.scrollBy({top:top - space, behavior:'instant'});
    }
  }
  function playback() {
    clearTimeout(timer);
    clearLights();
    if (!visible()) { phase = 'paused'; draw(); return; }
    feedback = '';
    pickedWrong = false;
    answer = [];
    step = 0;
    phase = 'show';
    draw();
    fitBoard();
    const play = () => {
      if (!visible() || phase !== 'show') return;
      if (step === pattern.length) {
        clearLights();
        phase = 'turn';
        draw();
        return;
      }
      light(pattern[step++], true);
      progress();
      timer = setTimeout(play, Math.max(545, 710 - score * 17));
    };
    timer = setTimeout(play, 680);
  }

  function pause() {
    clearTimeout(timer);
    if (phase === 'saving') pauseRequested = true;
    if (['win','turn','show'].includes(phase)) {
      resumeInput = phase === 'turn';
      clearLights();
      phase = 'paused';
      feedback = resumeInput ? text('Продолжи с ноты ', 'Continue at note ') + (answer.length + 1) :
        text('Послушай эту мелодию с начала.','Listen to this melody from the start.');
    }
    draw();
  }
  function finish(message) {
    clearTimeout(timer);
    token = retryRequest = null;
    phase = 'end';
    feedback = message;
    draw();
  }
  function expired() {
    return token && Date.now() - issuedAt >= 600000;
  }
  function expire() {
    finish(text('Время раунда истекло. Начни новую игру.','This round expired. Start a new game.'));
  }
  function revealMistake() {
    clearLights();
    const wrong = answer[answer.length-1];
    const right = expected[answer.length-1];
    pads[wrong].classList.add('wrong');
    pads[right].classList.add('expected');
    finish(text('Нажато ', 'Tapped ') + (wrong+1) + text(' · нужно было ', ' · expected ') + (right+1));
  }
  async function submit(payload) {
    phase = 'saving';
    feedback = '';
    retryRequest = null;
    pauseRequested = false;
    resumeInput = false;
    draw();
    let data;
    try {
      data = await service.echoCall(payload);
      if (!data || !['playing','ended'].includes(data.status)) throw Error('Missing receipt');
      if (data.status === 'playing' &&
          (!data.token || !Array.isArray(data.notes) || data.notes.length < 3 || data.notes.length > 12 ||
           !data.notes.every(n => Number.isInteger(n) && n >= 0 && n < 9))) throw Error('Invalid phrase');
    } catch (error) {
      if (error.status === 401) return finish(text('Открой игру заново из Telegram.','Reopen the game from Telegram.'));
      if (error.status === 403) return finish(text('Проверь доступ к игре через бота.','Check access through the bot.'));
      if (error.definitive) {
        if (pickedWrong) return revealMistake();
        return finish(text('Раунд больше недоступен. Начни новую игру.','This round is no longer available. Start again.'));
      }
      phase = 'retry';
      retryRequest = payload;
      feedback = error.status === 429 ? text('Подожди немного и повтори запрос.','Wait a moment and retry.') :
        text('Нет подтверждения. Повтори запрос.','No confirmation received. Retry.');
      draw();
      return;
    }
    earned = data.earned ?? earned;
    best = Math.max(best, data.best || 0);
    oreToday = data.ore_today ?? oreToday;
    oreLimit = data.ore_limit ?? oreLimit;
    practice = Boolean(data.practice);
    mode = earned >= 3 ? 'claimed' : practice ? 'practice' : 'available';
    if (data.granted > 0) document.dispatchEvent(new CustomEvent('mine-complete'));
    if (data.status === 'ended' && !data.completed) {
      if (pickedWrong) return revealMistake();
      return finish(text('Раунд завершён. Начни ещё раз.','Round ended. Try again.'));
    }
    const gains = [];
    if (data.granted) gains.push('+' + data.granted + ' 🎟');
    if (data.ore) gains.push('+' + data.ore + text(' руда', ' ore'));
    feedback = gains.join(' · ');
    if (visible() && !pauseRequested && !data.replayed && payload.action === 'echo_round') {
      try {
        sounds?.echoSuccess?.(data.completed, data.granted > 0);
        telegram?.HapticFeedback?.notificationOccurred?.('success');
      } catch (_) {}
    }
    if (data.completed) {
      score = 10;
      return finish([text('Идеальная серия','Perfect streak'),feedback].filter(Boolean).join(' · '));
    }
    clearLights();
    score = data.notes.length - 3;
    token = data.token;
    issuedAt = Date.now();
    pattern = data.notes;
    expected = transform(pattern);
    answer = [];
    pickedWrong = false;
    if (pauseRequested || !visible()) {
      phase = 'paused';
      draw();
    } else if (score) {
      phase = 'win';
      draw();
      timer = setTimeout(playback, 1000);
    } else {
      playback();
    }
  }
  function guess(index) {
    if (!visible() || phase !== 'turn' || pads[index].disabled) return;
    if (expired()) return expire();
    pickedWrong = index !== expected[answer.length];
    answer.push(index);
    if (pickedWrong) {
      clearLights();
      pads[index].classList.add('wrong');
      sound(-1);
    } else light(index, false);
    try { telegram?.HapticFeedback?.impactOccurred?.(pickedWrong ? 'medium' : 'light'); } catch (_) {}
    if (pickedWrong || answer.length === pattern.length) {
      // The server expects the original order and a full phrase even after an early miss.
      const full = answer.concat(expected.slice(answer.length));
      submit({action:'echo_round', token, answer:transform(full)});
    } else progress();
  }
  start.onclick = () => {
    if (!visible() || start.disabled) return;
    try { sounds?.unlock?.(); } catch (_) {}
    if (retryRequest) return submit(retryRequest);
    if (phase === 'turn' || phase === 'paused') {
      if (expired()) return expire();
      if (phase === 'paused' && resumeInput) {
        resumeInput = false;
        feedback = '';
        phase = 'turn';
        draw();
        fitBoard();
        return;
      }
      if (phase === 'turn') replayUsed = true;
      return playback();
    }
    if (!['ready','end'].includes(phase)) return;
    clearLights();
    score = step = 0;
    pattern = [];
    expected = [];
    answer = [];
    pickedWrong = replayUsed = false;
    submit({action:'echo_start'});
  };
  function select(echo) {
    if (active === echo) return;
    active = echo;
    mine.classList.toggle('echo-mode', active);
    if (active) {
      sync();
      if (window.requestAnimationFrame) window.requestAnimationFrame(fitBoard);
    }
    else pause();
  }
  document.addEventListener('visibilitychange', () => {
    if (!active) return;
    if (document.hidden) pause();
    else draw();
  });
  document.addEventListener('sponsor-access', event => {
    if (!active) return;
    if (!event.detail.allowed) pause();
    else draw();
  });
  new MutationObserver(() => { if (active) draw(); })
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  return {leave:()=>select(false), enter:()=>select(true)};
};

/* A local memory game. No daily dig requests or rewards. */
window.createMineEcho = (sounds, telegram) => {
  'use strict';
  const $ = id => document.getElementById(id);
  const mine = $('tab-mine'), room = $('echo-room'), start = $('echo-play');
  const board = $('echo-pads'), track = $('echo-track'), pads = [];
  const text = (ru,en) => document.documentElement.lang === 'en' ? en : ru;
  const key = 'yooskins.mine.echo.best.v1.' + (telegram?.initDataUnsafe?.user?.id || 'guest');
  let active = false, phase = 'ready', pattern = [], cursor = 0, score = 0, best = 0;
  let timer, flashTimer;
  try { best = Math.max(0,parseInt(localStorage.getItem(key),10)||0); } catch {}
  const colors = ['#52dfff','#6caaff','#9977ff','#f486fe','#ffad54','#ff738d','#6ce9ad','#4fe6dc','#f9d55c'];
  const gem = `<svg viewBox="0 0 84 80" aria-hidden="true">
    <ellipse cx="42" cy="68" rx="29" ry="7" fill="#030b16"/>
    <path d="M10 60 17 52 65 51 75 60 70 69 57 73 25 72 14 68Z" fill="#213954" stroke="#071728" stroke-width="2"/>
    <path d="M10 60 22 55 42 57 64 54 75 60 62 65 31 66Z" fill="#52738b"/>
    <g fill="currentColor" stroke="#071729" stroke-width="2.4" stroke-linejoin="round">
      <path d="M14 41 18 29 30 35 41 59 25 63ZM49 61 57 36 70 29 72 45 61 62Z"/>
      <path d="M24 28 42 5 58 22 56 54 43 66 29 59Z"/>
    </g>
    <path d="M25 28 42 7 31 32 30 58Z M17 40 19 32 24 40 24 54Z M59 37 69 32 64 41 58 52Z" fill="#fff" opacity=".8"/>
    <path d="M31 32 42 7 47 28 43 64 30 57Z" fill="#fff" opacity=".27"/>
    <path d="M42 7 57 23 47 28Z" fill="#fff" opacity=".55"/>
    <path d="M47 28 57 23 55 54 43 64Z M65 41 71 42 60 60 54 60Z M24 40 28 37 32 60 25 61Z" fill="#100c4d" opacity=".48"/>
    <path d="M31 32 47 28 43 63Z" fill="currentColor" opacity=".7"/>
    <path d="M26 27 31 32 47 28 57 23 M42 7 31 32" stroke="#fff" stroke-width="1.4" opacity=".75" fill="none"/>
    <path d="M30 22 32 29 39 31 32 33 30 41 28 33 22 31 28 29Z" fill="#fff"/>
  </svg>`;
  colors.forEach((color,i) => {
    const pad = document.createElement('button');
    pad.type = 'button';
    pad.style.setProperty('--ore',color);
    pad.innerHTML = gem + '<span>'+(i+1)+'</span>';
    pad.addEventListener('click',()=>guess(i));
    board.append(pad);
    pads.push(pad);
  });
  function clearLights() {
    clearTimeout(flashTimer);
    pads.forEach(b=>b.classList.remove('lit','wrong'));
  }
  function stop() {
    clearTimeout(timer);
    clearLights();
    phase = 'ready'; cursor = score = 0; pattern = [];
  }
  function draw() {
    const playing = phase==='show' || phase==='turn' || phase==='win';
    const hints = {
      ready:text('Повтори мелодию','Repeat the melody'),
      show:text('Запоминай','Watch closely'),
      turn:text('Твой ход','Your turn'),
      win:text('Верно!','Perfect!'),
      end:text('Серия завершена','Streak over')
    };
    $('echo-status').textContent = hints[phase];
    $('echo-score').textContent = score;
    $('echo-best').textContent = best;
    start.textContent = playing ? text('Начать заново','Restart') :
      phase==='end' ? text('Ещё раз','Play again') : text('Начать игру','Play');
    room.dataset.phase = phase;
    track.replaceChildren(...Array.from({length:pattern.length||3},(_,i)=>{
      const dot = document.createElement('i');
      if(i<cursor) dot.className='filled';
      return dot;
    }));
    pads.forEach((pad,i)=>{
      pad.disabled = phase!=='turn';
      pad.setAttribute('aria-label', text('Кристалл ','Crystal ')+(i+1));
    });
  }
  function light(index,wrong=false) {
    clearLights();
    pads[index].classList.add(wrong?'wrong':'lit');
    flashTimer=setTimeout(clearLights,phase==='show'?375:240);
    try { sounds?.echoNote?.(wrong ? -1 : index); } catch {}
  }
  function next() {
    if(!active) return;
    // These random notes exist only in practice and never select daily dig results.
    let index = Math.floor(Math.random()*9);
    if(pattern.at(-1)===index) index=(index+1+Math.floor(Math.random()*8))%9;
    pattern.push(index);
    phase='show'; cursor=0; draw();
    let step=0;
    const play=()=>{
      if(!active || phase!=='show') return;
      if(step===pattern.length) { phase='turn'; draw(); return; }
      light(pattern[step++]);
      timer=setTimeout(play,Math.max(490,700-score*30));
    };
    timer=setTimeout(play,440);
  }
  function guess(i) {
    if(!active || phase!=='turn') return;
    const ok = pattern[cursor]===i;
    light(i,!ok);
    if(!ok) {
      phase='end';
      pads[pattern[cursor]].classList.add('lit');
      clearTimeout(flashTimer);
      flashTimer=setTimeout(clearLights,1250);
    } else if(++cursor===pattern.length) {
      score++;
      phase='win';
      if(score>best) {
        best=score;
        try { localStorage.setItem(key,String(best)); } catch {}
      }
      timer=setTimeout(next,860);
    }
    draw();
    try { telegram?.HapticFeedback?.impactOccurred?.(ok?'light':'medium'); } catch {}
  }
  start.onclick=()=>{
    if(!active || window.YooSponsor?.allowed===false) return;
    try { sounds?.unlock?.(); } catch {}
    stop();
    const first=Math.floor(Math.random()*9);
    pattern=[first,(first+1+Math.floor(Math.random()*8))%9];
    const rect=room.getBoundingClientRect();
    if(rect.top<0 || rect.bottom>innerHeight) room.scrollIntoView({block:'center',behavior:'instant'});
    next();
  };
  function select(echo) {
    if(active===echo || (echo && $('mine-board').getAttribute('aria-busy')==='true')) return;
    stop();
    active=echo;
    mine.classList.toggle('echo-mode',echo);
    $('mine-shift').hidden=echo;
    room.hidden=!echo;
    $('mine-daily').setAttribute('aria-pressed',String(!echo));
    $('mine-echo').setAttribute('aria-pressed',String(echo));
    if(active) draw();
  }
  $('mine-daily').onclick=()=>select(false);
  $('mine-echo').onclick=()=>select(true);
  document.addEventListener('visibilitychange',()=>{
    if(active && document.hidden) {stop();draw();}
  });
  document.addEventListener('sponsor-access',e=>{ if(!e.detail.allowed) select(false); });
  new MutationObserver(()=>{if(active) draw();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  return {leave:()=>select(false)};
};

/* Echo challenges, records, ore and ticket tiers are all verified by the server. */
window.createMineEcho = (sounds, telegram, service) => {
  'use strict';
  const $ = id => document.getElementById(id);
  const mine=$('tab-mine'),room=$('echo-room'),start=$('echo-play'),board=$('echo-pads'),track=$('echo-track'),pads=[];
  const text=(ru,en)=>document.documentElement.lang==='en'?en:ru;
  const colors=['#52dfff','#6caaff','#9977ff','#f486fe','#ffad54','#ff738d','#6ce9ad','#4fe6dc','#f9d55c'];
  const palettes=[colors,['#93ffe5','#66fcff','#64bdff','#8d99ff','#db8aff','#f8b5ff','#bde9ff','#80b3ff','#6de9c1'],['#ffd969','#ffa938','#ff7a47','#ff9ea0','#ffe599','#ff8a28','#ff5e65','#ffc352','#fff1ac']];
  const gem=`<svg viewBox="0 0 84 80" aria-hidden="true"><ellipse cx="42" cy="68" rx="29" ry="7" fill="#030b16"/><path d="M10 60 17 52 65 51 75 60 70 69 57 73 25 72 14 68Z" fill="#213954" stroke="#071728" stroke-width="2"/><g fill="currentColor" stroke="#071729" stroke-width="2.4" stroke-linejoin="round"><path d="M14 41 18 29 30 35 41 59 25 63ZM49 61 57 36 70 29 72 45 61 62Z"/><path d="M24 28 42 5 58 22 56 54 43 66 29 59Z"/></g><path d="M25 28 42 7 31 32 30 58Z M17 40 19 32 24 40 24 54Z M59 37 69 32 64 41 58 52Z" fill="#fff" opacity=".8"/><path d="M31 32 42 7 47 28 43 64 30 57Z" fill="#fff" opacity=".27"/><path d="M42 7 57 23 47 28Z" fill="#fff" opacity=".55"/><path d="M47 28 57 23 55 54 43 64Z M65 41 71 42 60 60 54 60Z M24 40 28 37 32 60 25 61Z" fill="#100c4d" opacity=".48"/><path d="M26 27 31 32 47 28 57 23 M42 7 31 32" stroke="#fff" fill="none" opacity=".75"/></svg>`;
  colors.forEach((color,i)=>{const p=document.createElement('button');p.type='button';p.style.setProperty('--ore',color);p.innerHTML=gem+'<span>'+(i+1)+'</span>';p.addEventListener('click',()=>guess(i));board.append(p);pads.push(p);});
  let active=false,phase='ready',pattern=[],cursor=0,score=0,best=0,earned=0,mode='loading',oreToday=0,oreLimit=100;
  let run=0,token=null,answer=[],retryRequest=null,flash='',timer,flashTimer,skin=0;
  const skinKey='yooskins.mine.echo.theme.v2.'+(telegram?.initDataUnsafe?.user?.id||'guest');
  try{const n=Number(localStorage.getItem(skinKey));if([0,1,2].includes(n))skin=n;}catch(_){}
  const themeButtons=[...$('echo-themes').querySelectorAll('button')];
  function updateTheme(){
    const names=[text('Классика','Classic'),text('Север','Aurora'),text('Магма','Magma')];
    if(best<[0,5,8][skin])skin=0;
    themeButtons.forEach((b,i)=>{b.disabled=best<[0,5,8][i];b.setAttribute('aria-pressed',String(i===skin));b.textContent=names[i]+(b.disabled?' · '+[0,5,8][i]:'');});
    pads.forEach((b,i)=>b.style.setProperty('--ore',palettes[skin][i]));
  }
  themeButtons.forEach((b,i)=>b.onclick=()=>{if(best<[0,5,8][i])return;skin=i;try{localStorage.setItem(skinKey,String(i));}catch(_){}updateTheme();});
  function rewards(){
    $('echo-early').classList.toggle('paid',earned>=1);$('echo-late').classList.toggle('paid',earned>=3);
    $('echo-early').textContent=(earned>=1?'✓ ':'')+text('2 раунда · +1','2 rounds · +1');
    $('echo-late').textContent=(earned>=3?'✓ ':'')+text('4 раунда · +2','4 rounds · +2');$('echo-earned').textContent=earned+' / 3';
    $('echo-info').textContent=flash||text('До 3 билетов в день. После них — руда и рекорды. Руда сегодня: ','Up to 3 tickets daily. Then ore and records. Ore today: ')+oreToday+'/'+oreLimit;
    updateTheme();
  }
  function sync(){
    const data=service?.echoState();if(!data)return;
    earned=data.earned||0;mode=data.status||'practice';best=data.best||0;oreToday=data.ore_today||0;oreLimit=data.ore_limit||100;
    if(active)draw();
  }
  document.addEventListener('mine-state',sync);
  function clearLights(){clearTimeout(flashTimer);pads.forEach(b=>b.classList.remove('lit','wrong'));}
  function stop(){run++;token=null;flash='';retryRequest=null;clearTimeout(timer);clearLights();phase='ready';cursor=score=0;pattern=[];}
  function draw(){
    const hints={saving:text('Проверяем…','Checking…'),retry:text('Нет связи','Offline'),ready:text('Повтори мелодию','Repeat the melody'),show:text('Запоминай','Watch closely'),turn:text('Твой ход','Your turn'),win:text('Верно!','Perfect!'),end:text('Серия завершена','Streak over')};
    const rule=score%3===1?text('С конца','Reverse order'):score%3===2?text('Зеркало ↔','Mirror ↔'):text('По порядку','In order');
    room.dataset.echoRule=String(score%3);
    $('echo-status').textContent=['show','turn'].includes(phase)?hints[phase]+' · '+rule:hints[phase];$('echo-score').textContent=score;$('echo-best').textContent=best;room.dataset.phase=phase;
    start.textContent=phase==='retry'?text('Повторить запрос','Retry request'):phase==='end'?text('Ещё раз','Play again'):['show','turn','win'].includes(phase)?text('Начать заново','Restart'):text('Начать игру','Play');
    start.disabled=phase==='saving'||mode==='loading';rewards();
    if(phase==='show'||phase==='turn')$('echo-info').textContent=[
      text('Повтори ноты в том же порядке.','Repeat the notes in order.'),
      text('Сначала последняя нота, затем двигайся к первой.','Start with the last note and work back to the first.'),
      text('Сохрани порядок. Для каждой ноты нажми отражение в том же ряду.','Keep the order. Tap each note’s mirror image in the same row.')
    ][score%3];
    track.replaceChildren(...Array.from({length:pattern.length||3},(_,i)=>{const el=document.createElement('i');if(i<cursor)el.className='filled';return el;}));
    pads.forEach((p,i)=>{p.disabled=phase!=='turn';p.setAttribute('aria-label',text('Кристалл ','Crystal ')+(i+1));});
  }
  async function submit(payload){
    const revision=run;phase='saving';retryRequest=null;draw();
    let data;
    try{data=await service.echoCall(payload);if(!data)throw Error();}
    catch(e){if(run!==revision)return;phase=e.definitive?'end':'retry';if(!e.definitive)retryRequest=payload;flash=e.definitive?text('Проверь подписку и начни заново.','Check your subscription and start again.'):text('Ответ не подтверждён. Повтори запрос.','No confirmation. Retry the request.');draw();return;}
    if(data.granted>0)document.dispatchEvent(new CustomEvent('mine-complete'));
    if(run!==revision||!active)return;
    earned=data.earned??earned;best=data.best??best;oreToday=data.ore_today??oreToday;oreLimit=data.ore_limit??oreLimit;
    if(payload.action==='echo_round'&&data.status!=='ended')score=Math.max(score,Number(data.round||1)-1);
    if(data.status==='ended'){
      if(data.completed)score=10;
      token=null;phase='end';flash=data.completed?text('Все 10 раундов пройдены!','All 10 rounds complete!'):text('Ошибка не забирает уже полученные награды.','A mistake never removes rewards already earned.');draw();return;
    }
    token=data.status==='playing'?data.token:null;
    if(!token||!Array.isArray(data.notes)){phase='end';draw();return;}
    pattern=data.notes;
    const gains=[];if(data.granted>0)gains.push('+'+data.granted+' 🎟');if(data.ore>0)gains.push('+'+data.ore+text(' руда',' ore'));
    flash=gains.length?gains.join(' · '):'';
    if(gains.length&&!data.replayed&&active&&!document.hidden){try{sounds?.echoNote?.(5);telegram?.HapticFeedback?.notificationOccurred?.('success');}catch(_){} }
    phase=score?'win':'ready';draw();timer=setTimeout(next,score?950:250);
  }
  function light(i,wrong=false){clearLights();pads[i].classList.add(wrong?'wrong':'lit');flashTimer=setTimeout(clearLights,phase==='show'?360:210);if(!document.hidden){try{sounds?.echoNote?.(wrong?-1:i);}catch(_){}}}
  function mirror(index){return 3*Math.floor(index/3)+2-index%3;}
  function shownPattern(){
    const sequence=score%3===1?[...pattern].reverse():[...pattern];
    return score%3===2?sequence.map(mirror):sequence;
  }
  function canonicalAnswer(input){
    const shown=score%3===2?input.map(mirror):[...input];
    return score%3===1?shown.reverse():shown;
  }
  function next(){
    if(!active||!token)return;flash='';answer=[];phase='show';cursor=0;draw();let step=0;
    const play=()=>{if(!active||phase!=='show'||document.hidden)return;if(step===pattern.length){phase='turn';draw();return;}light(pattern[step]);step++;timer=setTimeout(play,Math.max(500,690-score*16));};
    timer=setTimeout(play,400);
  }
  function guess(i){
    if(!active||phase!=='turn'||pads[i]?.disabled)return;
    const expected=shownPattern();
    const ok=expected[cursor]===i;
    answer.push(i);
    light(i,!ok);
    cursor++;
    if(!ok){
      // Complete the unplayed suffix so an early mistake is a valid, wrong
      // server answer. Reverse/mirror conversion must preserve that mistake.
      const canonical=canonicalAnswer(answer.concat(expected.slice(cursor)));
      phase='saving';
      submit({action:'echo_round',token,answer:canonical});
    }else if(cursor===expected.length){
      phase='saving';
      submit({action:'echo_round',token,answer:canonicalAnswer(answer)});
    }
    draw();try{telegram?.HapticFeedback?.impactOccurred?.(ok?'light':'medium');}catch(_){}
  }
  start.onclick=()=>{
    if(!active||window.YooSponsor?.allowed===false)return;
    try{sounds?.unlock?.();}catch(_){}
    if(retryRequest){const p=retryRequest;flash='';submit(p);return;}
    stop();submit({action:'echo_start'});
  };
  function select(echo){
    if(active===echo||(echo&&$('mine-board').getAttribute('aria-busy')==='true'))return;
    stop();active=echo;mine.classList.toggle('echo-mode',echo);$('mine-shift').hidden=echo;room.hidden=!echo;
    $('mine-daily').setAttribute('aria-pressed',String(!echo));$('mine-echo').setAttribute('aria-pressed',String(echo));if(active){sync();draw();}
  }
  $('mine-daily').onclick=()=>select(false);$('mine-echo').onclick=()=>select(true);
  document.addEventListener('visibilitychange',()=>{if(active&&document.hidden){stop();draw();}});
  document.addEventListener('sponsor-access',e=>{if(!e.detail.allowed)select(false);});
  new MutationObserver(()=>{if(active)draw();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  return {leave:()=>select(false),enter:()=>select(true)};
};

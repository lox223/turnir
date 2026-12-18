/* Mine expedition: the server owns rocks, timing, currency, goals and receipts. */
(() => {
  'use strict';
  const COPY = {
    ru: {
      title:'Экспедиция', subtitle:'Наметь тоннель от флага до выхода. Оставь заряд на жилы руды.', start:'Начать спуск', resume:'Продолжить спуск', end:'На поверхность', hit:'Ударить', wait:'Проверяем…', refresh:'Обновить', retry:'Повторить запрос',
      ore:'Руда', depth:'Глубина', record:'Рекорд', pick:'Кирка', level:'ур.', upgrade:'Улучшить', max:'Максимальный уровень', power:'Сила удара', collection:'Коллекция кристаллов', goals:'Цели на сегодня', reward:'Забрать', claimed:'Получено', active:'активной игры', rocks:'камней', boss:'страж', bosses:'Стражи', perfect:'Точный удар', combo:'Комбо', normal:'Есть трещина', broken:'Камень расколот', scout:'Разведчик', delver:'В глубину', guardian:'Победитель стража',
      shale:'Сланец', limestone:'Известняк', basalt:'Базальт', obsidian:'Обсидиан', guardianRock:'Страж пласта', ready:'Нажми «Начать спуск». Билеты и руда — разные награды.', timing:'Попади в бирюзовую зону', noNoise:'Только звуки ударов и находок. Без фонового шума.', noTickets:'Три раскопки, «Эхо» и ещё до 5 билетов за цели экспедиции в сутки.', rules:'Как играть', rule1:'Каждый шаг тратит заряд. Жила ◆ даёт две дополнительные руды, а в зале стража нужно пройти через печать ✧.', rule2:'Руда нужна только для кирки. Её нельзя купить, обменять на деньги или билеты. Коллекция и рекорды сохраняются.', rule3:'Цели считают активную игру, а не ожидание. Для билетов нужны участие в открытом розыгрыше и подписка спонсора. Сброс — 00:00 UTC.',
      rich_vein:'Богатая жила: больше руды', crystal_grotto:'Кристальная пещера: ищи редкие находки', falling_rocks:'Обвал: плотнее порода', calm:'Тихий пласт', remaining:'камней осталось',
      jade:'Нефрит', amber:'Янтарь', amethyst:'Аметист', sapphire:'Сапфир', ruby:'Рубин', star:'Звёздный кристалл', rare:'Редкий', found:'Найдено', newBest:'Новый рекорд', treasure:'Тайник с рудой', summary:'Экспедиция сохранена', duration:'В шахте', activeTime:'Активно', tickets:'Билеты', earnedOre:'Добыто руды', total:'За эту сессию', improveHint:'Каждый уровень кирки даёт дополнительный заряд на маршрут.', signIn:'Открой шахту через бота в Telegram.', offline:'Ответ не подтверждён. Повтори запрос: награда не удвоится.', blocked:'Сначала запусти бота и пройди проверку.', slow:'Слишком быстрый удар. Дождись следующей зоны.', stale:'Камень уже изменился. Обновляю спуск.', notReady:'Цель ещё не выполнена.', noOre:'Пока не хватает руды.', expired:'Сессия сохранена. Начни новый спуск.', failure:'Не удалось загрузить экспедицию.', saved:'Прогресс сохранён на сервере.', rewardAdded:'Билеты начислены', oreAdded:'Руда получена', sessionOnly:'Билеты считаются только после подтверждения сервера.', meter:'м', aboutTime:'Обычно 5–10 минут, без обязательного таймера.', locked:'Сначала подтверди подписку основного спонсора.', goDaily:'Дневные раскопки', goEcho:'Эхо шахты', finishConfirm:'Завершить текущий спуск? Руда и коллекция сохранятся.', confirm:'Завершить', cancel:'Продолжить играть', goalTime:'Активное время', rewardsLeft:'Цели дают ещё до +5 билетов за день.'
    },
    en: {
      title:'Expedition', subtitle:'Plan a tunnel from the flag to the exit. Save charge for ore pockets.', start:'Start descent', resume:'Resume descent', end:'Return to surface', hit:'Strike', wait:'Checking…', refresh:'Refresh', retry:'Retry request',
      ore:'Ore', depth:'Depth', record:'Best depth', pick:'Pickaxe', level:'lv.', upgrade:'Upgrade', max:'Maximum level', power:'Strike power', collection:'Crystal collection', goals:'Today’s goals', reward:'Claim', claimed:'Claimed', active:'active play', rocks:'rocks', boss:'guardian', bosses:'Guardians', perfect:'Perfect strike', combo:'Combo', normal:'A crack!', broken:'Rock shattered', scout:'Scout', delver:'Delver', guardian:'Guardian breaker',
      shale:'Shale', limestone:'Limestone', basalt:'Basalt', obsidian:'Obsidian', guardianRock:'Stratum guardian', ready:'Start a descent. Tickets and ore are separate rewards.', timing:'Strike inside the teal zone', noNoise:'Only strikes and discoveries. No background noise.', noTickets:'Three daily digs, Mine echo, plus up to 5 expedition goal tickets a day.', rules:'How to play', rule1:'Each step spends charge. Ore pockets ◆ yield two extra ore each. Visit the seal ✧ to pass a guardian.', rule2:'Ore upgrades your pickaxe only. No purchases, cash value or ticket exchange. Collections and records persist.', rule3:'Goals count active play, not waiting. Tickets require an open giveaway, participation and sponsor membership. Resets at 00:00 UTC.',
      rich_vein:'Rich vein: more ore', crystal_grotto:'Crystal grotto: seek rare finds', falling_rocks:'Cave-in: tougher rock', calm:'Quiet stratum', remaining:'rocks left',
      jade:'Jade', amber:'Amber', amethyst:'Amethyst', sapphire:'Sapphire', ruby:'Ruby', star:'Star crystal', rare:'Rare', found:'Found', newBest:'New personal best', treasure:'Ore cache', summary:'Expedition saved', duration:'In the mine', activeTime:'Active play', tickets:'Tickets', earnedOre:'Ore mined', total:'This session', improveHint:'Each pick upgrade adds one charge to every route.', signIn:'Open the mine through the Telegram bot.', offline:'No confirmation. Retry safely: rewards cannot be duplicated.', blocked:'Start the bot and complete verification first.', slow:'Too fast. Wait for the next strike window.', stale:'The rock has changed. Refreshing your descent.', notReady:'This goal is not complete yet.', noOre:'Not enough ore yet.', expired:'Session saved. Start another descent.', failure:'Could not load the expedition.', saved:'Progress saved on the server.', rewardAdded:'Tickets added', oreAdded:'Ore collected', sessionOnly:'Tickets count only after server confirmation.', meter:'m', aboutTime:'Usually 5–10 minutes. No mandatory countdown.', locked:'Confirm the main sponsor subscription first.', goDaily:'Daily digs', goEcho:'Mine echo', finishConfirm:'End this descent? Your ore and collection will be saved.', confirm:'End descent', cancel:'Keep playing', goalTime:'Active time', rewardsLeft:'Goals add up to 5 tickets a day.'
    }
  };
  const CRYSTALS = ['jade','amber','amethyst','sapphire','ruby','star'];
  const COLORS = ['#78d9bb','#ffc76d','#b8a1ff','#75c9ff','#ff91a7','#fff0b0'];
  const ROCKS = {shale:['#9cb2be','#536c80','#263c53'],limestone:['#d6c7a7','#917e67','#4c4946'],basalt:['#9c9fba','#555775','#292e49'],obsidian:['#b5a3d5','#625279','#2b2445'],guardian:['#cfbf86','#7b735b','#343c46']};
  const gem = color => `<svg viewBox="0 0 60 64" aria-hidden="true"><path d="m12 20 18-17 18 17-4 31-14 11-14-11Z" fill="${color}" stroke="#102336" stroke-width="2"/><path d="m12 20 18-17-5 23-9 25Z" fill="#ffffff8a"/><path d="m30 3 18 17-13 6-10 0Z" fill="#ffffff45"/><path d="m35 26 13-6-4 31-14 11Z" fill="#18194777"/><path d="m25 26 5 36 5-36Z" fill="#fff2"/></svg>`;
  const rockArt = (kind, hp=1, max=1) => {
    const c=ROCKS[kind]||ROCKS.shale, damage=1-hp/Math.max(1,max), boss=kind==='guardian';
    const silhouette='m18 74 13-23 27-9 12-24 39-7 24 10 33-1 19 28 22 8 14 36-10 21 3 26-32 20-24-3-25 11-36-10-23 2-27-24 2-24Z';
    return `<svg viewBox="0 0 240 206" aria-hidden="true"><defs><linearGradient id="mx-stone-light" x2=".8" y2="1"><stop stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient><linearGradient id="mx-seam-light" x2="0" y2="1"><stop stop-color="${boss?'#fff2af':'#e0fff2'}"/><stop offset="1" stop-color="${boss?'#be852e':'#4e9d94'}"/></linearGradient><clipPath id="mx-stone-clip"><path d="${silhouette}"/></clipPath></defs>
      <ellipse cx="120" cy="185" rx="105" ry="15" fill="#020c16" opacity=".7"/>
      <g fill="${c[2]}" stroke="#0b1b28" stroke-width="2"><path d="m12 164 16-12 22 12-9 19-25-2Z"/><path d="m189 165 20-12 17 13-5 16-26 4Z"/><path d="m61 186 9-9 15 9-7 10-16-3Z"/></g>
      <g class="mx-rock-body"><path d="${silhouette}" fill="url(#mx-stone-light)" stroke="#081725" stroke-width="4" stroke-linejoin="round"/>
      <g clip-path="url(#mx-stone-clip)">
        <path d="m31 51 27-9 12-24 39-7 24 10 33-1-14 33-37 8-20-13-24 23-32 5Z" fill="${c[0]}"/>
        <path d="m18 74 21 2 32-5 24-23 20 13-9 37-24 13-27-10-26 17-11-9Z" fill="${c[0]}" opacity=".38"/>
        <path d="m152 53 14-33 19 28 22 8 14 36-25-9-22 11-17-19-42-14Z" fill="${c[1]}"/>
        <path d="m106 98 9-37 42 14 17 19-20 25-10 37-34 16-24-31-4-30Z" fill="${c[2]}" opacity=".48"/>
        <path d="m196 83 25 9-10 21 3 26-32 20-24-3-25 11-23 5 34-16 10-37 20-25Z" fill="#020e20" opacity=".35"/>
        <path d="m18 109 11 9 26-17 27 10 4 30 24 31-13 5-36-10-23 2-27-24Z" fill="${c[2]}" opacity=".67"/>
        <g fill="none" stroke-linecap="round"><path d="m31 51 27-9 12-24 39-7 24 10 33-1M18 74l21 2 32-5 24-23m20 13 37-8 14-33" stroke="${c[0]}" stroke-width="3" opacity=".8"/>
        <path d="m28 85 30 5 20-10 13 3m34-49 12 6 14-2M48 58l14-6 9-15m99 27 11-4 14 9m-30 60 17-12 17 3M43 137l18 9 9-4m41-21 14-10 9 3m-40 45 16 6m41-79 6 2" stroke="${c[0]}" stroke-width="2" opacity=".4"/>
        <path d="m23 126 31-7 11 5 17-13m92-17 18 7 22-5M59 42l14 11m41 8-8 37 8 8" stroke="#071c2c" stroke-width="2" opacity=".3"/></g>
        <g fill="url(#mx-seam-light)" stroke="#1b3b40" stroke-width="1.2"><path d="m56 96 10-10 3 12 15-12 12 1-22 22-13-3Z"/><path d="m131 52 12-9 4 8 14-7-2 8-19 9-8-2Z"/><path d="m135 131 5-13 7-3-2 16-9 12Z"/></g>
        <path d="m58 97 7-5 1 10 17-11m53-38 8-5 1 6 12-5m-17 73-1 12" fill="none" stroke="${boss?'#fff4c8':'#d1fff1'}" stroke-width="1.4"/>
        ${boss?'<path d="m60 75 27-5 14 16-18 5-21-7m98-9-27-5-14 16 18 5 21-7" fill="#ffe69a" stroke="#554226" stroke-width="3"/><path d="m91 135 19-12 19 11-18 14Z" fill="#e6b74c" stroke="#483e28" stroke-width="3"/><path d="m100 101 10-9 9 9-8 12Z" fill="#192e39"/>':''}
        <g class="mx-cracks" opacity="${Math.min(1,damage*1.6)}" fill="none" stroke="#07121f" stroke-width="5" stroke-linejoin="round"><path d="m112 15-12 37 17 22-15 27 16 27-9 44M102 101l-28 8-17 32m59-67 33-9 22-29"/></g>
        <path opacity="${Math.max(0,(damage-.3)*1.4)}" d="m112 15-12 37 17 22-15 27 16 27-9 44M102 101l-28 8-17 32" fill="none" stroke="${boss?'#ffe4a1':'#a4edda'}" stroke-width="1.5"/>
      </g></g></svg>`;
  };

  const pickArt = '<svg viewBox="0 0 140 172" aria-hidden="true"><defs><linearGradient id="mx-tool-metal" x2=".3" y2="1"><stop stop-color="#ecf4ec"/><stop offset=".3" stop-color="#a3c1ca"/><stop offset=".55" stop-color="#526d7e"/><stop offset="1" stop-color="#293d51"/></linearGradient></defs><path d="m63 28 11-3 7 6-8 120-13 2Z" fill="#9d6638" stroke="#122333" stroke-width="3"/><path d="m68 40 4 1-4 106-4 1Z" fill="#daa164"/><path d="M9 49Q20 10 64 9q43-3 66 33l-5 6Q94 25 77 33l-23 2Q30 33 9 49Z" fill="url(#mx-tool-metal)" stroke="#101f30" stroke-width="4" stroke-linejoin="round"/><path d="M17 38Q39 12 66 15q35-2 55 23Q95 23 77 28l-24 2Z" fill="#d7e7e4" opacity=".65"/><path d="m56 9 8-6 17 2 6 8-7 25-20-1Z" fill="#cfad6b" stroke="#263239" stroke-width="3"/><path d="m61 11 7-4 11 2 2 4-5 19-11-1Z" fill="#edcf8e"/><path d="m26 34 9-6m66 1 9 6" stroke="#f2f4dd" stroke-width="2"/><path d="m50 131 4-17 9-6 17 5 7 11-6 22-16 12-17-9Z" fill="#977450" stroke="#172737" stroke-width="3"/><path d="m57 114 12-4 10 5-3 9-20-2Zm-4 13 23 3m-25 6 21 4" stroke="#d0ab76" stroke-width="3" stroke-linecap="round"/><path d="m47 145 17 11 18-13 11 29H34Z" fill="#324d61" stroke="#15283a" stroke-width="3"/><path d="m45 152 16 10 18-11" stroke="#68858c" stroke-width="3"/></svg>';
  window.createMineExpedition = ({api,telegram,sounds}) => {
    const root=document.getElementById('mine-expedition');
    if(!root) return {setVisible(){},refresh(){}};
    root.setAttribute('data-original-language','');
    const copyKey=key=>COPY[document.documentElement.lang==='en'?'en':'ru'][key];
    const text=key=>copyKey(key)||key;
    let state=null, visible=false, busy=false, pending=null, frame=0, clockOffset=0, lastClick=0;
    let particles=[], particleFrame=0, effectTimer=0, impactTimer=0, reformTimer=0, lastDraw=0, hitAnimations=[];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const storageKey='yooskins.mine.expedition.pending.v1.'+(telegram?.initDataUnsafe?.user?.id||'guest');
    try { const p=JSON.parse(localStorage.getItem(storageKey)); if(p&&/^[a-f0-9]{32}$/.test(p.request_id)&&/^expedition_(start|hit|route|upgrade|claim|end)$/.test(p.action)) pending=p; } catch(_) { /* Optional storage. */ }
    root.innerHTML=`<div class="mx-scene" id="mx-scene" data-rock="shale"><img class="mx-cavern" src="mine-cavern.svg?v=1" alt="" draggable="false"><div class="mx-atmosphere" aria-hidden="true"></div><div class="mx-hud"><div><span data-mx-copy="depth"></span><strong id="mx-depth">0 <small>m</small></strong></div><div class="mx-ore"><span data-mx-copy="ore"></span><strong id="mx-ore">0</strong></div><div><span data-mx-copy="record"></span><strong id="mx-best">0 <small>m</small></strong></div></div><div class="mx-scene-top"><b id="mx-combo"></b></div><p id="mx-event" class="mx-event"></p><button type="button" class="mx-rock" id="mx-rock" aria-describedby="mx-timing-label"><span class="mx-rock-art" id="mx-rock-art"></span></button><span class="mx-impact" id="mx-impact" aria-hidden="true"></span><div class="mx-rock-caption"><strong id="mx-rock-name"></strong><span id="mx-hp"></span></div><canvas id="mx-fx" aria-hidden="true"></canvas><span class="mx-hand-tool" id="mx-hand-tool" aria-hidden="true">${pickArt}</span><div class="mx-find" id="mx-find" aria-live="polite"></div></div>
      <section id="mx-survey" hidden><header><strong id="mx-map-title"></strong><b id="mx-map-meter"></b></header><p id="mx-map-help"></p><div id="mx-map"></div><footer><button type="button" id="mx-back"></button><button type="button" id="mx-commit"></button></footer></section>
      <div class="mx-timing-wrap" id="mx-timing-wrap"><p id="mx-timing-label"></p><div class="mx-timing" aria-hidden="true"><i class="mx-target" id="mx-target"></i><i class="mx-marker" id="mx-marker"></i></div></div>
      <div class="mx-controls"><button type="button" class="mx-primary" id="mx-action"></button><button type="button" class="mx-secondary" id="mx-end"></button></div>
      <p class="mx-status" id="mx-status" role="status" aria-live="polite"></p><button type="button" class="mx-retry" id="mx-retry" hidden></button>
      <section class="mx-summary" id="mx-summary" hidden><h2 data-mx-copy="summary"></h2><div id="mx-summary-values"></div></section>
      <section class="mx-pick"><div class="mx-pick-name"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="m5 24 15-16m-9-3c8-3 12 0 14 9L18 9Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><div><h2 id="mx-pick-name"></h2><p id="mx-pick-power"></p></div></div><button type="button" id="mx-upgrade"></button><p class="mx-pick-hint" data-mx-copy="improveHint"></p></section>
      <section class="mx-goals"><div class="mx-section-head"><h2 data-mx-copy="goals"></h2><span>+5 🎟</span></div><p class="mx-muted" data-mx-copy="aboutTime"></p><div id="mx-goals"></div></section>
      <details class="mx-collection"><summary><span data-mx-copy="collection"></span><b id="mx-collection-count">0 / 6</b></summary><div id="mx-collection"></div></details>
      <details class="mine-rules mx-rules"><summary data-mx-copy="rules"></summary><p data-mx-copy="rule1"></p><p data-mx-copy="rule2"></p><p data-mx-copy="rule3"></p><p data-mx-copy="noNoise"></p><p data-mx-copy="noTickets"></p></details>
      <dialog class="mx-confirm" id="mx-confirm" aria-labelledby="mx-confirm-title"><h2 id="mx-confirm-title" data-mx-copy="finishConfirm"></h2><button type="button" id="mx-confirm-end" data-mx-copy="confirm"></button><button type="button" id="mx-confirm-cancel" data-mx-copy="cancel"></button></dialog>`;
    const $=id=>root.querySelector('#'+id);
    const int=n=>Math.max(0,Math.floor(Number(n)||0));
    const formatTime=n=>Math.floor(int(n)/60)+':'+String(int(n)%60).padStart(2,'0');
    const requestId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    function savePending(value) { pending=value; try { if(value) localStorage.setItem(storageKey,JSON.stringify(value)); else localStorage.removeItem(storageKey); } catch(_) { /* Retry remains available in memory. */ } }
    const onScreen=()=>visible&&!document.hidden&&window.YooSponsor?.allowed!==false;
    function message(key,success=false) { $('mx-status').textContent=text(key); $('mx-status').classList.toggle('success',success); }
    function applyCopy(){ root.querySelectorAll('[data-mx-copy]').forEach(el=>el.textContent=text(el.dataset.mxCopy)); }
    function summary(data) {
      $('mx-summary').hidden=!data;
      if(!data) return;
      const rows=[[text('depth'),int(data.depth)+' '+text('meter')],[text('activeTime'),formatTime(data.active_seconds)],[text('earnedOre'),int(data.ore??data.ore_earned)],[text('tickets'),int(data.mine_tickets??data.tickets)]];
      $('mx-summary-values').replaceChildren(...rows.map(([name,value])=>{const el=document.createElement('p'),b=document.createElement('b');el.textContent=name+' ';b.textContent=value;el.append(b);return el;}));
    }
    const bilingual=(ru,en)=>document.documentElement.lang==='en'?en:ru;
    let routeId=null, path=[];
    function surveyView(){
      const board=state?.rock?.survey;
      const panel=$('mx-survey');
      panel.hidden=!board;
      $('mx-scene').classList.toggle('surveying',Boolean(board));
      if(!board)return;
      if(routeId!==state.rock.id){routeId=state.rock.id;path=[board.entry];}
      const tip=path[path.length-1], ended=tip===board.exit;
      const charge=board.charge+state.profile.pick_level-1;
      const left=charge-path.slice(1).reduce((sum,i)=>sum+board.cost[i],0);
      const charged=board.seal==null||path.includes(board.seal);
      const pockets=board.ore.filter(i=>path.includes(i)).length;
      $('mx-map-title').textContent=bilingual('План выработки','Tunnel survey');
      $('mx-map-meter').textContent='⚡ '+left+' / '+charge+'   ◆ '+pockets+'/3';
      $('mx-map-help').textContent=board.seal!=null?bilingual('Пройди через печать ✧ и доберись до выхода ↓.','Visit the seal ✧ before reaching the exit ↓.'):bilingual('Веди тоннель к ↓. Число — расход заряда, ◆ даёт +2 руды.','Dig towards ↓. Numbers show charge cost. Each ◆ earns 2 extra ore.');
      $('mx-back').textContent=bilingual('↶ Шаг назад','↶ Undo step');
      $('mx-back').disabled=busy||!!pending||path.length<2;
      $('mx-commit').textContent=bilingual('Спуститься ↓','Descend ↓');
      $('mx-commit').disabled=busy||!!pending||!ended||!charged;
      const nodes=board.cost.map((cost,i)=>{
        const tile=document.createElement('button');
        tile.type='button';
        const index=path.indexOf(i);
        const adjacent=Math.abs(tip%5-i%5)+Math.abs(Math.floor(tip/5)-Math.floor(i/5))===1;
        const open=adjacent&&!ended&&index<0&&cost<=left&&(i!==board.exit||charged);
        tile.className='survey-tile material-'+cost+(index>=0?' dug':'')+(open?' reachable':'')+(i===tip?' current':'');
        tile.disabled=busy||!!pending||!open;
        const mark=document.createElement('b'),number=document.createElement('small');
        mark.textContent=i===board.exit?'↓':i===board.entry?'⚑':i===board.seal?'✧':board.ore.includes(i)?'◆':index>=0?'•':'';
        tile.dataset.kind=i===board.exit?'exit':board.ore.includes(i)?'ore':'rock';
        number.textContent=i===board.entry?'':String(cost);
        if(index>=0){
          for(const neighbor of [path[index-1],path[index+1]]){
            if(neighbor==null)continue;
            const rail=document.createElement('i');
            const side=({'-5':'north','1':'east','5':'south','-1':'west'})[neighbor-i];
            rail.className='map-rail '+side;
            tile.append(rail);
          }
        }
        tile.append(mark,number);
        const kind=i===board.exit?bilingual('Выход','Exit'):i===board.seal?bilingual('Печать','Seal'):board.ore.includes(i)?text('ore'):text('rocks');
        tile.setAttribute('aria-label',kind+' '+(i+1)+' · ⚡ '+cost);
        tile.onclick=()=>{path.push(i);surveyView();try{sounds?.mineHit?.(board.ore.includes(i)?1:0);}catch(_){}};
        return tile;
      });
      $('mx-map').replaceChildren(...nodes);
    }
    $('mx-back').onclick=()=>{if(path.length>1)path.pop();surveyView();};
    $('mx-commit').onclick=()=>act('expedition_route',{session_id:state.session.id,rock_id:state.rock.id,path:path.map(i=>String.fromCharCode(97+i)).join('')});
    function controls(){
      surveyView();
      $("mx-action").hidden=Boolean(state?.rock?.survey);
      const active=Boolean(state?.session&&state.session.status!=='ended'&&state.session.status!=='closed');
      $('mx-rock').disabled=busy||!active||!!pending||!onScreen();
      $('mx-action').disabled=busy||!!pending||window.YooSponsor?.allowed===false||!state;
      $('mx-action').textContent=busy?text('wait'):active?text('hit'):text('start');
      $('mx-end').textContent=text('end');$('mx-end').hidden=!active;$('mx-end').disabled=busy||!!pending;
      $('mx-retry').hidden=!pending&&!!state;$('mx-retry').textContent=pending?text('retry'):text('refresh');$('mx-retry').disabled=busy;
      const cost=Number(state?.profile?.upgrade_cost);
      $('mx-upgrade').disabled=busy||!!pending||!state||!(cost>0)||int(state.profile.ore)<cost;
      $('mx-upgrade').textContent=cost>0?text('upgrade')+' · '+cost+' '+text('ore').toLowerCase():text('max');
      root.querySelectorAll('[data-goal-id]').forEach(b=>{const g=state?.goals?.find(x=>x.id===b.dataset.goalId);b.disabled=busy||!!pending||!g?.ready||g.claimed;});
    }
    function paintGoals(){
      const list=$('mx-goals');
      list.replaceChildren(...(state?.goals||[]).map(goal=>{
        const row=document.createElement('div');row.className='mx-goal'+(goal.claimed?' claimed':'');
        const copy=document.createElement('div'), title=document.createElement('b'),detail=document.createElement('small');
        title.textContent=text(goal.id)+' · +'+int(goal.tickets)+' 🎟';
        const parts=[];
        if(goal.target_rocks) parts.push(Math.min(int(goal.rocks),goal.target_rocks)+'/'+goal.target_rocks+' '+text('rocks'));
        if(goal.target_bosses) parts.push(Math.min(int(goal.bosses),goal.target_bosses)+'/'+goal.target_bosses+' '+text('boss'));
        if(goal.target_seconds) parts.push(formatTime(Math.min(int(goal.active_seconds),goal.target_seconds))+'/'+formatTime(goal.target_seconds)+' '+text('active'));
        detail.textContent=parts.join(' · ');copy.append(title,detail);
        const button=document.createElement('button');button.type='button';button.dataset.goalId=goal.id;button.textContent=text(goal.claimed?'claimed':'reward');
        button.addEventListener('click',()=>act('expedition_claim',{goal_id:goal.id}));row.append(copy,button);return row;
      }));
    }
    function paintCollection(){
      const collected=state?.profile?.crystals||{};
      $('mx-collection-count').textContent=CRYSTALS.filter(c=>int(collected[c])>0).length+' / 6';
      $('mx-collection').replaceChildren(...CRYSTALS.map((name,i)=>{
        const node=document.createElement('div');node.className='mx-crystal'+(collected[name]?' found':'');
        node.innerHTML=gem(COLORS[i]);const title=document.createElement('b'),count=document.createElement('span');title.textContent=text(name);count.textContent=collected[name]?'×'+int(collected[name]):'—';node.append(title,count);return node;
      }));
    }
    function render(next, syncClock=true){
      if(!next||!next.profile||!Array.isArray(next.goals)||!Number.isFinite(next.server_time)) throw Error('Invalid expedition response');
      const oldRock=state?.rock?.id;state=next;if(syncClock)clockOffset=next.server_time*1000-Date.now();
      const p=state.profile,s=state.session,r=state.rock;
      applyCopy();
      $('mx-depth').textContent=int(s?.depth)+' '+text('meter');$('mx-best').textContent=Math.max(int(p.best_depth),int(s?.depth))+' '+text('meter');$('mx-ore').textContent=int(p.ore);
      $('mx-pick-name').textContent=text('pick')+' · '+text('level')+' '+int(p.pick_level);$('mx-pick-power').textContent=text('power')+': '+int(p.power);
      document.querySelector('#tab-mine').dataset.pickLevel=int(p.pick_level);
      document.dispatchEvent(new CustomEvent('mine-profile',{detail:p}));
      $('mx-scene').dataset.rock=r?.kind||'shale';$('mx-scene').classList.toggle('boss',Boolean(r?.boss));
      $('mx-scene').dataset.active=String(Boolean(s&&s.status!=='ended'&&s.status!=='closed'));
      $('mx-hand-tool').dataset.level=int(p.pick_level);
      $('mx-rock-art').innerHTML=rockArt(r?.kind||'shale',r?.hp||1,r?.max_hp||1);
      $('mx-rock-name').textContent=r?text(r.boss?'guardianRock':r.kind):text('title');$('mx-hp').textContent=r?int(r.hp)+' / '+int(r.max_hp):'';
      $('mx-rock').setAttribute('aria-label',r?text('hit')+': '+text(r.boss?'guardianRock':r.kind)+', '+int(r.hp)+' / '+int(r.max_hp):text('start'));
      $('mx-combo').textContent=s?.combo>1?text('combo')+' ×'+int(s.combo):'';
      $('mx-event').textContent=state.event?text(state.event.kind)+' · '+int(state.event.remaining):'';
      $('mx-event').hidden=!state.event;
      $('mx-timing-wrap').hidden=!r||Boolean(r.survey);$('mx-timing-label').textContent=text('timing');
      const from=Number(r?.window_start??.38),to=Number(r?.window_end??.62);
      $('mx-target').style.left=(from*100)+'%';$('mx-target').style.width=((to-from)*100)+'%';
      if(r?.id!==oldRock) $('mx-scene').classList.remove('mx-perfect','mx-broken');
      paintGoals();paintCollection();summary(state.summary);controls();startClock();
    }
    async function call(payload){
      if(!telegram?.initData) {const e=Error(text('signIn'));e.code='unsigned';throw e;}
      const response=await fetch(api.replace(/\/$/,'')+'/api/mine',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','ngrok-skip-browser-warning':'1'},body:JSON.stringify({initData:telegram.initData,...payload}),signal:AbortSignal.timeout(12000)});
      const data=await response.json();
      if(!response.ok||data.error){const e=Error(data.error||text('failure'));e.code=data.code||'failure';e.definitive=[400,401,403,409,429].includes(response.status);throw e;}
      return data;
    }
    function errorKey(e){
      return ({rate_limited:'slow',too_fast:'slow',stale_rock:'stale',insufficient_ore:'noOre',not_ready:'notReady',expired:'expired',session_closed:'expired',unsigned:'signIn',sponsor_required:'locked',sponsor_unavailable:'locked',ineligible:'blocked'})[e.code]||'failure';
    }
    async function refresh(){
      if(busy||window.YooSponsor?.allowed===false) return;
      busy=true;controls();
      try{const data=await call({action:'expedition_state'});render(data.expedition);if(!pending)message(state.session?'saved':'ready');}
      catch(e){message(e.code==='unsigned'?'signIn':'failure');}
      finally{busy=false;controls();}
    }
    async function act(action,extra={},retry=false){
      if(busy||window.YooSponsor?.allowed===false||(!retry&&pending)) return;
      if(action==='expedition_hit'&&!retry&&Date.now()-lastClick<700) return;
      if(!retry){
        const payload={action,request_id:requestId(),...extra};
        if(['expedition_hit','expedition_end'].includes(action)) payload.session_id=state?.session?.id;
        if(action==='expedition_hit') payload.rock_id=state?.rock?.id;
        savePending(payload);
      }
      if(!pending) return;
      busy=true;lastClick=Date.now();controls();
      const sent={...pending}, previousArt=$('mx-rock-art').innerHTML;
      if(onScreen()) { try { sounds?.unlock?.(); if(action==='expedition_hit'){sounds?.mineSwing?.();$('mx-scene').classList.add('mx-striking');} } catch(_){} }
      try{
        const data=await call(sent);
        if(!data.expedition||!data.result||data.result.request_id!==sent.request_id||data.result.action!==sent.action) throw Error('Unconfirmed receipt');
        render(data.expedition);savePending(null);
        if(onScreen()&&!retry) reveal(data.result,previousArt);
        else message('saved',true);
        if(data.result.tickets>0) document.dispatchEvent(new CustomEvent('mine-complete'));
      }catch(e){
        if(e.definitive){savePending(null);message(errorKey(e));busy=false;await refresh();message(errorKey(e));}
        else message('offline');
      }finally{busy=false;$('mx-scene').classList.remove('mx-striking');controls();}
    }
    function reveal(result,previousArt){
      if(result.action==='expedition_hit'||result.perfect!==undefined){
        $('mx-scene').classList.toggle('mx-perfect',Boolean(result.perfect));
        $('mx-scene').classList.toggle('mx-broken',Boolean(result.broken));
        if(result.action==='expedition_route'){
          $('mx-status').textContent=bilingual('Проход открыт','Tunnel opened')+' · +'+result.ore+' '+text('ore').toLowerCase();
        }else message(result.broken?'broken':result.perfect?'perfect':'normal',Boolean(result.perfect));
        const impact=()=>{
          if(!onScreen()) return;
          try{sounds?.mineHit?.(result.perfect?1:0);telegram?.HapticFeedback?.impactOccurred?.(result.broken?'medium':'light');}catch(_){}
          burst(result.broken?28:12,result.perfect);
          if(!reduced.matches){
            playHit($('mx-impact'),[{opacity:0,transform:'translate(-50%,-50%) scale(.25)'},{opacity:result.perfect?1:.7,transform:'translate(-50%,-50%) scale(1)',offset:.2},{opacity:0,transform:'translate(-50%,-50%) scale(1.5)'}],{duration:220,easing:'ease-out'});
            playHit($('mx-rock-art'),[{transform:'translate(0,0)'},{transform:'translate(-4px,4px) rotate(-2deg)',offset:.16},{transform:'translate(3px,-1px) rotate(1deg)',offset:.4},{transform:'translate(0,0)'}],{duration:280,easing:'ease-out'});
          }
        };
        if(reduced.matches) impact();
        else {
          clearTimeout(impactTimer);clearTimeout(reformTimer);hitAnimations.forEach(a=>a.cancel());hitAnimations=[];
          const confirmedArt=$('mx-rock-art').innerHTML;
          if(result.broken&&previousArt) $('mx-rock-art').innerHTML=previousArt;
          playHit($('mx-hand-tool'),[{transform:'rotate(18deg)'},{transform:'translate(12px,-14px) rotate(43deg)',offset:.23},{transform:'translate(-36px,8px) rotate(-38deg)',offset:.4},{transform:'translate(-32px,9px) rotate(-30deg)',offset:.55},{transform:'rotate(18deg)'}],{duration:440,easing:'ease-in-out'});
          impactTimer=setTimeout(()=>{
            impact();
            if(result.broken&&onScreen()){
              playHit($('mx-rock-art'),[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.1) translateY(12px)'}],{duration:110,easing:'ease-out'});
              reformTimer=setTimeout(()=>{
                $('mx-rock-art').innerHTML=confirmedArt;
                if(onScreen()) playHit($('mx-rock-art'),[{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],{duration:200,easing:'ease-out'});
              },110);
            }
          },175);
        }
      } else message(result.tickets>0?'rewardAdded':'saved',true);
      const parts=[];
      if(result.ore>0) parts.push('+'+int(result.ore)+' '+text('ore').toLowerCase());
      if(result.crystal&&CRYSTALS.includes(result.crystal))parts.push(text(result.crystal));
      if(result.tickets>0)parts.push('+'+int(result.tickets)+' 🎟');
      if(result.treasure)parts.push(text('treasure'));
      if(parts.length){
        $('mx-find').textContent=parts.join(' · ');$('mx-find').classList.add('visible');clearTimeout(effectTimer);effectTimer=setTimeout(()=>$('mx-find').classList.remove('visible'),2200);
        if(result.crystal||result.tickets>0){try{sounds?.echoNote?.(result.crystal?7:4);telegram?.HapticFeedback?.notificationOccurred?.('success');}catch(_){} }
      }
    }
    function startClock(){
      cancelAnimationFrame(frame);frame=0;
      if(!onScreen()||!state?.rock||state.rock.survey)return;
      const tick=()=>{
        if(!onScreen()||!state?.rock||state.rock.survey)return;
        const r=state.rock, now=(Date.now()+clockOffset)/1000, period=Number(r.period)||1.8;
        const phase=(((now-r.issued_at)/period)%1+1)%1;
        const hot=phase>=(r.window_start??.38)&&phase<=(r.window_end??.62);
        $('mx-marker').style.left=(phase*100)+'%';$('mx-timing-wrap').classList.toggle('hot',hot);
        if(reduced.matches){$('mx-marker').style.visibility='hidden';$('mx-timing-label').textContent=hot?text('hit'):text('timing');}
        else $('mx-marker').style.visibility='visible';
        frame=requestAnimationFrame(tick);
      };frame=requestAnimationFrame(tick);
    }
    function playHit(node,keyframes,options){
      const animation=node.animate?.(keyframes,options);
      if(animation) hitAnimations.push(animation);
    }
    function stopEffects(){
      cancelAnimationFrame(frame);cancelAnimationFrame(particleFrame);frame=particleFrame=0;particles=[];
      clearTimeout(effectTimer);clearTimeout(impactTimer);clearTimeout(reformTimer);
      hitAnimations.forEach(a=>a.cancel());hitAnimations=[];
      const r=state?.rock;if(state)$('mx-rock-art').innerHTML=rockArt(r?.kind||'shale',r?.hp||1,r?.max_hp||1);
      $('mx-find').classList.remove('visible');$('mx-scene').classList.remove('mx-striking');
      const c=$('mx-fx');c.getContext('2d')?.clearRect(0,0,c.width,c.height);
    }
    function burst(count,perfect){
      if(reduced.matches||!onScreen())return;
      const canvas=$('mx-fx'),bounds=$('mx-scene').getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(bounds.width*ratio);canvas.height=Math.round(bounds.height*ratio);
      const ctx=canvas.getContext('2d');if(!ctx)return;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      const rock=$('mx-rock').getBoundingClientRect(),x=rock.left-bounds.left+rock.width*.57,y=rock.top-bounds.top+rock.height*.49;
      const palette=ROCKS[state?.rock?.kind]||ROCKS.shale;
      particles=Array.from({length:Math.min(30,count)},(_,i)=>({x,y,vx:(Math.random()-.5)*270,vy:-85-Math.random()*155,size:i%3===0?1.5+Math.random()*2:3+Math.random()*7,rotation:Math.random()*6,spin:(Math.random()-.5)*9,life:.55+Math.random()*.25,color:i%3===0?(perfect?'#b4ffe3':'#ffe0a1'):palette[i%3]}));
      cancelAnimationFrame(particleFrame);lastDraw=performance.now();
      const draw=now=>{
        if(!onScreen()){stopEffects();return;}
        const dt=Math.min(.035,(now-lastDraw)/1000);lastDraw=now;ctx.clearRect(0,0,bounds.width,bounds.height);
        particles=particles.filter(p=>p.life>0);
        for(const p of particles){p.life-=dt;p.vy+=390*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rotation+=p.spin*dt;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rotation);ctx.globalAlpha=Math.min(1,p.life*3);ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(-p.size,0);ctx.lineTo(-p.size*.2,-p.size*.7);ctx.lineTo(p.size,p.size*.1);ctx.lineTo(p.size*.4,p.size);ctx.closePath();ctx.fill();ctx.restore();}
        if(particles.length)particleFrame=requestAnimationFrame(draw);
      };particleFrame=requestAnimationFrame(draw);
    }
    $('mx-action').addEventListener('click',()=>act(state?.session?'expedition_hit':'expedition_start'));
    $('mx-rock').addEventListener('click',()=>act('expedition_hit'));
    $('mx-upgrade').addEventListener('click',()=>act('expedition_upgrade'));
    $('mx-end').addEventListener('click',()=>$('mx-confirm').showModal());
    $('mx-confirm-cancel').addEventListener('click',()=>$('mx-confirm').close());
    $('mx-confirm-end').addEventListener('click',()=>{$('mx-confirm').close();act('expedition_end');});
    $('mx-retry').addEventListener('click',()=>pending?act(pending.action,{},true):refresh());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEffects();else if(visible)refresh();});
    document.addEventListener('sponsor-access',e=>{if(!e.detail.allowed)stopEffects();else if(visible)refresh();controls();});
    new MutationObserver(()=>{applyCopy();if(state)render(state,false);else controls();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    reduced.addEventListener?.('change',()=>{stopEffects();startClock();});
    applyCopy();message('ready');controls();
    return {refresh,setVisible(value){visible=Boolean(value);if(visible){if(!busy)refresh();else startClock();}else{stopEffects();if($('mx-confirm').open)$('mx-confirm').close();}controls();}};
  };
})();

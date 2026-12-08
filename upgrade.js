'use strict';
(() => {
  const root = document.getElementById('tab-upgrade');
  if (!root) return;
  const $ = (id) => document.getElementById('ug-' + id);
  // Reuse the main page's pinned endpoint. Never read an API host from location.search.
  const apiBase = typeof API === 'string' ? API.replace(/\/$/, '') : '';
  let started = false;
  const tg = window.Telegram?.WebApp;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const app = {data:null, stake:null, target:null, multiplier:3, picker:'inventory', busy:false, quote:null, pending:null, sound:false, audio:null};
  const rubles = (value) => new Intl.NumberFormat('ru-RU', {style:'currency', currency:'RUB'}).format(value / 100);
  const chance = () => app.multiplier === 3 ? '≈ 33,33%' : '20%';
  const storageKey = () => `yooskins.upgrade.pending.${app.data.user_id}`;
  const message = (text, error=false) => { $('feedback').textContent=text; $('feedback').classList.toggle('error',error); };
  const node = (tag, text, cls) => { const el=document.createElement(tag); if(text!==undefined) el.textContent=text; if(cls) el.className=cls.split(' ').map(c => ['art','art-label','item','item-info','price','wear','empty-symbol','empty-state','history-row','state','quote-line','landed'].includes(c) ? 'ug-'+c : c).join(' '); return el; };

  async function api(action, fields={}) {
    if (!apiBase || !tg?.initData) throw new Error('Открой приложение из Telegram-бота, чтобы подключить инвентарь.');
    if (window.YooSponsor && !window.YooSponsor.allowed) throw new Error('Сначала подтверди подписку в приложении.');
    const controller = new AbortController();
    const timeout=setTimeout(() => controller.abort(), 20000);
    try {
      const response=await fetch(`${apiBase}/api/upgrade/${action}`, {method:'POST', credentials:'omit', cache:'no-store',
        headers:{'Content-Type':'application/json', 'ngrok-skip-browser-warning':'1'}, body:JSON.stringify({initData:tg?.initData || '', ...fields}), signal:controller.signal});
      let data;
      try { data=await response.json(); } catch { throw new Error('Ответ сервера не получен. Повтори ту же операцию.'); }
      if(!response.ok || !data.ok) { const err=new Error(data.error || 'Сервер временно недоступен.'); err.status=response.status; throw err; }
      return data;
    } catch(err) {
      if(err.name==='AbortError') throw new Error('Ответ задерживается. Повтори ту же операцию — новая ставка не создастся.');
      throw err;
    } finally { clearTimeout(timeout); }
  }

  function illustration(item) {
    // Reuse the exact art in the existing case catalogue, not arbitrary API URLs.
    const known = [...(typeof ITEMS !== 'undefined' ? ITEMS : []), ...(typeof BONUS_ITEMS !== 'undefined' ? BONUS_ITEMS : [])];
    const source = known.find(s => s.code === item?.code && s.img);
    if (source) {
      const art = node('div', undefined, 'art');
      const img = node('img'); img.src = source.img + '?v=3'; img.alt = item.name;
      img.decoding = 'async'; img.draggable = false;
      img.addEventListener('error', () => { art.replaceChildren(node('span', 'Фото недоступно', 'art-label')); }, {once:true});
      art.append(img); return art;
    }
    const art=node('div',undefined,'art');
    // An abstract item marker, explicitly not a skin texture or a weapon preview.
    art.innerHTML='<svg viewBox="0 0 200 92" fill="none" aria-hidden="true"><path d="M38 25 105 8l57 22-5 39-68 16-54-24z" fill="currentColor" opacity=".22"/><path d="m38 25 51 27 73-22M89 52v33M105 8l-6 33M35 61l54 24 68-16 5-39-57-22-67 17z" stroke="currentColor" stroke-width="2"/><path d="m70 35 31-8 29 10-32 10z" fill="currentColor" opacity=".6"/><path d="m108 60 31-9m-31 18 20-6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
    art.append(node('span','Фото недоступно','art-label'));
    return art;
  }

  function itemView(item, withInfo=true) {
    const frag=document.createDocumentFragment();
    frag.append(illustration(item));
    if(withInfo) {
      const info=node('div',undefined,'item-info');
      info.append(node('strong',item.name),node('small',item.wear),node('span',rubles(item.price),'price'));
      frag.append(info);
    }
    return frag;
  }

  function slot(id, item, emptyTitle, emptyHint) {
    const view=$(id); view.replaceChildren();
    if(!item) { view.append(node('span',id==='stake-view'?'＋':'↗','empty-symbol'),node('strong',emptyTitle),node('small',emptyHint)); return; }
    view.append(illustration(item),node('strong',item.name),node('span',item.wear,'wear'),node('span',rubles(item.price),'price'));
  }

  function targets() {
    if(!app.stake || !app.data) return [];
    const threshold=app.stake.price * app.multiplier;
    return app.data.catalog.filter((s) => app.data.policy==='exact' ? s.price===threshold : s.price>=threshold);
  }

  function drawGrid(id, items, kind) {
    const grid=$(id); grid.replaceChildren();
    if(!items.length) {
      grid.append(node('p', kind==='target' ? (app.stake?'Нет наград для этого множителя. Выбери другую ставку или режим.':'Сначала выбери свой предмет.') : 'Нет доступных предметов. Открой кейс в боте или проверь предметы на выводе.', 'empty-state'));
      return;
    }
    for(const item of items) {
      const button=node('button',undefined,'item'); button.type='button';
      const selected=kind==='target' ? app.target?.code===item.code : app.stake?.id===item.id;
      button.setAttribute('aria-pressed',String(selected));
      button.setAttribute('aria-label',`${item.name}, ${item.wear}, ${rubles(item.price)}${item.eligible===false?', недоступен для ставки':''}`);
      button.disabled=app.busy || !!app.pending || item.eligible===false;
      if(item.id) button.dataset.itemId=item.id;
      button.dataset.code=item.code;
      button.append(itemView(item));
      button.addEventListener('click',() => {
        if(kind==='target') app.target=item;
        else {app.stake=item; app.target=null; app.picker='target';}
        if(kind==='inventory-page') tab('upgrade');
        message(kind==='target'?'Награда выбрана. Проверь цену и шанс перед подтверждением.':'Теперь выбери награду.');
        render();
      });
      grid.append(button);
    }
  }

  function render() {
    const locked=app.busy || !!app.pending || !!app.quote;
    $('dial').style.setProperty('--chance',`${360/app.multiplier}deg`);
    $('dial').setAttribute('aria-label',`Шанс успеха: 1 из ${app.multiplier}, ${chance()}`);
    $('chance-number').replaceChildren(document.createTextNode(app.multiplier===3?'33,33':'20'),node('span','%'));
    $('chance-fraction').textContent=`1 из ${app.multiplier}`;
    root.querySelectorAll('[data-multiplier]').forEach((b) => {b.setAttribute('aria-pressed',String(Number(b.dataset.multiplier)===app.multiplier)); b.disabled=locked;});
    $('price-rule').textContent=`Награда ${app.data?.policy==='exact'?'ровно':'не дешевле'} x${app.multiplier} от ставки. Цены каталога не меняются. При неудаче поставленный предмет теряется.`;
    slot('stake-view',app.stake,'Выбери предмет','Из своего инвентаря');
    slot('target-view',app.target,'Выбери награду','Из настоящего каталога');
    $('stake-slot').disabled=locked; $('target-slot').disabled=locked;
    $('upgrade-button').disabled=app.busy || (!app.pending && (!app.data?.enabled || !app.stake || !app.target));
    $('upgrade-button').textContent=app.busy?'Получаем результат…':app.pending?'Получить результат повторно':!app.data?.enabled?'Ставки выключены':!app.stake?'Выбери предмет ставки':!app.target?'Выбери награду':'Апгрейдить';
    $('refresh').disabled=app.busy || !!app.quote;
    $('pick-inventory').setAttribute('aria-pressed',String(app.picker==='inventory'));
    $('pick-target').setAttribute('aria-pressed',String(app.picker==='target'));
    $('picker-title').textContent=app.picker==='inventory'?'Выбери предмет':'Выбери награду';
    $('picker-help').textContent=app.picker==='inventory'?'Только твои предметы, не находящиеся на выводе.':'Ты выбираешь конкретную награду. При успехе выпадает именно она, а не случайный предмет из списка.';
    if(!app.data) return;
    $('inventory-count').textContent=app.data.inventory_total;
    $('demo-banner').hidden=!app.data.demo; $('disabled-banner').hidden=app.data.enabled;
    drawGrid('item-grid',app.picker==='inventory'?app.data.inventory:targets(),app.picker==='inventory'?'stake':'target');
    drawGrid('inventory-grid',app.data.inventory,'inventory-page');
    $('next').hidden=app.picker!=='inventory' || !app.data.inventory_has_more;
    $('previous').hidden=app.picker!=='inventory' || app.data.inventory_offset===0;
    $('inventory-next').hidden=!app.data.inventory_has_more && !app.data.inventory_offset;
    $('inventory-next').textContent=app.data.inventory_has_more?'Следующая страница':'К первой странице';
    const history=$('history-list'); history.replaceChildren();
    if(!app.data.history.length) history.append(node('p','Пока нет апгрейдов. Здесь появится результат каждой завершённой ставки.','empty-state'));
    for(const entry of app.data.history) {
      const row=node('div',undefined,'history-row');
      const state=node('div',undefined,'state '+entry.state);
      state.append(node('span',entry.state==='won'?'✓ Успех':'× Неудача'),node('small',`x${entry.multiplier}`));
      const detail=node('div'); const skin=app.data.catalog.find((s)=>s.code===entry.target_code);
      detail.append(node('strong',skin?`${skin.name} · ${skin.wear}`:entry.target_code),node('small',new Date(entry.resolved_at*1000).toLocaleString('ru-RU')),node('small',entry.operation_id));
      const price=node('div',undefined,'price');price.append(node('span',rubles(entry.stake_price)),node('small',entry.state==='won'?`→ ${rubles(entry.target_price)}`:'Ставка потеряна'));
      row.append(state,detail,price);history.append(row);
    }
  }

  function tab(name, focus=false) {
    root.querySelectorAll('[data-upgrade-tab]').forEach((button)=>{
      const active=button.dataset.upgradeTab===name; button.setAttribute('aria-selected',String(active)); button.tabIndex=active?0:-1;
      if(active && focus) button.focus();
      $(`${button.dataset.upgradeTab}-panel`).hidden=!active;
    });
  }

  function readPending() {
    try {
      const raw=sessionStorage.getItem(storageKey());
      if(!raw) return;
      const pending=JSON.parse(raw);
      if(typeof pending.operation_id==='string' && /^[a-f0-9]{24}$/.test(pending.operation_id)) {
        app.pending=pending;
        if([3,5].includes(pending.multiplier)) app.multiplier=pending.multiplier;
        message('Предыдущая ставка ожидает результата. Нажми «Получить результат повторно».');
      }
    } catch {message('Хранилище браузера недоступно. Не закрывай окно во время ставки.',true);}
  }

  async function load(offset=0, recovering=false) {
    const data=await api('state',{offset}); app.data=data;
    if(app.stake && !data.inventory.some((s)=>s.id===app.stake.id)) {app.stake=null;app.target=null;}
    if(recovering || !app.pending) readPending();
    if(!app.pending) message(data.demo?'Демо подключено. Тестовая база отделена от рабочего бота.':'Инвентарь подключён. Выбери предмет ставки.');
    render();
  }

  async function preview() {
    if(app.pending) {await resolve();return;}
    if(app.busy || !app.stake || !app.target) return;
    app.busy=true; render();
    try {
      const data=await api('quote',{stake_id:app.stake.id,multiplier:app.multiplier,target_code:app.target.code});
      app.quote=data.quote;
      const summary=$('quote-summary'); summary.replaceChildren();
      for(const [title,value] of [['Ставка',`${data.stake.name} · ${data.stake.wear} / ${rubles(data.quote.stake_price)}`],['Награда',`${data.target.name} · ${data.target.wear} / ${rubles(data.quote.target_price)}`],['Шанс',`1 из ${data.quote.multiplier} (${data.quote.multiplier===3?'≈ 33,33%':'20%'})`]]) {
        const row=node('div',undefined,'quote-line');row.append(node('span',title),node('strong',value));summary.append(row);
      }
      summary.append(node('p','Подтверждение действует 5 минут.','wear'));
      $('confirm-dialog').showModal();
    } catch(err) {message(err.message,true);} finally {app.busy=false;render();}
  }

  async function cancel() {
    if(app.busy) return;
    const quote=app.quote; if(!quote) {$('confirm-dialog').close();return;}
    app.busy=true; $('cancel-button').disabled=true; $('confirm-button').disabled=true;
    try {
      await api('cancel',{operation_id:quote.operation_id}); app.quote=null; $('confirm-dialog').close();
      message('Подтверждение отменено. Скин не списан.');
    } catch(err) {message(err.message,true);} finally {app.busy=false; $('cancel-button').disabled=false; $('confirm-button').disabled=false;render();}
  }

  function tone(frequency, delay=0, duration=.12) {
    if(!app.sound || !app.audio || app.audio.state !== 'running') return;
    const ctx=app.audio, oscillator=ctx.createOscillator(), gain=ctx.createGain();
    oscillator.type='sine'; oscillator.frequency.value=frequency;
    const start=ctx.currentTime+delay;
    gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(.09,start+.015);gain.gain.exponentialRampToValueAtTime(.001,start+duration);
    oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start(start);oscillator.stop(start+duration+.02);
  }

  async function animateResult(result) {
    // Only a reveal of the persisted server outcome. There is no browser RNG.
    const end=result.status==='won'?180/result.multiplier:220;
    tone(360,0,.12);tone(440,.13,.12);
    if(!reduced.matches) {
      const animation=$('pointer').animate([{transform:'rotate(0deg)'},{transform:`rotate(${1440+end}deg)`}],{duration:2600,easing:'cubic-bezier(.12,.64,.15,1)',fill:'forwards'});
      // Some embedded browsers suspend the compositor while keeping JS alive.
      // The saved result must never depend on an animation finishing.
      await Promise.race([animation.finished.catch(() => {}), new Promise((done)=>setTimeout(done,2800))]);
      $('pointer').style.transform=`rotate(${end}deg)`;animation.cancel();
    } else {$('pointer').style.transform=`rotate(${end}deg)`;}
    if(result.status==='won') {tone(523,0,.22);tone(659,.11,.22);tone(784,.22,.35);}
    else {tone(220,0,.2);tone(165,.14,.24);}
    try {tg?.HapticFeedback?.notificationOccurred(result.status==='won'?'success':'error');} catch {}
  }

  async function resolve() {
    if(app.busy) return;
    if(!app.pending) {
      if(!app.quote) return;
      // Persist only the already explicitly confirmed operation, never initData.
      const pending={operation_id:app.quote.operation_id,multiplier:app.quote.multiplier};
      try {sessionStorage.setItem(storageKey(),JSON.stringify(pending));} catch {message('Нельзя безопасно сохранить операцию. Ставка не отправлена. Разреши хранилище и попробуй снова.',true);return;}
      app.pending=pending; app.quote=null; $('confirm-dialog').close();
    }
    app.busy=true; root.classList.add('ug-resolving');render();message('Получаем результат сервера. Не закрывай окно.');
    let settled=false;
    try {
      const data=await api('resolve',{operation_id:app.pending.operation_id}); settled=true;
      app.multiplier=data.result.multiplier;render();
      try { await animateResult(data.result); } catch { /* Persisted result takes priority over animation/audio. */ }
      const won=data.result.status==='won';
      $('result-sign').textContent=won?'↗':'×';$('result-sign').classList.toggle('lost',!won);
      $('result-title').textContent=won?'Апгрейд успешен!':'В этот раз — неудача';
      $('result-item').replaceChildren();
      if(won && data.target) {const item=node('div',undefined,'item landed');item.append(itemView(data.target));$('result-item').append(item);}
      $('result-copy').textContent=won?'Награда уже добавлена в существующий инвентарь бота.':'Поставленный скин потерян. Новый предмет не выдан.';
      $('operation-label').textContent=`Операция ${data.result.operation_id}`;
      try {sessionStorage.removeItem(storageKey());} catch {}
      app.pending=null; app.stake=null; app.target=null;
      $('result-dialog').showModal();
      message(won?'Награда добавлена в инвентарь.':'Операция завершена. Ставка потеряна.');
      try {await load();} catch {message('Результат сохранён. Не удалось обновить список — нажми «Обновить инвентарь».',true);}
    } catch(err) {
      if(err.status===409 && !settled) {
        try {sessionStorage.removeItem(storageKey());} catch {}
        app.pending=null;
      }
      message(err.message+(app.pending?' Нажми «Получить результат повторно».':''),true);
    } finally {app.busy=false;root.classList.remove('ug-resolving');render();}
  }

  root.querySelectorAll('[data-upgrade-tab]').forEach((b,index,buttons)=>{
    b.addEventListener('click',()=>tab(b.dataset.upgradeTab));
    b.addEventListener('keydown',(e)=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;tab(buttons[next].dataset.upgradeTab,true);}});
  });
  root.querySelectorAll('[data-multiplier]').forEach((b)=>b.addEventListener('click',()=>{if(app.busy||app.pending)return;app.multiplier=Number(b.dataset.multiplier);app.target=null;app.picker='target';render();}));
  function pick(name){if(app.busy||app.pending)return;app.picker=name;render();$('picker-title').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});}
  $('pick-inventory').addEventListener('click',()=>pick('inventory'));$('pick-target').addEventListener('click',()=>pick('target'));
  $('stake-slot').addEventListener('click',()=>pick('inventory'));$('target-slot').addEventListener('click',()=>pick('target'));
  $('upgrade-button').addEventListener('click',preview);$('confirm-button').addEventListener('click',resolve);
  $('cancel-button').addEventListener('click',cancel);$('close-dialog').addEventListener('click',cancel);
  $('confirm-dialog').addEventListener('cancel',(e)=>{e.preventDefault();cancel();});
  $('result-close').addEventListener('click',()=>{$('result-dialog').close();tab('upgrade');});
  $('result-inventory').addEventListener('click',()=>{$('result-dialog').close();tab('inventory');});
  async function refresh(offset=0,recovering=false){if(app.busy)return;app.busy=true;render();try{await load(offset,recovering);}catch(err){message(err.message,true);}finally{app.busy=false;render();}}
  $('refresh').addEventListener('click',()=>refresh());
  $('next').addEventListener('click',()=>refresh(app.data.inventory_offset+20));$('previous').addEventListener('click',()=>refresh(Math.max(0,app.data.inventory_offset-20)));
  $('inventory-next').addEventListener('click',()=>refresh(app.data.inventory_has_more?app.data.inventory_offset+20:0));
  $('sound').addEventListener('click',async()=>{
    try {
      if(!app.audio){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error('unsupported');app.audio=new Audio();}
      await app.audio.resume();app.sound=!app.sound;$('sound').setAttribute('aria-pressed',String(app.sound));$('sound').setAttribute('aria-label',app.sound?'Выключить звук':'Включить звук');$('sound').querySelector('span').textContent=app.sound?'Вкл.':'Выкл.';tone(523,0,.12);
    }catch{message('Звук недоступен в этом браузере. Апгрейдер работает без него.',true);}
  });
  function activate() {
    if (root.classList.contains('hidden') || started) return;
    if (window.YooSponsor && !window.YooSponsor.allowed) return;
    if (!tg?.initData) { message('Открой приложение из Telegram-бота, чтобы увидеть свои скины.'); return; }
    started = true;
    refresh(0, true);
  }
  document.addEventListener('upgrade-tab', activate);
  document.addEventListener('sponsor-access', activate);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { try { app.audio?.suspend(); } catch {} }
    else activate();
  });
  render(); activate();
})();

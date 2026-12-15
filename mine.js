/* No client roll: every visible reward comes from a committed server receipt. */
(function () {
  'use strict';
  window.createMine = function ({api, telegram, sounds}) {
    const $ = id => document.getElementById(id), board=$('mine-board'), status=$('mine-status');
    const tab=document.querySelector('[data-tab="mine"]'), refreshButton=$('mine-refresh');
    const tr = text => window.YooLocaleEnglish?.translate(text) ?? text;
    let snapshot=null, busy=false, visible=false, pending=null, highlightTimer=0, resetTimer=0;
    const buttons=[];
    const storageKey='yooskins.mine.pending.v1';
    // An unacknowledged request survives reloads. Its ID never changes on a network retry.
    try { const p=JSON.parse(localStorage.getItem(storageKey)); if(p && /^[a-f0-9]{32}$/.test(p.request_id) && /^\d{4}-\d{2}-\d{2}$/.test(p.day) && Number.isInteger(p.cell) && p.cell>=0 && p.cell<12) pending=p; } catch (_) { /* Storage is optional. */ }
    function savePending(value) { pending=value; try { if(value) localStorage.setItem(storageKey,JSON.stringify(value)); else localStorage.removeItem(storageKey); } catch (_) { /* In-memory retry remains available. */ } }
    function message(text) { status.textContent=tr(text); }
    function draw() {
      const allowed=window.YooSponsor?.allowed !== false;
      for(let i=0;i<buttons.length;i++) {
        const button=buttons[i], result=snapshot?.dug.find(d=>d.cell===i);
        button.classList.toggle('dug',Boolean(result)); button.classList.toggle('rare',result?.reward===10);
        button.disabled=busy || !allowed || !snapshot || snapshot.status!=='available' || Boolean(result) || Boolean(pending && pending.cell!==i);
        button.textContent=result ? result.reward ? '+'+result.reward+' 🎟' : '·' : '';
        button.setAttribute('aria-label',result ? tr('Раскопано')+' '+(i+1)+': '+result.reward+' 🎟' : tr('Копать ячейку')+' '+(i+1));
      }
      $('mine-attempts').textContent=snapshot ? tr('Раскопок осталось:')+' '+snapshot.remaining+' / 3' : tr('Проверяем попытки…');
      $('mine-total').textContent='+'+(snapshot?.total||0)+' 🎟';
      refreshButton.disabled=busy;
      refreshButton.textContent=tr(pending ? 'Проверить результат раскопки' : 'Обновить шахту');
    }
    function render(data) {
      if(!data || !Array.isArray(data.dug) || !['available','no_giveaway','join','exhausted'].includes(data.status)) throw new Error(tr('Не удалось загрузить шахту.'));
      snapshot=data;
      clearTimeout(highlightTimer); clearTimeout(resetTimer);
      const left=(data.highlight_until-data.server_time)*1000;
      tab.classList.toggle('mine-new',left>0);
      if(left>0) highlightTimer=setTimeout(()=>tab.classList.remove('mine-new'), Math.min(left,2147483647));
      const wait=Math.max(1000,(data.reset_at-data.server_time)*1000+1000);
      if(visible) resetTimer=setTimeout(()=>refresh(),Math.min(wait,2147483647));
      message(pending ? 'Связь прервалась? Проверь сохранённый результат — вторая попытка не спишется.' : {
        available:'Выбери любую ячейку. Билеты начисляются сразу в розыгрыш.',
        no_giveaway:'Сейчас нет открытого розыгрыша. Все попытки сохранены.',
        join:'Вступи в розыгрыш через бота, затем обнови шахту. Попытки сохранены.',
        exhausted:'На сегодня всё. Новые три раскопки — в 00:00 UTC (03:00 МСК).',
      }[data.status]);
      draw();
    }
    async function call(payload) {
      if(!telegram?.initData) throw new Error(tr('Открой шахту через бота в Telegram.'));
      const response=await fetch(api.replace(/\/$/,'')+'/api/mine', {
        method:'POST', cache:'no-store', headers:{'Content-Type':'application/json','ngrok-skip-browser-warning':'1'},
        body:JSON.stringify({initData:telegram.initData,...payload}), signal:AbortSignal.timeout(12000),
      });
      const data=await response.json();
      if(!response.ok || data.error) { const e=new Error(data.error || tr('Не удалось загрузить шахту.')); e.definitive=response.status===409; throw e; }
      return data;
    }
    async function refresh() {
      if(busy || window.YooSponsor?.allowed===false) return;
      busy=true; draw();
      try { const data=await call({action:'state'}); render(data.mine); }
      catch(e) { snapshot=null; message(e.message); }
      finally { busy=false; draw(); }
    }
    async function dig(cell) {
      if(busy || window.YooSponsor?.allowed===false) return;
      if(!pending && (!snapshot || snapshot.status!=='available')) return;
      busy=true;
      if(!pending) {
        const bytes=crypto.getRandomValues(new Uint8Array(16));
        savePending({request_id:Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join(''),day:snapshot.day,cell});
      }
      const attempt={...pending}, button=buttons[attempt.cell];
      draw(); message('Копаем…');
      sounds?.unlock?.(); sounds?.mineHit?.(); button.classList.add('digging');
      try {
        const data=await call({action:'dig',...attempt});
        const r=data.result;
        if(!r || r.request_id!==attempt.request_id || r.cell!==attempt.cell || ![0,2,5,10].includes(r.reward)) throw new Error(tr('Не удалось подтвердить результат.'));
        savePending(null); render(data.mine);
        message(r.reward ? tr('Найдено билетов:')+' +'+r.reward+' 🎟. '+tr('Начислено в розыгрыш.') : 'Здесь только порода. Попробуй другую ячейку.');
        if(visible && !document.hidden) { sounds?.mineReward?.(r.reward); try { telegram?.HapticFeedback?.notificationOccurred?.(r.reward ? 'success':'warning'); } catch(_) { /* Optional haptics. */ } }
        document.dispatchEvent(new CustomEvent('mine-complete'));
      } catch(e) {
        if(e.definitive) { savePending(null); snapshot=null; }
        message(e.definitive ? e.message : 'Не удалось проверить раскопку. Нажми «Проверить результат раскопки» — повторно попытка не спишется.');
      } finally { button.classList.remove('digging'); busy=false; draw(); }
    }
    for(let i=0;i<12;i++) { const button=document.createElement('button'); button.type='button'; button.className='mine-cell'; button.addEventListener('click',()=>dig(i)); buttons.push(button); board.append(button); }
    refreshButton.addEventListener('click',()=>pending ? dig(pending.cell) : refresh());
    document.addEventListener('sponsor-access',e=>{ draw(); if(e.detail.allowed) refresh(); });
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) clearTimeout(resetTimer); else if(visible) refresh(); });
    new MutationObserver(()=>draw()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    draw();
    if(window.YooSponsor?.allowed) refresh();
    return { setVisible(value) { visible=value; clearTimeout(resetTimer); if(value) refresh(); }, refresh };
  };
})();

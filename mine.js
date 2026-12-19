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
    function message(text,reward=0) {
      status.textContent=tr(text);
      status.classList.toggle('found',reward>0);
      status.classList.toggle('jackpot',reward===10);
    }
    function onScreen() { return visible && !document.hidden && window.YooSponsor?.allowed!==false; }
    function validState(data) {
      return data && Array.isArray(data.dug) && typeof data.day==='string' &&
        ['available','no_giveaway','join','exhausted'].includes(data.status) &&
        data.dug.every(d=>d && Number.isInteger(d.cell) && d.cell>=0 && d.cell<12 && [0,2,5,10].includes(d.reward));
    }
    const local=(ru,en)=>document.documentElement.lang==='en'?en:ru;
    function sampleCell(data){
      const free=buttons.map((_,i)=>i).filter(i=>!data.dug.some(d=>d.cell===i));
      let hash=2166136261;
      for(const c of data.day+':'+data.dug.map(d=>d.cell).join('.')+':'+(telegram?.initDataUnsafe?.user?.id||0)){
        hash=Math.imul(hash^c.charCodeAt(0),16777619);
      }
      return free[(hash>>>0)%free.length];
    }
    function paintSonar(){
      const panel=$('mine-sonar');
      if(!panel)return;
      panel.hidden=snapshot?.status!=='available';
      if(panel.hidden)return;
      const target=sampleCell(snapshot);
      const row=Math.floor(target/3),col=target%3;
      $('mine-sonar-readings').textContent='A  '+(row+col)+'     B  '+(row+2-col);
      $('mine-sonar-caption').textContent=local('Найди образец по двум датчикам. A и B в верхних углах показывают расстояние в шагах по горизонтали и вертикали.','Locate the sample. Sensors A and B in the top corners show distance in horizontal and vertical steps.');
    }
    function draw() {
      paintSonar();
      const allowed=window.YooSponsor?.allowed !== false;
      for(let i=0;i<buttons.length;i++) {
        const button=buttons[i], result=snapshot?.dug.find(d=>d.cell===i);
        button.classList.toggle('dug',Boolean(result)); button.classList.toggle('rare',result?.reward===10);
        button.disabled=busy || !allowed || !snapshot || snapshot.status!=='available' || Boolean(result) || Boolean(pending && pending.cell!==i);
        if(!art) button.textContent=result ? result.reward ? '+'+result.reward+' 🎟' : '·' : '⛏';
        button.setAttribute('aria-label',result ? tr('Раскопано')+' '+(i+1)+': '+result.reward+' 🎟' : tr('Копать ячейку')+' '+(i+1));
      }
      $('mine-attempts').textContent=snapshot ? tr('Раскопок осталось:')+' '+snapshot.remaining+' / 3' : tr('Проверяем попытки…');

      refreshButton.classList.toggle('retry',Boolean(pending && !busy));
      if(art) art.update(snapshot);
      else $('mine-total').textContent='+'+(snapshot?.total||0)+' 🎟';
      refreshButton.disabled=busy;
      refreshButton.textContent=tr(pending && !busy ? 'Проверить результат раскопки' : 'Обновить шахту');
    }
    function render(data) {
      if(!validState(data)) throw new Error(tr('Не удалось загрузить шахту.'));
      snapshot=data;
      document.dispatchEvent(new CustomEvent('mine-state'));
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
      if(!response.ok || data.error) { const e=new Error(data.error || tr('Не удалось загрузить шахту.')); e.status=response.status; e.code=data.code; e.definitive=response.status===409; throw e; }
      return data;
    }
    async function refresh() {
      if(busy || window.YooSponsor?.allowed===false) return;
      busy=true; draw();
      try { const data=await call({action:'state'}); render(data.mine); }
      catch(e) { snapshot=null; message(e.message); document.dispatchEvent(new CustomEvent('mine-state')); }
      finally { busy=false; draw(); }
    }
    async function dig(cell) {
      if(busy || window.YooSponsor?.allowed===false) return;
      if(!pending && (!snapshot || snapshot.status!=='available' || snapshot.dug.some(d=>d.cell===cell))) return;
      const sample=snapshot?.status==="available"?sampleCell(snapshot):null;
      const retry=Boolean(pending);
      busy=true;
      if(!pending) {
        const bytes=crypto.getRandomValues(new Uint8Array(16));
        savePending({request_id:Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join(''),day:snapshot.day,cell});
      }
      const attempt={...pending}, button=buttons[attempt.cell];
      draw(); message('Копаем…');
      button.classList.add('digging'); board.setAttribute('aria-busy','true');
      // Start the server transaction immediately. A retry retrieves the original
      // receipt without suggesting that another attempt was spent.
      const request=call({action:'dig',...attempt});
      try {
        let swing;
        if(onScreen()) {
          try {
            sounds?.unlock?.();
            if(!retry) swing=art?.strike(button);
          } catch(_) { art?.cleanup(); }
        }
        const [data]=await Promise.all([request,swing]);
        const r=data.result, state=data.mine;
        if(!validState(state) || !r || r.request_id!==attempt.request_id || r.cell!==attempt.cell ||
           r.day!==attempt.day || ![0,2,5,10].includes(r.reward) || state.day<attempt.day ||
           (state.day===r.day && !state.dug.some(d=>d.request_id===r.request_id && d.cell===r.cell && d.reward===r.reward)))
          throw new Error(tr('Не удалось подтвердить результат.'));
        savePending(null); render(state);
        if(state.day===r.day) {
          const note=r.reward ? tr('Найдено билетов:')+' +'+r.reward+' 🎟. '+tr('Начислено в розыгрыш.') :
            state.remaining ? tr('Здесь только порода. Попробуй другую ячейку.') : '';
          message(note+(state.remaining?'':' '+tr('На сегодня всё. Новые три раскопки — в 00:00 UTC (03:00 МСК).')),r.reward);
          if(onScreen()) {
            try { art?.reveal(button,r.reward,!retry); sounds?.mineReward?.(r.reward); } catch(_) { /* Receipt is final. */ }
            try { telegram?.HapticFeedback?.notificationOccurred?.(r.reward ? 'success':'warning'); } catch(_) { /* Optional haptics. */ }
          }
        }
        if(!retry&&sample!=null){
          const detail=$('mine-sonar-result');
          if(detail)detail.textContent=sample===cell?local('Образец найден!','Sample located!'):local('Образец был в клетке ','The sample was in cell ')+(sample+1)+'.';
        }
        document.dispatchEvent(new CustomEvent('mine-complete'));
      } catch(e) {
        art?.cleanup();
        if(e.definitive) { savePending(null); snapshot=null; }
        message(e.definitive ? e.message : 'Не удалось проверить раскопку. Нажми «Проверить результат раскопки» — повторно попытка не спишется.');
      } finally { board.setAttribute('aria-busy','false'); button.classList.remove('digging'); busy=false; draw(); }
    }
    for(let i=0;i<12;i++) { const button=document.createElement('button'); button.type='button'; button.className='mine-cell'; button.addEventListener('click',()=>dig(i)); buttons.push(button); board.append(button); }
    let art=null;
    function mountArt() {
      if(art) return;
      try { art=window.createMineArt?.(board,buttons,sounds,telegram); } catch(_) { /* Use native buttons. */ }
      if(art) draw();
    }
    refreshButton.addEventListener('click',()=>pending ? dig(pending.cell) : refresh());
    document.addEventListener('sponsor-access',e=>{ draw(); if(e.detail.allowed) refresh(); else art?.cleanup(); });
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) { clearTimeout(resetTimer); art?.cleanup(); } else if(visible) refresh(); });
    new MutationObserver(()=>draw()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    draw();
    if(window.YooSponsor?.allowed) refresh();
    return {
      echoState:()=>snapshot?.echo,
      async echoCall(payload) {
        const {echo}=await call(payload);
        if(snapshot?.echo && echo && Number.isInteger(echo.earned) && (!echo.day || echo.day===snapshot.echo.day)){
          snapshot.echo.earned=echo.earned;
          snapshot.echo.status=echo.earned>=3?'claimed':echo.practice?'practice':'available';
          for(const key of ['best','ore_balance','ore_today','ore_limit']) if(Number.isFinite(echo[key])) snapshot.echo[key]=echo[key];
        }
        return echo;
      },
      setVisible(value) { visible=value; clearTimeout(resetTimer); if(value) { mountArt(); refresh(); } else art?.cleanup(); }, refresh };
  };
})();

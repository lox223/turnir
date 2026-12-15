/* The signed session owns every inventory query. No user_id from the DOM is sent. */
(function () {
  'use strict';
  window.createPrizeWallet=function({api,telegram,catalog}) {
    const tr=t=>window.YooLocaleEnglish?.translate(t) ?? t;
    const money=k=>(Number(k||0)/100).toFixed(2).replace('.',',')+' ₽';
    const dialog=document.createElement('dialog'); dialog.id='prizes-dialog'; dialog.setAttribute('aria-labelledby','pw-title');
    dialog.innerHTML=`<header class="pw-header"><h2 id="pw-title">Мои призы</h2><button type="button" id="pw-close" aria-label="Закрыть">✕</button></header>
      <div class="pw-inner"><p id="pw-status" role="status" aria-live="polite"></p>
      <div id="pw-content" hidden><span>Баланс</span><strong class="pw-balance" id="pw-balance"></strong>
      <p class="pw-caption">Баланс, пополнить невозможно, платных открытий нет.</p>
      <p class="pw-note" id="pw-minimum"></p>
      <section class="pw-section"><h3>Твои призы</h3><ul class="pw-list" id="pw-items"></ul><p id="pw-empty" class="pw-note">Пока нет призов. Выигрывай их в бесплатных кейсах.</p></section>
      <form id="pw-form" class="pw-section"><label for="pw-trade">Трейд-ссылка Steam</label>
      <input id="pw-trade" type="url" maxlength="256" placeholder="https://steamcommunity.com/tradeoffer/new/?partner=…&token=…" autocomplete="off" spellcheck="false" inputmode="url">
      <details class="pw-note"><summary>Где взять трейд-ссылку?</summary><p>Steam → Инвентарь → Предложения обмена → Кто может отправлять мне предложения обмена? Скопируй ссылку внизу страницы.</p></details>
      <div class="pw-actions"><button type="button" id="pw-save">Сохранить ссылку</button><button type="submit" id="pw-withdraw">Вывести в Steam</button></div>
      <div id="pw-confirmation" hidden><p id="pw-confirm-text"></p><p id="pw-confirm-url"></p><div class="pw-actions"><button type="button" id="pw-confirm">Подтвердить вывод</button><button type="button" id="pw-cancel">Отмена</button></div></div></form>
      <section class="pw-section"><h3>Заявки на вывод</h3><ul class="pw-list" id="pw-requests"></ul><p class="pw-note" id="pw-no-requests">Заявок пока нет.</p></section>
      <p class="pw-note">Вывод бесплатный. Администратор проверяет заявку и отправляет обмен в течение 72 часов. Никому не плати за получение приза.</p>
      <a id="pw-contact" hidden target="_blank" rel="noopener noreferrer">Связаться с администратором</a></div>
      <button type="button" id="pw-refresh">Обновить призы</button></div>`;
    document.body.append(dialog);
    const $=id=>dialog.querySelector('#'+id), trade=$('pw-trade');
    let wallet=null,busy=false,opener=null,prepared=null,requestId=null,uncertain=false;
    const key='prize-withdraw.v1.'+String(telegram?.initDataUnsafe?.user?.id||'session');
    try { const id=sessionStorage.getItem(key); if(/^[a-f0-9]{32}$/.test(id||'')) {requestId=id;uncertain=true;} } catch(_) { /* Storage optional. */ }
    function id(clear=false) {
      if(clear) {requestId=null;uncertain=false;} else if(!requestId) requestId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
      try { if(requestId) sessionStorage.setItem(key,requestId);else sessionStorage.removeItem(key); } catch(_) { /* Same-page retries still work. */ }
      return requestId;
    }
    function status(text) {$('pw-status').textContent=tr(text);}
    function controls() {
      const locked=busy||window.YooSponsor?.allowed===false;
      $('pw-refresh').disabled=locked;
      $('pw-save').disabled=locked||!wallet||Boolean(wallet.pending)||uncertain;
      $('pw-withdraw').disabled=locked||!wallet?.can_withdraw;
      $('pw-confirm').disabled=locked||!prepared;
      trade.disabled=locked||Boolean(wallet?.pending)||Boolean(uncertain&&prepared);
      $('pw-cancel').disabled=busy||uncertain;
    }
    async function call(payload) {
      if(!telegram?.initData) throw Error(tr('Открой приложение заново через бота в Telegram.'));
      const response=await fetch(api.replace(/\/$/,'')+'/api/prizes',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','ngrok-skip-browser-warning':'1'},body:JSON.stringify({initData:telegram.initData,...payload}),signal:AbortSignal.timeout(12000)});
      const data=await response.json();
      if(!response.ok||data.error) {const e=Error(data.error||tr('Не удалось загрузить призы.'));e.definitive=response.status===409;throw e;}
      if(!data.wallet||!Array.isArray(data.wallet.items)||!Array.isArray(data.wallet.requests)) throw Error(tr('Не удалось загрузить призы.'));
      return data;
    }
    function line(title,detail,price,image) {
      const li=document.createElement('li');li.className='pw-item';
      if(image) {const img=document.createElement('img');img.src=image;img.alt='';img.loading='lazy';li.append(img);}
      const box=document.createElement('div'),name=document.createElement('strong'),small=document.createElement('small'),amount=document.createElement('b');
      name.textContent=title;small.textContent=detail;amount.textContent=money(price);box.append(name,small);li.append(box,amount);return li;
    }
    function render(data) {
      wallet=data.wallet;$('pw-content').hidden=false;
      $('pw-balance').textContent=money(wallet.balance);
      $('pw-minimum').textContent=tr('Бесплатный вывод от')+' '+money(wallet.minimum)+'. '+(wallet.pending?tr('Заявка на проверке:')+' #'+wallet.pending.id:wallet.can_withdraw?tr('Можно вывести весь доступный баланс.'):tr('До вывода осталось:')+' '+money(Math.max(0,wallet.minimum-wallet.balance)));
      if(wallet.pending) {id(true);prepared=null;$('pw-confirmation').hidden=true;}
      if(!uncertain || !prepared) trade.value=wallet.trade_url||'';
      if(uncertain && !prepared && trade.value) prepared=trade.value;
      $('pw-items').replaceChildren();
      wallet.items.forEach(item=>{
        const art=catalog.find(p=>p.code===item.code)?.img;
        $('pw-items').append(line(item.name,(item.wear?tr(item.wear)+' · ':'')+tr(item.status==='held'?'Доступно к выводу':'В заявке'),item.price,art));
      });
      $('pw-empty').hidden=wallet.items.length>0;
      $('pw-requests').replaceChildren();
      const labels={pending:'На проверке',sent:'Выдано',rejected:'Отклонено'};
      wallet.requests.forEach(r=>$('pw-requests').append(line('#'+r.id,tr(labels[r.status]||r.status),r.total)));
      $('pw-no-requests').hidden=wallet.requests.length>0;
      const contact=data.admin_contact;
      $('pw-contact').hidden=!/^@[A-Za-z0-9_]{5,32}$/.test(contact||'');
      if(!$('pw-contact').hidden) $('pw-contact').href='https://t.me/'+contact.slice(1);
      controls();
    }
    async function refresh() {
      if(busy||window.YooSponsor?.allowed===false)return;
      busy=true;controls();status('Загружаем призы…');
      try {render(await call({action:'state'}));status(uncertain?'Проверь результат последнего вывода перед новой заявкой.':'');}
      catch(e) {wallet=null;$('pw-content').hidden=true;status(e.message);}
      finally {busy=false;controls();}
    }
    function validTrade() {
      const value=trade.value.trim();
      if(!/^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=\d{1,12}&token=[A-Za-z0-9_-]{6,16}$/.test(value))throw Error(tr('Вставь полную трейд-ссылку Steam.'));
      return value;
    }
    async function save() {
      if(busy||uncertain||window.YooSponsor?.allowed===false)return;
      let url;try {url=validTrade();}catch(e){status(e.message);trade.focus();return;}
      busy=true;controls();
      try {render(await call({action:'save_trade',trade_url:url}));status('Трейд-ссылка сохранена.');}
      catch(e){status(e.message);}finally{busy=false;controls();}
    }
    function prepare(event) {
      event.preventDefault();if(busy||!wallet?.can_withdraw)return;
      try {prepared=uncertain ? prepared||validTrade() : validTrade();}
      catch(e){status(e.message);trade.focus();return;}
      $('pw-confirm-text').textContent=tr('Создать заявку на весь баланс:')+' '+money(wallet.balance)+'?';
      $('pw-confirm-url').textContent=prepared;
      $('pw-confirmation').hidden=false;controls();$('pw-confirm').focus();
    }
    async function submit() {
      if(busy||!prepared||window.YooSponsor?.allowed===false)return;
      busy=true;controls();
      try {
        const data=await call({action:'withdraw',trade_url:prepared,request_id:id()});
        id(true);prepared=null;$('pw-confirmation').hidden=true;render(data);
        status(tr('Заявка создана:')+' #'+data.withdrawal_id+'. '+tr('Ожидай проверки администратора.'));
        document.dispatchEvent(new CustomEvent('prize-wallet-updated'));
      } catch(e) {
        if(e.definitive){id(true);prepared=null;$('pw-confirmation').hidden=true;status(e.message);}
        else {uncertain=true;status('Связь прервалась. Повтори подтверждение: новая заявка не создастся.');}
      } finally {busy=false;controls();}
    }
    $('pw-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{opener?.focus?.();});
    $('pw-refresh').addEventListener('click',refresh);$('pw-save').addEventListener('click',save);
    $('pw-form').addEventListener('submit',prepare);$('pw-confirm').addEventListener('click',submit);
    $('pw-cancel').addEventListener('click',()=>{if(uncertain)return;prepared=null;$('pw-confirmation').hidden=true;controls();});
    trade.addEventListener('input',()=>{if(!uncertain){prepared=null;$('pw-confirmation').hidden=true;controls();}});
    document.addEventListener('sponsor-access',()=>{controls();if(window.YooSponsor?.allowed===false&&dialog.open)dialog.close();});
    return {open(event){event?.preventDefault?.();if(window.YooSponsor?.allowed===false)return;opener=document.activeElement;if(!dialog.open)dialog.showModal();refresh();}};
  };
})();

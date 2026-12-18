/* Original vector art for the ticket mine. The art layer receives only a cell
   index until the server has confirmed the result. Coordinates are CSS pixels. */
(() => {
  'use strict';
  const svg = (box, content, cls='', stretch=false) =>
    `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false" ${stretch?'preserveAspectRatio="none"':''}>${content}</svg>`;
  const paths = parts => parts.map(([color,d])=>`<path fill="#${color}" d="${d}"/>`).join('');
  const gradient = (id,colors,x='0%',y='100%') =>
    `<linearGradient id="${id}" x2="${x}" y2="${y}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
  const sparkle = (x,y,s) => `<path fill="#fff3b4" transform="translate(${x} ${y}) scale(${s})" d="M0 -10 1.8 -2 8 0 1.8 2 0 10 -1.8 2 -8 0 -1.8 -2Z"/>`;

  // Pick pivot is the grip at (64,118), point of contact is (4,59).
  const pick = svg('0 0 128 144',`
    <defs>
      ${gradient('ore-steel',['e8ffff','b3e1ff','6187a8','395676','1a2c46'])}
      ${gradient('ore-gold',['fff3ac','ffbc30','e38416','8d4515'],'95%','12%')}
      ${gradient('ore-wood',['8d3f18','f49432','ffcd62','c16a27','803a1e'],'100%','0%')}
    </defs>
    <path d="M55 8 59 4 71 5 74 9 71 135 66 141 56 139 53 135Z" stroke="#111a24" stroke-width="4" fill="url(#ore-wood)"/>
    ${paths([
      ['ffeb96','M58 44 61 43 59 95 57 98Z'],['753619','M68 57 67 86 65 79Z M61 73 63 58 63 69Z'],
      ['172532','M53 88 73 83 73 132 55 136 52 132Z'],
      ['476780',Array.from({length:5},(_,i)=>'M54 '+(90+9*i)+'l18 -5v6l-18 5Z').join(' ')],
      ['86a8b7',Array.from({length:5},(_,i)=>'M55 '+(90+9*i)+'l16 -4 -16 6Z').join(' ')],
      ['2a4057','M68 87 73 85 72 128 66 131Z'],
    ])}
    <path d="M52 87 74 82 73 89 52 94Z M52 131 73 126 73 134 69 139 56 141 52 138Z" fill="url(#ore-gold)" stroke="#4e2f1e" stroke-width="1.5"/>
    <path d="M4 59Q14 20 52 15L74 14Q104 15 124 44L119 49Q98 35 74 38L51 39Q27 40 4 59Z" fill="url(#ore-steel)" stroke="#101c2c" stroke-width="4" stroke-linejoin="round"/>
    ${paths([
      ['e8fbff','M4 59 Q16 18 58 15 L56 20 Q20 23 4 59 M72 15Q104 15 124 44 Q100 23 73 20Z'],
      ['7394b7','M17 42 39 22 52 20 51 24 33 32Z M74 18 92 22 113 37 89 27 75 25Z'],
      ['243c56','M12 52 35 35 52 32 52 39Q25 41 4 59Z M73 30 Q101 29 120 46 L119 49 Q99 35 74 38Z'],
      ['b7dbf4','M5 58Q23 34 48 32L49 35Q25 38 5 58 M79 33Q101 33 119 48 Q97 36 78 36Z'],
      ['ffffff','M4 59 15 40 29 31Z M99 23 113 33 123 43Z'],
      ['192d45','M43 17 51 14 82 14 85 36 77 40 73 49 53 49 46 39Z'],
    ])}
    <path fill="url(#ore-gold)" stroke="#482c1c" stroke-width="2" d="M48 13 54 9 74 9 80 13 79 38 72 45 55 45 48 39Z"/>
    ${paths([['fff69e','M48 13 54 9 74 9 80 13 54 14 52 38 48 39Z'],['a35515','M78 14 79 38 72 45 56 45 73 40Z'],['1c3246','M64 15 75 26 64 39 53 26Z'],['5ee4ff','M64 19 71 26 64 34 57 26Z'],['bffaff','M64 19 57 26 65 26Z'],['2393c4','M65 26 71 26 64 34Z']])}
    ${sparkle(25,31,.85)}
  `, 'mine-pick');
  const crystal = paths([
    ['13557d','M0 0 -10 -28 -3 -46 7 -33 6 -4Z'],
    ['66fbff','M-10 -28 -3 -46 -2 -29Z'],['d4ffff','M-3 -46 7 -33 -2 -29Z'],
    ['28c6ec','M-10 -28 -2 -29 0 0Z'],['138cc9','M-2 -29 7 -33 0 0Z'],
    ['b8faff','M-10 -28 -7 -28 -2 -8Z'],['10395a','M-7 -8 0 -4 5 -11 8 1 -11 4Z']
  ]);
  const cluster = (x,y,s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <g transform="rotate(-27) scale(.7)">${crystal}</g>
    <g transform="rotate(12)">${crystal}</g>
    <g transform="translate(6 2) rotate(44) scale(.55)">${crystal}</g></g>`;
  const lamp = x=>`<g transform="translate(${x} 25)">
    <path d="M-3 -13V1H3V-13" fill="#19222b" stroke="#080f18" stroke-width="2"/>
    <circle r="56" cy="10" fill="url(#ore-aura)"/>
    <path fill="#362521" stroke="#110f14" stroke-width="2" d="M-12 4 -8 -2 7 -2 12 4 9 6 8 24 11 27 11 30 -11 30 -11 27 -8 24 -9 6Z"/>
    ${paths([['c27626','M-12 4 -8 -2 7 -2 12 4Z M-9 27 -7 24 7 24 10 27Z'],['ffb834','M-8 5H8L7 23H-7Z'],['fff8bc','M-5 5H5L4 22H-4Z'],['fff','M-3 6H2L2 17H-3Z']])}
    <circle class="mine-flame" r="31" cy="14" fill="url(#ore-aura)"/>
    </g>`;
  const frame = svg('0 0 360 412',`
    <defs>
      ${gradient('ore-frame',['b37a44','80502e','623a27','46281f'])}
      ${gradient('ore-post',['402824','85502d','af6a34','593221','382226'],'100%','0%')}
      ${gradient('ore-iron',['92aec3','486078','26364b'])}
      <radialGradient id="ore-aura"><stop stop-color="#ffce56" stop-opacity=".85"/><stop offset="1" stop-color="#f88216" stop-opacity="0"/></radialGradient>
      <g id="ore-frame-side">
        <path d="M0 9H21L19 385H1Z" stroke="#100f18" stroke-width="5" fill="url(#ore-post)"/>
        ${paths([['e39242','M15 49 19 40 15 132Z M11 217 16 173 12 286Z'],['3d261e','M7 155 12 115 7 196Z M8 315 13 278 9 328Z']])}
        <path d="M6 54 52 8 61 21 12 68Z" stroke="#261e20" stroke-width="3" fill="url(#ore-frame)"/>
        <path d="M0 106 21 105 22 121 0 120Z M0 282 20 281 21 298 0 299Z" stroke="#142231" stroke-width="2" fill="url(#ore-iron)"/>
        <circle cx="11" cy="113" r="3" stroke="#1b2835" stroke-width="2" fill="#859aad"/><circle cx="10" cy="290" r="3" stroke="#1b2835" stroke-width="2" fill="#859aad"/>
        ${cluster(10,386,.92)}${cluster(32,395,.62)}
        ${paths([['162538','M0 368 14 379 25 376 41 393 81 387 92 412H0Z'],['3e607b','M0 368 14 379 25 376 41 393 21 383 5 388Z'],['28455b','M0 395 24 390 45 412H0Z']])}
      </g>
    </defs>
    <use href="#ore-frame-side"/><use href="#ore-frame-side" transform="translate(360) scale(-1 1)"/>
    <path d="M3 3H357V20L280 22 120 19 0 23Z" fill="url(#ore-frame)" stroke="#21191b" stroke-width="3"/>
    ${paths([['de9a51','M8 5H318L130 8H12Z'],['4e2b1d','M25 14 174 10 66 15Z M184 14 334 11 305 16Z']])}
    ${[20,78,282,340].map(x=>`<g transform="translate(${x})"><path d="M-9 1H9V22H-9Z" stroke="#14202c" stroke-width="2" fill="url(#ore-iron)"/><circle cy="11" r="4" stroke="#162b39" stroke-width="2" fill="#96aebb"/></g>`).join('')}
    <path fill="none" stroke="#071322" stroke-width="3" d="M48 13Q106 34 174 12Q246 35 312 13"/>
    ${lamp(33)}${lamp(327)}
    <path fill="#0c1421" d="M20 411 100 387H260L340 411Z"/>
    ${[390,397,407].map((y,i)=>`<path stroke="#4a332a" stroke-width="${3+i}" d="M${85-18*i} ${y}H${275+18*i}"/>`).join('')}
    <path stroke="#8098a8" stroke-width="4" fill="none" d="M138 386 94 414 M222 386 266 414"/>
    <path stroke="#243449" stroke-width="3" fill="none" d="M145 386 101 414 M215 386 259 414"/>
  `, 'mine-frame',true);

  // Each rock has a stable silhouette. These offsets depend on its position
  // only. Nobody, including this renderer, knows its contents before a dig.
  function rock(i) {
    const a=9+(i*7)%13, b=14+(i*11)%16, c=10+(i*5)%9, d=3+(i*5)%8;
    const seam = [
      'M31 4 41 22 37 29 48 45 32 30 35 23 25 6Z M39 26 58 19 65 21 55 22 37 29Z',
      'M97 27 72 35 59 32 43 45 56 29 73 31 94 21Z M60 32 54 22 59 8 58 22 64 32Z',
      'M23 70 35 50 42 46 47 28 48 48 39 52 33 68Z M44 45 59 51 77 43 61 55 42 48Z',
      'M61 3 54 17 61 24 48 36 39 35 23 48 39 31 48 31 56 24 50 17 54 3Z M56 24 64 38 59 44 66 40 66 36Z'
    ][i%4];
    const edge=`M3 ${b} ${a} 5 61 2 ${100-c} 6 98 ${a+2} 96 58 ${100-b} 72 ${c+9} 73 4 61Z`;
    const flakes = [[66,39],[36,25],[51,23],[66,51],[30,45],[57,53],[51,38],[31,26],[69,43],[46,45],[34,41],[65,28]][i];
    return svg('0 0 100 82',`
      <defs>${gradient('ore-face-'+i,['869cb0','506a80','30445f'],'30%')}${gradient('ore-edge-'+i,['b8d2da','6284a0','1c2a43'],'60%')}</defs>
      <g id="rock-face-${i}" transform="${i%5<2?'translate(100) scale(-1 1)':''}">
        <path d="M3 ${b} ${a} 11 85 12 98 ${a+3} 97 64 ${100-b} 79 ${c+9} 80 4 68Z" fill="#19273b" stroke="#07101d" stroke-width="3"/>
        <path fill="#243855" d="M6 57 42 60 ${c+9} 79 5 68Z"/>
        <path d="${edge}" fill="url(#ore-face-${i})" stroke="#111d31" stroke-width="1.5"/>
        <path d="M3 ${b} ${a} 5 61 2 ${100-c} 6 98 ${a+2} 86 31 78 17 45 ${d+5} 25 17 14 ${b+6}Z" fill="url(#ore-edge-${i})"/>
        ${paths([
          ['c2d7dd',`M3 ${b} ${a} 5 61 2 52 5 ${a+3} 8Z`],
          ['d5e6db',`M61 2 ${100-c} 6 95 ${a+1} ${99-c} 10Z`],
          ['385068',`M3 ${b} 14 ${b+6} 22 51 ${c+9} 73 4 61Z`],
          ['233854',`M4 61 22 51 37 63 67 57 86 48 96 58 ${100-b} 72 ${c+9} 73Z`],
          ['48627a',`M13 ${b+4} 27 41 22 51 9 58Z`],
          ['324861',`M98 ${a+2} 96 58 ${100-b} 72 82 53 86 31Z`],
          ['536e87','M86 31 78 17 59 12 69 36 82 53Z'],
          ['435c76','M24 50 53 54 62 45 80 53 65 57 37 63Z'],
          ['7992a8',`M25 17 45 ${d+5} 55 20 29 34Z`],
          ['91adbb',`M4 ${b} 6 ${b+4} 6 48Z M18 14 ${a+4} 10 34 8Z`],
          ['718da4','M22 51 39 62 33 60Z M69 56 82 51 80 54Z M74 18 86 26 83 21Z']
        ])}
        <path d="${seam}" fill="#b3d4de" opacity=".46" transform="translate(-1 1)"/>
        <path d="${seam}" fill="#23374d" opacity=".87"/>
        ${Array.from({length:9},(_,j)=>{
          const x=16+(j*19+i*17)%65, y=18+(j*37+i*13)%37;
          return `<path fill="${j%3?'#293954':'#c3d7e5'}" opacity=".44" d="M${x} ${y}l${j%4+1} -1 1 1 -2 1Z"/>`;
        }).join('')}
        <g transform="translate(${flakes.join(' ')}) rotate(${i%3*32-43})">
          ${paths([['19293c','M-12 0 -7 -4 -3 -3 1 -6 6 -6 8 2 0 5 -5 3 -9 5Z M6 6 13 3 15 7 11 10Z'],
            ['e88a23','M-10 0 -6 -3 -4 1 -9 3Z M-3 -2 2 -5 5 -5 6 1 0 3Z M8 6 13 5 13 7 11 8Z'],
            ['ffda61','M-10 0 -6 -3 -5 -1 -9 2Z M-3 -2 1 -5 5 -5 3 -1 0 2Z M8 6 13 5 11 7Z'],
            ['fff4c0','M-3 -2 1 -5 5 -5 0 -3Z M-10 0 -6 -3 -6 -2Z']])}
          ${sparkle(4,-4,.56)}
        </g>
      </g>`, 'mine-rock',true);
  }
  const cracks = svg('0 0 100 82',`
    <path d="M49 40 37 24 32 22 24 4 38 20 43 21 50 34 58 24 62 26 83 6 65 30 59 29 55 38 70 35 79 41 97 39 80 44 70 40 53 44 61 58 68 59 76 72 64 62 58 62 50 46 40 56 38 66 23 73 34 63 35 53 46 44 31 43 24 37 3 45 23 33 32 39Z"
      fill="#130f1a" stroke="#ffbb51" stroke-width="1"/>
    <path d="M35 32 48 38 63 28 55 40 69 48 52 44 46 57 46 44 30 47 43 41Z" fill="#ffca55"/>
    <path d="M44 39 53 35 56 42 50 47 44 44Z" fill="#fff5c3"/>
  `, 'mine-crack',true);
  const rubble = svg('0 0 64 32', paths([
    ['1e3046','M1 27 9 16 21 19 24 6 38 3 48 18 55 15 63 26 54 30 8 30Z'],
    ['526a80','M3 25 9 16 18 18 25 23 14 29Z M19 17 24 6 38 3 44 14 37 23 27 24Z M43 22 55 15 61 24 56 28Z'],
    ['829bad','M9 16 18 18 11 22 4 25Z M24 6 38 3 35 9 20 15Z M43 22 55 15 54 19Z'],
    ['31475d','M11 22 18 18 24 23 14 29Z M35 9 38 3 48 18 38 23Z M56 28 54 19 61 24Z'],
    ['768fa3','M25 25 31 22 37 27 32 30Z M8 8 12 6 14 10 10 11Z M50 9 51 6 56 7 55 11Z']
  ]),'mine-rubble');
  const ticket = svg('0 0 44 32',`
    <path d="M5 2H39Q42 2 42 5V12C35 12 35 20 42 20V27Q42 30 39 30H5Q2 30 2 27V20C9 20 9 12 2 12V5Q2 2 5 2Z" fill="#ffbf3d" stroke="#ffec96" stroke-width="2"/>
    <path d="M28 4V28" stroke="#b36117" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M17 7 20 13 26 14 21 18 22 24 17 21 11 24 12 18 8 14 14 13Z" fill="#a95615"/>
    <path d="M5 5H25" stroke="#ffe879" stroke-width="2"/>
  `,'mine-ticket');

  // Crystal colour and cluster size follow the confirmed reward.
  const shard = (x,y,angle,size) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
    <path d="M-9 -19 0 -32 8 -22 7 -3 0 1 -7 -3Z" fill="currentColor" stroke="#0a1730" stroke-width="1.5"/>
    <path d="M-8 -19 0 -30 -3 -17 -6 -4Z" fill="#fff" opacity=".8"/>
    <path d="M0 -30 7 -22 3 -18 -3 -17Z" fill="white" opacity=".45"/>
    <path d="M3 -18 7 -22 6 -4 0 0Z" fill="#322051" opacity=".56"/>
    <path d="M-7 -19 -3 -17 3 -18" stroke="#fff" fill="none"/></g>`;
  const findArt = reward => svg('0 0 72 44',
    '<ellipse cx="36" cy="38" rx="24" ry="3" fill="currentColor" opacity=".45"/>' +
    (reward===10 ? shard(24,38,-55,.65)+shard(48,38,53,.68) : '') +
    (reward>=5 ? shard(30,38,-25,.88)+shard(42,38,27,.83) : '') +
    shard(36,38,5,1.08)+sparkle(30,16,.55)+sparkle(51,10,.37),'mine-find');

  window.createMineArt = (board, buttons, sounds, telegram) => {
    const scene=board.parentElement, root=scene.closest('#tab-mine');
    const tool=root.querySelector('.mine-tool'), counter=root.querySelector('#mine-total');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const layer=document.createElement('div');
    layer.className='mine-fx'; layer.setAttribute('aria-hidden','true');
    root.append(layer);
    scene.insertAdjacentHTML('afterbegin',frame);
    tool.innerHTML=pick;
    // The moving tool reuses the docked tool's gradients (unique SVG IDs).
    const movingPick=pick.replace(/<defs>[\s\S]*?<\/defs>/,'');
    buttons.forEach((b,i)=>{
      b.innerHTML=rock(i)+cracks+'<span class="mine-result"></span>';
    });
    let lastTotal;
    function update(data) {
      buttons.forEach((b,i)=>{
        const find=data?.dug.find(d=>d.cell===i);
        const reward=find?.reward;
        const out=b.lastElementChild;
        const value=find?String(reward):'';
        if(out.dataset.value!==value) {
          out.dataset.value=value;
          out.innerHTML=!find?'':reward ? findArt(reward)+'<span class="mine-earned">+'+reward+ticket+'</span>' : rubble;
        }
        b.classList.toggle('empty',reward===0);
        b.classList.toggle('vein',reward===5);
      });
      root.querySelectorAll('.mine-charge i').forEach((el,i)=>el.classList.toggle('lit',i<(data?.remaining||0)));
      scene.classList.toggle('spent',data?.status==='exhausted');
      if(lastTotal!==data?.total) {
        lastTotal=data?.total;
        counter.innerHTML='+'+(lastTotal||0)+ticket;
      }
    }

    const ease=t=>1-(1-t)**3;
    const clamp=n=>Math.min(1,Math.max(0,n));
    const between=(a,b,t)=>a+(b-a)*t;
    const animations=new Set();
    function animate(el,frames,duration,delay=0) {
      const fx=el.animate(frames,{duration,delay,fill:'backwards',easing:'ease-out'});
      animations.add(fx);
      fx.onfinish=()=>{ animations.delete(fx); if(el.parentNode===layer) el.remove(); };
    }
    function sprite(name,x,y,content='') {
      const el=document.createElement('span');
      el.className='mine-'+name;
      el.style.left=x+'px'; el.style.top=y+'px';
      el.innerHTML=content;
      layer.append(el);
      return el;
    }
    function center(el) {
      const a=el.getBoundingClientRect(), b=layer.getBoundingClientRect();
      return {x:a.left-b.left+a.width/2,y:a.top-b.top+a.height/2};
    }
    // Ballistic fragments, not a looping emitter. The pool is cleared on tab exit.
    function burst(x,y,hard) {
      const count=hard?23:12;
      for(let j=0;j<count;j++) {
        const rock=j%3===0;
        const el=sprite(rock?'chip':'spark',x,y);
        const angle=(j/count)*Math.PI*2+Math.random()*.25;
        const distance=(hard?60:34)*(1+Math.random()*.7);
        const dx=distance*Math.cos(angle), dy=distance*Math.sin(angle)-(rock?38:9);
        const life=(rock?510:280)+Math.random()*135;
        const pose=t=>({
          transform:'translate('+dx*t+'px,'+(dy*t+(rock?135:31)*t*t)+'px) rotate('+(angle*57.3+(rock?420*t:0))+'deg) scale('+(1-.6*t)+')',
          opacity:t<=.4?1:(1-t)/.6,offset:t
        });
        animate(el,[0,.2,.4,.6,.8,1].map(pose),life);
      }
      animate(sprite('impact',x,y),[
        {opacity:1,transform:'scale(.33)'},{opacity:.7,offset:.27,transform:'scale(.88)'},{opacity:0,transform:'scale(1.48)'}
      ],hard?270:195);
    }
    // Each fragment is a clipped instance of the actual face that was tapped.
    function fracture(button,x,y) {
      const index=buttons.indexOf(button);
      const width=button.offsetWidth, height=button.offsetHeight;
      const pieces=[
        ['0 0,26% 0,42% 32%,50% 50%,27% 44%,0 55%',-39,-30,-38],
        ['26% 0,90% 0,61% 36%,51% 50%,42% 32%',4,-54,29],
        ['90% 0,100% 0,100% 70%,69% 52%,50% 50%,61% 36%',42,-24,52],
        ['100% 70%,100% 100%,28% 100%,38% 68%,50% 50%,69% 52%',26,17,21],
        ['0 55%,27% 44%,50% 50%,38% 68%,28% 100%,0 100%',-42,14,-39]
      ];
      for(const [clip,dx,dy,rot] of pieces) {
        const part=sprite('shard',x-width/2,y-height/2,
          svg('0 0 100 82',`<use href="#rock-face-${index}"/>`,'mine-rock',true));
        part.style.width=width+'px'; part.style.height=height+'px';
        part.style.clipPath='polygon('+clip+')';
        const frames=[0,.25,.5,.75,1].map(t=>({
          offset:t, opacity:1-t*t,
          transform:'translate('+dx*t+'px,'+(dy*t+47*t*t)+'px) rotate('+rot*t+'deg) scale('+(1-.72*t)+')'
        }));
        animate(part,frames,330);
      }
    }
    function feedback(kind) {
      try { telegram?.HapticFeedback?.impactOccurred?.(kind); } catch (_) { /* Optional in Telegram. */ }
    }
    const masterKey='yooskins.mine.precision.v1.'+(telegram?.initDataUnsafe?.user?.id||'guest');
    const master=root.querySelector('#mine-mastery');
    let hits=0, gold=false, preciseButton=null;
    try {
      const record=JSON.parse(localStorage.getItem(masterKey));
      hits=Math.min(3,Math.max(0,parseInt(record?.hits,10)||0));
      gold=hits===3 && record?.gold!==false;
    } catch {}
    function renderPick(){
      root.classList.toggle('mine-gold',gold);
      const en=document.documentElement.lang==='en';
      master.disabled=hits<3;
      master.setAttribute('aria-pressed',String(gold));
      master.querySelector('span').textContent=hits<3 ?
        (en?'Golden pick · perfect hits':'Золотая кирка · точные удары') :
        gold?(en?'Golden pick equipped':'Золотая кирка надета'):(en?'Equip golden pick':'Надеть золотую кирку');
      master.querySelector('b').textContent=hits<3?hits+' / 3':(en?'Switch':'Сменить');
    }
    function savePick(){
      try {localStorage.setItem(masterKey,JSON.stringify({hits,gold}));} catch {}
      renderPick();
    }
    master.onclick=()=>{if(hits===3){gold=!gold;savePick();}};
    new MutationObserver(renderPick).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    renderPick();
    // A hold only affects visuals and local cosmetics. The native click owns the dig.
    let aim=null, charged=null, chargeUntil=0, aimFrame=0;
    function clearAim(){
      cancelAnimationFrame(aimFrame);
      aim?.ring.remove();
      aim=null;
    }
    function aimAt(b,e){
      if(!e.isPrimary || e.button!==0 || b.disabled) return;
      clearAim(); charged=null;
      const ring=document.createElement('span');
      ring.className='mine-aim'; ring.setAttribute('aria-hidden','true');
      b.insertBefore(ring,b.lastElementChild);
      aim={b,ring,id:e.pointerId,start:performance.now()};
      let glowing=false;
      const paint=t=>{
        if(!aim || b.disabled) { clearAim(); return; }
        const u=Math.max(0,t-aim.start)/850;
        const radius=Math.abs(1-u%2);
        ring.style.setProperty('--diameter', reduced.matches?'50%':(44+radius*53)+'%');
        const hot=radius<=.22;
        ring.classList.toggle('hot',hot);
        if(hot && !glowing) feedback('light');
        glowing=hot;
        aimFrame=requestAnimationFrame(paint);
      };
      aimFrame=requestAnimationFrame(paint);
    }
    buttons.forEach(b=>{
      b.addEventListener('pointerdown',e=>aimAt(b,e));
      b.addEventListener('contextmenu',e=>e.preventDefault());
      b.addEventListener('pointerleave',()=>{if(aim?.b===b) clearAim();});
    });
    window.addEventListener('pointercancel',clearAim);
    window.addEventListener('pointerup',e=>{
      if(!aim || aim.id!==e.pointerId) return;
      if(aim.ring.classList.contains('hot')) {
        charged=aim.b; chargeUntil=performance.now()+400;
      }
      clearAim();
    },true);
    function precisionHit(x,y){
      const ring=sprite('shock',x,y);
      animate(ring,[{opacity:1,transform:'scale(.25)'},{opacity:.93,offset:.3},{opacity:0,transform:'scale(2.4)'}],460);
      const label=sprite('perfect',Math.max(92,Math.min(layer.clientWidth-92,x)),y-45);
      label.textContent=document.documentElement.lang==='en'?'Perfect hit!':'Точный удар!';
      animate(label,[{opacity:0,transform:'translateY(12px) scale(.8)'},{opacity:1,transform:'scale(1.09)',offset:.18},
        {opacity:1,transform:'translateY(-8px)',offset:.68},{opacity:0,transform:'translateY(-24px)'}],910);
      for(const b of buttons){
        if(b.classList.contains('dug') || b.classList.contains('digging')) continue;
        const p=center(b), dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
        if(d>164) continue;
        animate(b.firstElementChild,[{transform:'none'},{transform:'translate('+dx*.045+'px,'+dy*.045+'px) rotate(2deg)',offset:.28},{transform:'none'}],275,d*.56);
      }
      sounds?.echoNote?.(5);
    }
    let finishSwing=null;
    function cleanup() {
      clearAim(); charged=null; preciseButton=null;
      finishSwing?.();
      for(const fx of animations) fx.cancel();
      animations.clear(); layer.replaceChildren();
      tool.classList.remove('working');
      for(const b of buttons) b.classList.remove('cracked');
    }
    function strike(button) {
      const precise = charged===button && performance.now()<chargeUntil;
      cleanup();
      preciseButton=precise ? button : null;
      if(reduced.matches || !layer.animate) {
        sounds?.mineHit?.(precise?1:0);
        if(precise) feedback('heavy');
        return Promise.resolve();
      }
      const {x,y}=center(button);
      const side=x>layer.clientWidth*.64?-1:1;
      const scale=Math.min(1,layer.clientWidth/414);
      const start=center(tool);
      const swing=sprite('swing',0,0,movingPick);
      // Rotating the tip vector (-60,-59) by -60 degrees gives (-81.1,22.5).
      const ax=x+side*81.1*scale, ay=y-22.5*scale;
      const pose=(u,v,rot,s)=>'translate('+u+'px,'+v+'px) scale('+(side*s)+','+s+') rotate('+rot+'deg)';
      tool.classList.add('working');
      const hit=index=>{
        sounds?.mineHit?.(index);
        feedback(index ? precise?'heavy':'medium' : 'light');
        button.classList.add('cracked');
        animate(button,[{transform:'translateY(4px) scale(.93)'},{transform:'translate(-2px,-2px) scale(1.02)'},{transform:'translate(2px,1px)'},{transform:'none'}],205);
        burst(x,y,index);
        if(precise && index) precisionHit(x,y);
      };
      // The tip rotates about the wrapped handle, not the center of the sprite.
      // Moving the wrist during the upswing keeps the head inside edge cells.
      const sweep=()=>{
        const arc=sprite('arc',ax,ay,svg('0 0 200 200','<path fill="#fff4b7" d="M56 26 Q-4 60 19 123 Q4 70 56 26"/><path fill="#ffb332" d="M22 51 Q1 79 15 110 Q6 72 22 51"/>'));
        arc.style.transform='scale('+(scale*side)+','+scale+')';
        animate(arc,[{opacity:0},{opacity:.88,offset:.44},{opacity:0}],160);
      };
      sounds?.mineSwing?.();
      return new Promise(resolve=>{
        const begin=performance.now();
        let raf=0, step=0;
        finishSwing=()=>{
          cancelAnimationFrame(raf);
          swing.remove();
          tool.classList.remove('working');
          finishSwing=null;
          resolve();
        };
        function paint(time) {
          const t=Math.max(0,time-begin);
          if(t>=860) { finishSwing(); return; }
          let u=ax,v=ay,rot=-60,size=scale;
          if(t<185) {
            const p=ease(t/185);
            u=between(start.x+side*16,ax-12*side,p);
            v=between(start.y+23,ay-10,p)-Math.sin(p*Math.PI)*28;
            rot=between(36*side,24,p); size=between(.52,scale,p);
          } else if(t<305 || (t>=615 && t<745)) {
            const p=t<305?(t-185)/120:(t-615)/130;
            u-=side*12*(1-p);v-=10*(1-p);rot=24-84*p*p;
          } else if(t<615) {
            const p=clamp((t-339)/276);
            rot=-60+84*ease(p); u-=12*side*p;v-=10*p;
          } else {
            const p=clamp((t-772)/88);
            rot=-60+22*p; v-=25*p; swing.style.opacity=1-p;
          }
          swing.style.transform=pose(u,v,rot,size);
          if(step===0 && t>=239) {step=1; sweep();}
          if(step===1 && t>=305) {step=2; hit(0);}
          if(step===2 && t>=496) {step=3; sounds?.mineSwing?.();}
          if(step===3 && t>=678) {step=4; sweep();}
          if(step===4 && t>=745) {step=5; hit(1);}
          raf=requestAnimationFrame(frame);
        }
        function frame(time) {
          // A WebView animation or audio failure cannot strand a server receipt.
          try { paint(time); } catch (_) { finishSwing?.(); }
        }
        raf=requestAnimationFrame(frame);
      });
    }
    function reveal(button,reward,split) {
      if(split && preciseButton===button && hits<3) {
        hits++;
        gold=hits===3;
        savePick();
      }
      preciseButton=null;
      button.classList.remove('cracked');
      if(reduced.matches || !layer.animate) return;
      const {x,y}=center(button);
      if(split) fracture(button,x,y);
      const payout=button.lastElementChild;
      animate(payout,[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'scale(1.16)',offset:.42},{transform:'scale(1)'}],370,split?78:0);
      if(!reward) return;
      const dest=center(counter);
      const count=reward===10?5:reward===5?3:2;
      for(let i=0;i<count;i++) {
        const el=sprite('prize',x,y,ticket);
        const dx=dest.x-x,dy=dest.y-y,spread=(i-count/2)*15;
        animate(el,[
          {opacity:0,transform:'translate(0,0) scale(.65)'},
          {opacity:1,transform:'translate('+spread+'px,-46px) rotate('+(spread*.6)+'deg) scale(1.15)',offset:.26},
          {opacity:1,transform:'translate('+(dx*.52+spread)+'px,'+(dy*.56-36)+'px) rotate(-17deg)',offset:.65},
          {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.48)'}
        ],580,i*54);
      }
      animate(counter,[{transform:'scale(1)'},{transform:'scale(1.19)',color:'#fffde5'},{transform:'scale(1)'}],300,465);
      if(reward===10) {
        const halo=sprite('halo',x,y);
        animate(halo,[{opacity:0,transform:'scale(.35)'},{opacity:.95,offset:.24},{opacity:0,transform:'scale(1.65) rotate(24deg)'}],780);
      }
    }
    reduced.addEventListener?.('change',()=>{if(reduced.matches) cleanup();});
    return {update,strike,reveal,cleanup};
  };
})();

/* Familiar things that make sounds (2026-12-21): كلمة pictures with the white cut away (images/fun/<key>.webp),
 * each with its own move across the screen and a sound made in the browser (no sound files). Shared: copy this
 * file, fun-things.css and images/fun/ unchanged into any app.
 *   FunThings.visit(key?) → one crosses the screen (random when no key); FunThings.sound(key); FunThings.list */
(root => {
    'use strict';
    const BASE = document.currentScript?.src ? new URL('../images/fun/', document.currentScript.src).href : 'images/fun/';
    const calm = () => root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let A=null;const ctx=()=>{A||=new (window.AudioContext||window.webkitAudioContext)();A.resume?.();return A};
function osc(type,f0,f1,t0,len,g,o={}){const a=ctx(),t=a.currentTime+t0,s=a.createOscillator(),v=a.createGain();let out=v;s.type=type;s.frequency.setValueAtTime(f0,t);
 if(o.mid){s.frequency.linearRampToValueAtTime(o.mid,t+len*.4);s.frequency.linearRampToValueAtTime(f1,t+len)}else s.frequency.exponentialRampToValueAtTime(f1,t+len);
 if(o.vib){const l=a.createOscillator(),lg=a.createGain();l.frequency.value=o.vib[0];lg.gain.value=o.vib[1];l.connect(lg).connect(s.frequency);l.start(t);l.stop(t+len+.05)}
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+(o.att||.02));if(o.hold)v.gain.setValueAtTime(g,t+len*.8);v.gain.exponentialRampToValueAtTime(.0001,t+len);
 let node=s;if(o.lp||o.bp){const fl=a.createBiquadFilter();fl.type=o.lp?'lowpass':'bandpass';fl.frequency.value=o.lp||o.bp;fl.Q.value=o.q||1;s.connect(fl);node=fl}
 node.connect(v).connect(a.destination);s.start(t);s.stop(t+len+.05)}
function noise(t0,len,g,f,type='bandpass'){const a=ctx(),t=a.currentTime+t0,b=a.createBuffer(1,a.sampleRate*len,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=a.createBufferSource(),fl=a.createBiquadFilter(),v=a.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(fl).connect(v).connect(a.destination);s.start(t)}
const SND={
 cow:()=>osc('sawtooth',150,105,0,1.1,.22,{lp:500,vib:[5,4],hold:1,att:.12}),
 sheep:()=>osc('sawtooth',400,350,0,.75,.16,{lp:1600,vib:[13,28],hold:1}),
 goat:()=>osc('sawtooth',520,470,0,.6,.14,{lp:1800,vib:[16,40],hold:1}),
 duck:()=>[0,.2,.4].forEach(s=>osc('square',620,470,s,.13,.1,{bp:1300,q:3})),
 rooster:()=>{osc('sawtooth',520,880,0,.18,.12,{bp:1500});osc('sawtooth',880,860,.18,.35,.12,{bp:1500,hold:1});osc('sawtooth',860,520,.53,.45,.12,{bp:1500})},
 chicken:()=>[0,.16,.32,.6].forEach(s=>osc('square',720,900,s,.09,.08,{bp:1400,q:2})),
 dog:()=>[0,.28].forEach(s=>{osc('sawtooth',320,170,s,.14,.22,{lp:900});noise(s,.08,.08,700)}),
 cat:()=>osc('sawtooth',480,430,0,.75,.14,{bp:1100,q:2,mid:820}),
 horse:()=>osc('sawtooth',950,480,0,.9,.12,{bp:1400,vib:[18,70]}),
 donkey:()=>[0,.45,.9].forEach(s=>{osc('sawtooth',620,560,s,.22,.12,{bp:1200});osc('sawtooth',260,230,s+.22,.22,.14,{lp:700})}),
 owl:()=>[0,.55].forEach(s=>osc('sine',430,380,s,.38,.2,{att:.08})),
 frog:()=>[0,.32].forEach(s=>osc('square',190,150,s,.22,.12,{lp:700,vib:[45,40]})),
 bee:()=>osc('sawtooth',230,250,0,1.3,.08,{lp:900,vib:[28,18],hold:1}),
 bird:()=>[0,.13,.26].forEach(s=>osc('sine',1500,2300,s,.09,.07)),
 car:()=>[0,.26].forEach(s=>{osc('square',420,420,s,.18,.06,{lp:1500,hold:1});osc('square',520,520,s,.18,.05,{lp:1500,hold:1})}),
 bus:()=>{osc('square',300,300,0,.45,.06,{lp:1200,hold:1});osc('square',380,380,0,.45,.05,{lp:1200,hold:1})},
 truck:()=>{osc('sawtooth',190,190,0,.7,.08,{lp:700,hold:1});osc('sawtooth',240,240,0,.7,.06,{lp:700,hold:1})},
 train:()=>{[0,.22,.44,.66].forEach(s=>noise(s,.16,.25,2200));osc('sine',880,880,.9,.6,.09,{hold:1});osc('sine',1100,1100,.9,.6,.07,{hold:1})},
 plane:()=>noise(0,1.8,.25,400,'lowpass'),
 ambulance:()=>[0,.4,.8,1.2].forEach((s,i)=>osc('sine',i%2?770:960,i%2?770:960,s,.38,.1,{hold:1})),
 police:()=>[0,.8].forEach(s=>osc('sine',600,600,s,.8,.1,{mid:1400,hold:1})),
 fire:()=>[0,.7].forEach(s=>osc('sawtooth',650,650,s,.7,.06,{lp:1600,mid:1250,hold:1})),
 bell:()=>[0,.7].forEach(s=>{osc('sine',1320,1320,s,1.1,.16,{att:.005});osc('sine',2640,2640,s,.6,.05,{att:.005})}),
 doorbell:()=>{osc('sine',660,660,0,.9,.18,{att:.005});osc('sine',523,523,.5,1.2,.18,{att:.005})},
 drum:()=>[0,.3,.45,.75].forEach(s=>{osc('sine',130,50,s,.28,.35,{att:.005});noise(s,.05,.1,1500)}),
 piano:()=>[262,330,392,523].forEach((f,i)=>osc('triangle',f,f,i*.22,.6,.16,{att:.005})),
 phone:()=>[0,.9].forEach(s=>{for(let k=0;k<8;k++)osc('sine',k%2?1600:1300,k%2?1600:1300,s+k*.05,.05,.08,{att:.003,hold:1})}),
 clock:()=>[0,.5,1,1.5].forEach((s,i)=>noise(s,.04,.35,i%2?2000:3200)),
 fly:()=>osc('sawtooth',300,320,0,1.1,.06,{lp:1400,vib:[35,25],hold:1}),
 heli:()=>{for(let k=0;k<14;k++)noise(k*.1,.07,.3,500,'lowpass')},
 ship:()=>{osc('sawtooth',110,108,0,1.3,.12,{lp:500,hold:1,att:.1});osc('sawtooth',138,136,0,1.3,.08,{lp:500,hold:1,att:.1})},
 guitar:()=>[196,247,294,392].forEach((f,i)=>osc('triangle',f,f*.99,i*.05,1,.12,{att:.003})),
 whistle:()=>[0,.35].forEach(s=>osc('sine',2300,2250,s,.28,.1,{vib:[30,60],hold:1})),
 kettle:()=>osc('sine',1200,2000,0,1.4,.08,{vib:[7,20],hold:1,att:.3}),
 vacuum:()=>{noise(0,1.5,.18,900,'lowpass');osc('sawtooth',120,160,0,1.5,.05,{lp:600,hold:1,att:.2})},
 balloon:()=>{osc('sine',260,900,0,.09,.2);noise(.02,.06,.2,2500)}
};

    // [Arabic name, picture key, sound, move]
    const T = [['بقرة','cow','cow','walk'],['خروف','sheep','sheep','walk'],['ماعز','goat','goat','hop'],['بطة','duck','duck','walk'],['ديك','rooster','rooster','hop'],['دجاجة','chicken','chicken','walk'],
 ['كلب','dog','dog','walk'],['قطة','cat','cat','walk'],['حصان','horse','horse','walk'],['حمار','donkey','donkey','walk'],['بومة','owl','owl','hop'],['ضفدع','frog','frog','hop'],['دبور','bee','bee','buzz'],['ذبابة','fly','fly','buzz'],['عصفور','bird','bird','fly'],
 ['سيارة','car','car','drive'],['باص','bus','bus','drive'],['شاحنة','truck','truck','drive'],['قطار','train','train','drive'],['طائرة','plane','plane','fly'],['هليكوبتر','heli','heli','fly'],['سفينة','ship','ship','drive'],['سيارة إسعاف','ambulance','ambulance','drive'],['سيارة شرطة','police','police','drive'],['سيارة إطفاء','fire','fire','drive'],
 ['جرس','bell','bell','swing'],['طبل','drum','drum','bounce'],['بيانو','piano','piano','bounce'],['جيتار','guitar','guitar','bounce'],['صفارة','whistle','whistle','shake'],['تلفون','phone','phone','shake'],['ابريق','kettle','kettle','shake'],['مكنسة كهربائية','vacuum','vacuum','drive'],['ساعة','clock','clock','shake'],['بالون','balloon','balloon','float']];

    const list = T.map(([name, , key, move]) => ({ key, name, move }));
    function visit(key) {
        const t = key ? T.find(x => x[2] === key) : T[Math.floor(Math.random() * T.length)]; if (!t) return null;
        const [, , k, move] = t; try { SND[k](); } catch {}
        if (calm()) return null;
        const v = document.createElement('div'); v.className = 'fth ' + move; v.setAttribute('aria-hidden', 'true'); v.innerHTML = `<img src="${BASE}${k}.webp" alt="">`;
        if (Math.random() < .5 && /walk|drive|fly|buzz/.test(move)) { v.style.right = 'auto'; v.style.left = '-160px'; v.style.animationName = 'fth-crossR'; v.firstChild.style.transform = 'scaleX(-1)'; }
        document.body.append(v); setTimeout(() => v.remove(), 3800); return v;
    }
    root.FunThings = { list, visit, sound: k => { try { SND[k]?.(); } catch {} } };
})(globalThis);

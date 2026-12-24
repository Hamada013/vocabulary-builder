/* Familiar living things (2026-12-21; living pictures 2026-12-24): كلمة pictures with the white cut away
 * (images/fun/<key>.webp) whose own legs, wings, tails and wheels move, each with a sound made in the browser.
 * Shared: copy this file, fun-things.css and images/fun/ unchanged into any app.
 *   FunThings.visit(key?) → one visits the screen (random when no key); FunThings.actor(key, size) → a living picture
 *   to place anywhere; FunThings.sound(key); FunThings.list (all sounds); FunThings.live (the ones that move) */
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
    // ---- Living pictures (2026-12-24) ----
    // The approved كلمة picture is laid on a soft mesh and its own legs, wings, tail, head and wheels move (WebGL), so
    // nothing slides across the screen as a flat card. All numbers are in the picture's square, 0–1 from the top left.
    //   face: the side the picture looks to (-1 left, 1 right); it always travels that way, or is turned round first.
    //   once: never turned round (it has writing on it).  move: walk | drive | hop | fly | hover | swim | peek | rise
    //   bones: [kind, pivot x, pivot y, tip x, tip y, radius, size in degrees, phase in turns, times per step]
    //   wheels: [x, y, rx, ry]   lights: [x, y, colour]   smoke: [x, y]   base: where the feet or wheels stand
    const RIG = {
        cow: { face: -1, move: 'walk', base: .92, bones: [['leg', .36, .67, .31, .9, .05, 15, 0], ['leg', .44, .69, .405, .91, .05, 15, .5], ['leg', .74, .71, .7, .9, .045, 15, .5], ['leg', .84, .68, .8, .91, .05, 15, 0], ['sway', .9, .47, .96, .76, .06, 13, .2, .5], ['nod', .42, .42, .16, .34, .2, 4, 0, 1], ['sway', .3, .5, .28, .64, .07, 11, .3, 1]] },
        sheep: { face: -1, move: 'walk', base: .97, rock: 3, bones: [['step', .22, .8, .22, .93, .07, 0, 0], ['step', .405, .84, .405, .97, .07, 0, .5], ['step', .6, .84, .6, .97, .07, 0, 0], ['step', .785, .79, .785, .92, .07, 0, .5], ['sway', .23, .27, .04, .35, .09, 11, 0, 1], ['sway', .79, .2, .97, .29, .09, 11, .5, 1]] },
        goat: { face: -1, move: 'walk', base: .99, bones: [['leg', .27, .74, .235, .95, .045, 13, .5], ['leg', .34, .76, .295, .97, .05, 13, 0], ['leg', .67, .82, .655, .95, .04, 13, 0], ['leg', .78, .76, .735, .97, .055, 13, .5], ['sway', .88, .5, .98, .41, .07, 16, 0, 2], ['nod', .37, .46, .22, .3, .27, 5, 0, 1]] },
        horse: { face: -1, move: 'walk', base: .98, bones: [['leg', .27, .6, .17, .8, .12, 15, 0], ['leg', .36, .71, .355, .96, .06, 14, .5], ['leg', .57, .72, .555, .96, .06, 14, 0], ['leg', .745, .71, .7, .96, .065, 14, .5], ['sway', .8, .42, .92, .7, .13, 9, .2, .5], ['nod', .33, .4, .1, .25, .2, 5, 0, 1]] },
        donkey: { face: 1, move: 'walk', base: .99, bones: [['leg', .21, .68, .245, .97, .06, 14, 0], ['leg', .33, .76, .34, .95, .05, 14, .5], ['leg', .61, .74, .625, .97, .05, 14, .5], ['leg', .7, .73, .71, .95, .045, 14, 0], ['sway', .16, .57, .07, .88, .06, 14, .2, .5], ['nod', .68, .45, .88, .3, .2, 4, 0, 1], ['sway', .64, .22, .55, .1, .06, 9, 0, .5], ['sway', .84, .18, .83, .03, .06, 9, .4, .5]] },
        rooster: { face: 1, move: 'walk', base: .985, bones: [['leg', .56, .78, .5, .97, .07, 17, 0], ['leg', .7, .78, .715, .94, .07, 17, .5], ['sway', .42, .43, .15, .5, .2, 6, .2, 1], ['peck', .79, .42, .82, .15, .17, 5, 0, 1], ['flap', .53, .55, .72, .6, .1, 9, 0, 1]] },
        chicken: { face: -1, move: 'walk', base: .985, bones: [['leg', .415, .85, .38, .97, .05, 15, 0], ['leg', .53, .85, .5, .97, .05, 15, .5], ['peck', .34, .42, .3, .16, .19, 5, 0, 1], ['sway', .73, .42, .85, .38, .1, 7, .3, 1]] },
        bird: { face: -1, move: 'hop', base: .94, bones: [['flap', .32, .33, .72, .68, .15, 12, 0, 2], ['sway', .74, .78, .98, .82, .08, 9, 0, 1], ['nod', .22, .42, .12, .22, .17, 6, 0, 1], ['step', .33, .82, .27, .92, .05, 0, 0], ['step', .47, .82, .48, .94, .05, 0, 0]] },
        frog: { face: -1, move: 'hop', base: .985, high: 1, bones: [['sway', .2, .6, .14, .9, .1, 5, 0, 1], ['sway', .8, .6, .86, .9, .1, -5, 0, 1]] },
        dog: { face: -1, move: 'peek', base: .985, bones: [['nod', .46, .56, .48, .2, .4, 7, 0, .5], ['sway', .32, .05, .17, .33, .09, 9, .2, 1], ['sway', .69, .07, .8, .4, .09, -9, .2, 1], ['sway', .76, .79, .68, .97, .09, 20, 0, 3]] },
        cat: { face: -1, move: 'peek', base: .97, wheels: [[.207, .783, .122, .128]], roll: .35, bones: [['nod', .46, .58, .42, .25, .36, 6, 0, .5], ['sway', .84, .58, .92, .38, .13, 11, .2, 1]] },
        duck: { face: 1, move: 'swim', base: .84, bones: [['nod', .56, .47, .72, .25, .24, 6, 0, 1], ['sway', .2, .55, .09, .42, .11, 11, 0, 2]] },
        ship: { face: -1, move: 'swim', base: .79, smoke: [.19, .25], bones: [] },
        owl: { face: -1, move: 'fly', bones: [['wing', .24, .47, .08, .16, .16, 26, 0], ['wing', .57, .46, .9, .2, .2, -26, 0], ['sway', .66, .73, .9, .74, .11, 7, .2, 1], ['sway', .53, .84, .5, .92, .08, 8, 0, 1]] },
        bee: { face: -1, move: 'hover', bones: [['wing', .3, .29, .9, .19, .13, 15, 0, 5], ['sway', .5, .44, .56, .92, .14, 6, 0, 1], ['sway', .38, .46, .36, .72, .12, 7, .3, 1]] },
        fly: { face: -1, move: 'hover', bones: [['wing', .28, .49, .52, .33, .15, 15, 0, 5]] },
        car: { face: 1, move: 'drive', base: .78, wheels: [[.245, .665, .105, .105], [.74, .665, .105, .105]], bones: [] },
        bus: { face: 1, move: 'drive', base: .765, bones: [] },
        truck: { face: -1, move: 'drive', base: .705, wheels: [[.1645, .652, .046, .046], [.394, .652, .046, .046], [.732, .652, .046, .046], [.88, .652, .046, .046]], smoke: [.28, .34], bones: [] },
        train: { face: 1, move: 'drive', base: .665, train: 1, wheels: [[.1, .628, .034, .034], [.25, .628, .034, .034], [.405, .628, .034, .034], [.558, .628, .034, .034]], smoke: [.9, .42], bones: [] },
        ambulance: { face: -1, once: 1, move: 'drive', base: .8, lights: [[.36, .145, '#3fa7e0'], [.5, .15, '#f2555a']], bones: [] },
        police: { face: 1, once: 1, move: 'drive', base: .83, lights: [[.38, .165, '#f2555a'], [.52, .145, '#3fa7e0']], bones: [] },
        fire: { face: -1, move: 'drive', base: .85, wheels: [[.522, .757, .042, .053], [.872, .7, .036, .048]], lights: [[.17, .312, '#3fa7e0'], [.36, .322, '#f2555a']], bones: [['sway', .84, .29, .1, .15, .13, 4, .2, .25]] },
        plane: { face: -1, once: 1, move: 'fly', glide: 1, bones: [['spin', .135, .59, .04, .49, .045, 0, 0], ['spin', .135, .59, .255, .765, .05, 0, 0]] },
        heli: { face: -1, move: 'fly', glide: 1, bones: [['spin', .43, .235, .13, .155, .045, 0, 0], ['spin', .43, .235, .77, .19, .045, 0, 0], ['spin', .43, .235, .04, .325, .04, 0, .25], ['spin', .43, .235, .72, .385, .035, 0, .25], ['spin', .93, .375, .95, .28, .06, 0, 0]] },
        balloon: { face: -1, move: 'rise', bones: [['sway', .5, .54, .5, .87, .07, 15, 0, 1]] }
    };
    const LIVE = Object.keys(RIG), PAD = .25, GRID = 44, TAU = Math.PI * 2;
    const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    // How much each mesh point belongs to each bone, worked out once per picture.
    const weights = {};
    function weigh(key) {
        if (weights[key]) return weights[key];
        const bones = RIG[key].bones, out = [];
        for (let j = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) {
            const x = i / GRID, y = j / GRID, w = bones.map(([, px, py, tx, ty, r]) => {
                const dx = tx - px, dy = ty - py, len = dx * dx + dy * dy, along = ((x - px) * dx + (y - py) * dy) / len, t = Math.max(0, Math.min(1, along));
                const near = 1 - smooth(r, r * 1.55, Math.hypot(x - px - dx * t, y - py - dy * t));
                return near * smooth(-.05, .3, along);
            });
            const sum = w.reduce((a, b) => a + b, 0); out.push(sum > 1 ? w.map(v => v / sum) : w);
        }
        return weights[key] = out;
    }
    const VS = 'attribute vec2 p;attribute vec2 t;varying vec2 v;void main(){v=t;gl_Position=vec4((p.x+.25)/1.5*2.-1.,1.-(p.y+.25)/1.5*2.,0.,1.);}';
    const FS = 'precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec4 w[4];uniform float a;void main(){vec2 u=v;for(int i=0;i<4;i++){vec4 q=w[i];if(q.z>0.){vec2 d=(v-q.xy)/q.zw;if(dot(d,d)<1.){float c=cos(a),n=sin(a);u=q.xy+vec2(c*d.x-n*d.y,n*d.x+c*d.y)*q.zw;}}}gl_FragColor=texture2D(s,u);}';
    function painter(canvas, img, key) {
        const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!gl) return null;
        const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
        const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
        gl.useProgram(prog); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        const N = GRID + 1, uv = new Float32Array(N * N * 2), pos = new Float32Array(N * N * 2), index = [];
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 2; uv[k] = i / GRID; uv[k + 1] = j / GRID; if (i < GRID && j < GRID) { const q = j * N + i; index.push(q, q + 1, q + N, q + 1, q + N + 1, q + N); } }
        const buffer = (name, data, use) => { const b = gl.createBuffer(), at = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); return b; };
        buffer('t', uv, gl.STATIC_DRAW); buffer('p', pos, gl.DYNAMIC_DRAW); // 'p' stays bound for the updates below
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
        const wheels = new Float32Array(16); (RIG[key].wheels || []).forEach((w, i) => wheels.set(w, i * 4));
        gl.uniform4fv(gl.getUniformLocation(prog, 'w'), wheels); const angle = gl.getUniformLocation(prog, 'a'), W = weigh(key), bones = RIG[key].bones, rig = RIG[key];
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        // step: turns of the walk; go: 0 standing – 1 moving; time: seconds; turn: wheel angle
        return { draw({ step, go, time, turn }) {
            const moves = bones.map(([kind, px, py, tx, ty, , deg, phase, rate = 1]) => {
                const live = kind === 'leg' || kind === 'step' ? go : .45 + .55 * go, p = (kind === 'leg' || kind === 'step' ? step : time * 1.5 * rate) + phase, s = Math.sin(p * TAU);
                if (kind === 'spin') return { px, py, tx, ty, scale: Math.abs(Math.cos((time * 3.2 + phase) * TAU)) };
                if (kind === 'wing') return { px, py, a: s * deg * Math.PI / 180 };
                const lift = kind === 'leg' ? Math.max(0, Math.cos(p * TAU) * -rig.face) * .16 * go : kind === 'step' ? Math.max(0, s) * .38 * go : 0;
                return { px, py, tx, ty, a: s * deg * Math.PI / 180 * live, lift, dx: kind === 'peck' ? Math.sin(step * 2 * TAU) * .022 * go * rig.face : 0 };
            });
            for (let k = 0; k < W.length; k++) {
                const x = uv[k * 2], y = uv[k * 2 + 1]; let ox = 0, oy = 0;
                for (let b = 0; b < moves.length; b++) {
                    const w = W[k][b]; if (w < .002) continue; const m = moves[b], dx = x - m.px, dy = y - m.py;
                    if (m.scale !== undefined) { const lx = m.tx - m.px, ly = m.ty - m.py, l = (dx * lx + dy * ly) / (lx * lx + ly * ly), cut = Math.max(0, l) * (1 - m.scale) * w; ox -= lx * cut; oy -= ly * cut; continue; }
                    const c = Math.cos(m.a * w), n = Math.sin(m.a * w); ox += dx * c - dy * n - dx + (m.dx || 0) * w; oy += dx * n + dy * c - dy;
                    if (m.lift) { ox -= (m.tx - m.px) * m.lift * w * w; oy -= (m.ty - m.py) * m.lift * w * w; }
                }
                // Cars: the body rides on its springs while the wheels stay on the road.
                if (rig.move === 'drive') oy += Math.sin(time * 9 + (rig.train ? Math.floor(x * 3.1) * 1.7 : 0)) * .006 * go * (1 - smooth(rig.base - .22, rig.base - .06, y));
                pos[k * 2] = x + ox; pos[k * 2 + 1] = y + oy;
            }
            if (canvas.width !== gl.lastW) { gl.lastW = canvas.width; gl.viewport(0, 0, canvas.width, canvas.height); }
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(angle, turn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
        }, free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
    }
    const pictures = {};
    const picture = key => pictures[key] ||= new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { delete pictures[key]; fail(new Error(key)); }; i.src = `${BASE}${key}.webp`; });

    /* One living picture. el goes anywhere; set({ go, dir, squash, tilt, lift }) steers it; stop() frees it.
     * dir: -1 travels left, 1 right. The element is the picture's square; its shadow or water lies at the feet. */
    function actor(key, size = 180) {
        const rig = RIG[key]; if (!rig) return null;
        const el = document.createElement('div'), state = { go: 1, dir: rig.face, squash: 0, tilt: 0, lift: 0 }; el.className = `fa fa-${rig.move}`; el.setAttribute('aria-hidden', 'true');
        el.style.cssText = `width:${size}px;height:${size}px;--base:${(rig.base || 1) * 100}%`;
        el.innerHTML = `${rig.base && rig.move !== 'swim' ? '<i class="fa-shadow"></i>' : ''}<div class="fa-body"><canvas></canvas>${(rig.lights || []).map(([x, y, c], i) => `<i class="fa-light" style="left:${x * 100}%;top:${y * 100}%;background:${c};color:${c};animation-delay:${i * -.5}s"></i>`).join('')}</div>${rig.move === 'swim' ? '<i class="fa-water"></i>' : ''}`;
        const body = el.querySelector('.fa-body'), canvas = el.querySelector('canvas'), shadow = el.querySelector('.fa-shadow'), px = Math.round(size * (1 + PAD * 2) * Math.min(2, root.devicePixelRatio || 1));
        canvas.width = canvas.height = px;
        let paint = null, raf = 0, dead = false, last = 0, step = Math.random(), turn = 0, puff = 0, go = 1;
        picture(key).then(img => { if (dead) return; paint = painter(canvas, img, key); if (!paint) { const flat = img.cloneNode(); flat.className = 'fa-flat'; canvas.replaceWith(flat); } }).catch(() => {});
        function frame(now) {
            if (dead) return; if (last && !el.isConnected) { stop(); return; } raf = requestAnimationFrame(frame);
            const dt = Math.min(.05, last ? (now - last) / 1000 : 0), time = now / 1000; last = now;
            go += (state.go - go) * Math.min(1, dt * 9); step += dt * 1.25 * go; turn += dt * (rig.roll ? Math.sin(time * 2) * 3 : -7 * rig.face * go);
            const flip = !rig.once && state.dir !== rig.face ? -1 : 1, bob = rig.move === 'walk' ? Math.abs(Math.sin(step * TAU)) * -.018 * go : rig.move === 'swim' ? Math.sin(time * 2.6) * .02 : 0;
            const tilt = state.tilt + (rig.rock ? Math.sin(step * TAU) * rig.rock * go : 0) + (rig.move === 'swim' ? Math.sin(time * 2) * 3 : 0);
            body.style.transform = `translateY(${((bob - state.lift) * 100).toFixed(2)}%) rotate(${tilt.toFixed(2)}deg) scale(${(flip * (1 + state.squash * .7)).toFixed(3)},${(1 - state.squash).toFixed(3)})`;
            if (shadow) shadow.style.transform = `translate(-50%,-50%) scale(${(1 - Math.min(.55, state.lift * .9)).toFixed(3)})`;
            paint?.draw({ step, go, time, turn });
            if (rig.smoke && now - puff > 420) { puff = now; const s = document.createElement('i'); s.className = 'fa-smoke'; const x = flip < 0 ? 1 - rig.smoke[0] : rig.smoke[0]; s.style.left = `${x * 100}%`; s.style.top = `${rig.smoke[1] * 100}%`; s.style.setProperty('--away', `${-state.dir * 45 * go}px`); el.append(s); setTimeout(() => s.remove(), 1300); }
        }
        raf = requestAnimationFrame(frame);
        function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); paint?.free(); el.remove(); }
        return { key, el, rig, set: next => Object.assign(state, next), stop };
    }

    // One visitor: it comes in on its own feet, stops in the middle, makes its sound, and goes on its way.
    let visitor = null;
    function visit(key) {
        key ||= LIVE[Math.floor(Math.random() * LIVE.length)];
        if (!RIG[key]) { try { SND[key]?.(); } catch {} return null; } // things with no moving parts only make their sound
        if (calm()) { try { SND[key]?.(); } catch {} return null; }
        visitor?.stop();
        const W = innerWidth, H = innerHeight, small = Math.min(W, H), size = Math.round(Math.max(130, Math.min(250, small * .27))), a = visitor = actor(key, size), rig = a.rig;
        const dir = rig.once ? rig.face : Math.random() < .5 ? -1 : 1, el = a.el, peek = rig.move === 'peek', rise = rig.move === 'rise', air = rig.move === 'fly' || rig.move === 'hover';
        el.classList.add('fth', rig.move); el.dataset.key = key; if (rig.base && !air) el.style.bottom = `${Math.round(8 - (1 - rig.base) * size)}px`; a.set({ dir }); document.body.append(el);
        const from = dir > 0 ? -size * 1.2 : W + size * .2, to = dir > 0 ? W + size * .2 : -size * 1.2, mid = (W - size) / 2;
        const travel = Math.max(1700, Math.min(3000, (W / 2 + size) / .27)), rest = air ? 900 : 1500, total = peek ? 4200 : rise ? 6000 : travel * 2 + rest, start = performance.now(), hops = Math.max(3, Math.round((W / 2 + size) / (size * .95)));
        const ease = t => 1 - (1 - t) * (1 - t), easeIn = t => t * t, mix = (t, k) => t * (1 - k) + (k ? ease(t) * k : 0);
        let sounded = false;
        const sound = () => { if (!sounded) { sounded = true; try { SND[key]?.(); } catch {} } };
        (function move(now) {
            if (visitor !== a || !el.isConnected) { a.stop(); return; }
            const t = Math.max(0, now - start), floor = -parseFloat(el.dataset.lift || 0); let x = mid, y = 0;
            if (t >= total) { a.stop(); visitor = null; return; }
            if (peek) { const up = ease(Math.min(1, t / 450)) - easeIn(Math.max(0, Math.min(1, (t - total + 400) / 400))); y = (1 - up) * size * 1.15; a.set({ go: 1, squash: t < 700 ? Math.sin(Math.max(0, t - 380) / 320 * Math.PI) * .07 : 0 }); if (t > 500) sound(); }
            else if (rise) { const k = t / total; x = mid + Math.sin(t / 900) * W * .06; y = -k * (H + size * 1.4) + size * 1.1; a.set({ tilt: Math.sin(t / 700) * 5 }); if (k > .1) sound(); }
            else {
                const inward = t < travel, out = t > travel + rest, k = inward ? t / travel : out ? (t - travel - rest) / travel : 0, standing = !inward && !out;
                const hop = rig.move === 'hop';
                if (hop) {
                    const n = k * hops, whole = Math.floor(n), f = n - whole, air2 = Math.max(0, Math.min(1, (f - .22) / .56)), at = standing ? 0 : (whole + ease(air2) * .5 + air2 * .5) / hops;
                    x = inward ? from + (mid - from) * at : out ? mid + (to - mid) * at : mid;
                    const jump = standing ? 0 : Math.sin(air2 * Math.PI); a.set({ go: standing ? 0 : 1, lift: jump * (rig.high ? .42 : .2), squash: standing ? Math.sin(t / 160) * .02 : jump ? -jump * .08 : .12 * Math.sin(Math.min(1, f < .22 ? f / .22 : (1 - f) / .22) * Math.PI / 2) });
                } else {
                    const settle = rig.move === 'drive' ? 1 : .45;
                    x = inward ? from + (mid - from) * mix(k, settle) : out ? mid + (to - mid) * (rig.move === 'drive' ? easeIn(k) * .6 + k * .4 : k) : mid;
                    const wave = Math.sin(t / (rig.move === 'hover' ? 170 : 420)) * (air ? size * (rig.glide ? .05 : .09) : 0);
                    a.set({ go: standing && !air ? 0 : inward ? Math.min(1, (1 - k) * 4 + .15) : 1, tilt: air ? Math.sin(t / 500) * 4 + (rig.glide && !standing ? dir * 3 : 0) : rig.move === 'drive' && inward && k > .85 ? dir * 1.5 * (1 - k) / .15 : 0, squash: standing && !air ? Math.sin((t - travel) / 170) * .016 : 0 });
                    y = air ? wave + (rig.move === 'hover' ? Math.cos(t / 230) * size * .1 : 0) : 0;
                }
                if (t > travel - 100) sound();
            }
            el.style.transform = `translate3d(${x.toFixed(1)}px,${(y + floor).toFixed(1)}px,0)`;
            requestAnimationFrame(move);
        })(start);
        return el;
    }
    root.FunThings = { list, live: LIVE, visit, actor, dismiss: () => { visitor?.stop(); visitor = null; }, sound: k => { try { SND[k]?.(); } catch {} } };
})(globalThis);

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { ARENA_RADIUS, CHARACTERS, HOME_LINES, characterById } from '../shared/game.js';

const stored=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const removeStored=(k)=>{try{localStorage.removeItem(k)}catch{}};

export function BabaFigure({size=118,className=''}){
  return <svg className={`baba-figure ${className}`} width={size} height={size} viewBox="0 0 160 160" role="img" aria-label="Baba">
    <ellipse cx="80" cy="146" rx="42" ry="8" fill="rgba(0,0,0,.28)"/>
    <path d="M35 92 Q12 70 18 42" stroke="#f4840c" strokeWidth="17" strokeLinecap="round" fill="none"/>
    <path d="M125 92 Q148 70 142 42" stroke="#f4840c" strokeWidth="17" strokeLinecap="round" fill="none"/>
    <circle cx="18" cy="39" r="11" fill="#b07a4a"/><circle cx="142" cy="39" r="11" fill="#b07a4a"/>
    <path d="M42 142 L52 82 Q80 68 108 82 L118 142 Z" fill="#f4840c"/>
    <path d="M42 142 L52 82 Q66 74 80 72 L80 142 Z" fill="#ff9e2c"/>
    <path d="M62 78 L80 104 L98 78 L90 72 L80 86 L70 72 Z" fill="#fff3d6"/>
    <circle cx="80" cy="58" r="34" fill="#b07a4a"/>
    <path d="M48 62 Q50 112 80 126 Q110 112 112 62 Q98 88 80 88 Q62 88 48 62" fill="#fff"/>
    <path d="M58 76 Q80 92 102 76 Q94 96 80 96 Q66 96 58 76" fill="#fff"/>
    <path d="M66 78 Q80 88 94 78" stroke="#7a3f12" strokeWidth="4" strokeLinecap="round" fill="none"/>
    <circle cx="63" cy="57" r="14" fill="rgba(255,255,255,.16)" stroke="#2a1a4a" strokeWidth="4"/>
    <circle cx="97" cy="57" r="14" fill="rgba(255,255,255,.16)" stroke="#2a1a4a" strokeWidth="4"/>
    <path d="M77 57 H83" stroke="#2a1a4a" strokeWidth="4"/>
    <circle cx="63" cy="58" r="3.5" fill="#171233"/><circle cx="97" cy="58" r="3.5" fill="#171233"/>
    <path d="M49 42 Q63 34 76 42 M84 42 Q97 34 111 42" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none"/>
    <path d="M80 28 V46" stroke="#fff" strokeWidth="6" strokeLinecap="round"/>
    <path d="M43 39 Q47 8 80 8 Q113 8 117 39 Q96 27 80 28 Q64 27 43 39" fill="#ef476f"/>
    <path d="M46 31 Q80 17 114 31" stroke="#c9184a" strokeWidth="7" fill="none"/>
    <circle cx="80" cy="12" r="10" fill="#ffb703"/><circle cx="80" cy="12" r="4.5" fill="#ef476f"/>
  </svg>;
}
export function FighterAvatar({character,size=82,className=''}){
  const c=typeof character==='string'?characterById(character):character;
  if(c.id==='baba')return <BabaFigure size={size} className={className}/>;
  return <svg className={className} width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={c.name}>
    <ellipse cx="60" cy="108" rx="34" ry="7" fill="rgba(0,0,0,.25)"/>
    {c.staff&&<path d="M94 18 L82 104" stroke="#7a3f12" strokeWidth="7" strokeLinecap="round"/>}
    <circle cx="60" cy="72" r="36" fill={c.color} stroke={c.dark} strokeWidth="5"/>
    <path d="M27 62 L93 84 L88 98 L32 76 Z" fill={c.dark} opacity=".85"/>
    <circle cx="25" cy="76" r="13" fill={c.skin} stroke={c.dark} strokeWidth="3"/>
    <circle cx="95" cy="76" r="13" fill={c.skin} stroke={c.dark} strokeWidth="3"/>
    <circle cx="60" cy="42" r="27" fill={c.skin}/>
    <path d="M33 40 Q36 14 60 14 Q84 14 87 40 Q72 27 60 28 Q48 27 33 40" fill={c.hair}/>
    {c.bun&&<><circle cx="88" cy="25" r="12" fill={c.hair}/><circle cx="88" cy="25" r="4" fill="#ffb703"/></>}
    {c.beard&&<path d="M38 48 Q42 78 60 82 Q78 78 82 48 Q70 62 60 62 Q50 62 38 48" fill="#4a2c14"/>}
    {c.id==='nila'&&<circle cx="60" cy="34" r="4" fill="#1d7fa8"/>}
    <circle cx="50" cy="44" r="3.5" fill="#171233"/><circle cx="70" cy="44" r="3.5" fill="#171233"/>
    <path d="M50 56 Q60 64 70 56" stroke="#5b3214" strokeWidth="4" strokeLinecap="round" fill="none"/>
  </svg>;
}
function Bubble({line,small=false}){
  return <div className={`speech-bubble ${small?'small':''}`} key={line?.seq||line?.clip||'ready'}>
    <div className="bubble-te">{line?.te||'నేను సిద్ధంగా ఉన్నాను!'}</div>
    <div className="bubble-en">{line?.en||"I'm ready!"}</div>
  </div>;
}
function Toggles({voice,sfx,onVoice,onSfx}){
  return <div className="toggles">
    <button type="button" className={`toggle ${voice?'on':''}`} onClick={()=>onVoice(!voice)}>🔊 Baba voice {voice?'on':'off'}</button>
    <button type="button" className={`toggle ${sfx?'on':''}`} onClick={()=>onSfx(!sfx)}>🎵 Sounds {sfx?'on':'off'}</button>
  </div>;
}
function Dots({label,value}){
  return <div className="stat-row"><span>{label}</span><span className="dots">{[1,2,3,4,5].map(i=><i key={i} className={i<=value?'filled':''}/>)}</span></div>;
}
function FighterCard({character,selected,compact,onSelect}){
  return <button type="button" className={`fighter-card ${selected?'selected':''} ${compact?'compact':''}`} onClick={()=>onSelect(character.id)} aria-pressed={selected}>
    <span className="fighter-avatar-wrap"><FighterAvatar character={character} size={compact?62:82}/></span>
    <strong style={{color:character.color}}>{character.name}</strong>
    <span className="fighter-title">{character.title}</span>
    {!compact&&<span className="fighter-blurb">{character.blurb}</span>}
    <Dots label="HEALTH" value={character.dots[0]}/><Dots label="SPEED" value={character.dots[1]}/><Dots label="POWER" value={character.dots[2]}/>
    <span className="reach">Reach: {character.reachLabel}</span>
  </button>;
}

function useAudio(voiceOn,sfxOn){
  const audioRef=useRef(null); const ctxRef=useRef(null);
  const stopVoice=useCallback(()=>{ if(audioRef.current){audioRef.current.pause();audioRef.current.currentTime=0;audioRef.current=null;} },[]);
  const playClip=useCallback((clip,{important=false,force=false}={})=>{
    if(!voiceOn&&!force)return;
    if(audioRef.current&&!audioRef.current.paused&&!important&&!force)return;
    stopVoice();
    const audio=new Audio(`/voice/${clip}.mp3`); audioRef.current=audio;
    audio.addEventListener('ended',()=>{if(audioRef.current===audio)audioRef.current=null;});
    audio.play().catch(()=>{});
  },[voiceOn,stopVoice]);
  const tone=useCallback((freq,dur=.15,type='sine',gain=.12,delay=0,slideTo=null)=>{
    if(!sfxOn)return;
    try{
      ctxRef.current ||= new (window.AudioContext||window.webkitAudioContext)();
      const ctx=ctxRef.current; if(ctx.state==='suspended')ctx.resume();
      const t=ctx.currentTime+delay, osc=ctx.createOscillator(), g=ctx.createGain();
      osc.type=type;osc.frequency.setValueAtTime(freq,t);
      if(slideTo)osc.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
      g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
      osc.connect(g).connect(ctx.destination);osc.start(t);osc.stop(t+dur+.02);
    }catch{}
  },[sfxOn]);
  const sfx=useCallback((kind)=>{
    if(kind==='swing')tone(700,.12,'sawtooth',.035,0,180);
    else if(kind==='hit')tone(120,.16,'square',.14,0,55);
    else if(kind==='ko'){tone(500,.45,'sawtooth',.1,0,70);tone(65,.5,'sine',.22,.08,38);}
    else if(kind==='special')tone(220,.45,'sawtooth',.09,0,880);
    else if(kind==='start')[523,659,784].forEach((f,i)=>tone(f,.18,'triangle',.12,i*.13));
    else if(kind==='win')[523,659,784,1047].forEach((f,i)=>tone(f,.24,'triangle',.13,i*.15));
    else if(kind==='join'){tone(659,.12,'triangle',.1);tone(880,.16,'triangle',.1,.1);}
    else if(kind==='ring'){tone(392,.25,'square',.08);tone(392,.25,'square',.08,.32);}
  },[tone]);
  return{playClip,stopVoice,sfx};
}

function drawArena(canvas,state,selfId,display,particles,now){
  const ctx=canvas.getContext('2d'); if(!ctx)return;
  const rect=canvas.getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(320,rect.width),h=Math.max(320,rect.height);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=w*dpr;canvas.height=h*dpr;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const scale=Math.min(w,h)/(ARENA_RADIUS*2+92), cx=w/2, cy=h/2;
  const X=x=>cx+x*scale,Y=y=>cy+y*scale;
  const bg=ctx.createRadialGradient(cx,cy,20,cx,cy,Math.max(w,h)/1.4);
  bg.addColorStop(0,'#33256e');bg.addColorStop(1,'#171233');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const crowd=['#ffb703','#ef476f','#06d6a0','#4cc9f0','#fff6e5'];
  for(let i=0;i<90;i++){
    const ring=i%3,a=(i/30)*Math.PI*2+ring*.23,r=(ARENA_RADIUS+24+ring*17)*scale;
    const wob=Math.sin(now/420+i)*2;
    ctx.globalAlpha=.67;ctx.fillStyle=crowd[i%5];ctx.beginPath();ctx.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r+wob,Math.max(2.4,5*scale),0,7);ctx.fill();
  }
  ctx.globalAlpha=1;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.39,x=cx+Math.cos(a)*(ARENA_RADIUS+18)*scale,y=cy+Math.sin(a)*(ARENA_RADIUS+18)*scale;
    ctx.strokeStyle='#5b3214';ctx.lineWidth=Math.max(3,6*scale);ctx.beginPath();ctx.moveTo(x,y+16*scale);ctx.lineTo(x,y);ctx.stroke();
    const flick=1+Math.sin(now/90+i*2)*.16,fr=24*scale*flick;
    const flame=ctx.createRadialGradient(x,y-8*scale,1,x,y-8*scale,fr);
    flame.addColorStop(0,'#fff6e5');flame.addColorStop(.35,'#ffb703');flame.addColorStop(.7,'#f4840c');flame.addColorStop(1,'rgba(244,132,12,0)');
    ctx.fillStyle=flame;ctx.beginPath();ctx.arc(x,y-8*scale,fr,0,7);ctx.fill();
  }
  const sand=ctx.createRadialGradient(cx,cy,10,cx,cy,ARENA_RADIUS*scale);
  sand.addColorStop(0,'#e8b06a');sand.addColorStop(.65,'#d18a3f');sand.addColorStop(1,'#a86428');
  ctx.fillStyle=sand;ctx.beginPath();ctx.arc(cx,cy,ARENA_RADIUS*scale,0,7);ctx.fill();
  ctx.lineWidth=Math.max(5,11*scale);ctx.strokeStyle='#7a3f12';ctx.stroke();
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,ARENA_RADIUS*scale,0,7);ctx.clip();
  for(let i=0;i<140;i++){
    const a=(i*137.5)%360*Math.PI/180,r=((i*73)%310)*scale;
    ctx.fillStyle='rgba(255,240,200,.28)';ctx.beginPath();ctx.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,Math.max(1,2.4*scale),0,7);ctx.fill();
  }
  [0.33,0.62,0.88].forEach(p=>{ctx.strokeStyle='rgba(122,63,18,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,ARENA_RADIUS*p*scale,0,7);ctx.stroke();});
  const ring=state.ringRadius||ARENA_RADIUS;
  if(ring<ARENA_RADIUS){
    ctx.beginPath();ctx.arc(cx,cy,ARENA_RADIUS*scale,0,7);ctx.arc(cx,cy,ring*scale,0,7,true);ctx.fillStyle='rgba(190,24,60,.42)';ctx.fill('evenodd');
  }
  ctx.fillStyle='#ef476f';ctx.beginPath();ctx.arc(cx,cy,42*scale,0,7);ctx.fill();
  ctx.fillStyle='#ffb703';ctx.beginPath();ctx.arc(cx,cy,31*scale,0,7);ctx.fill();
  ctx.fillStyle='#7a2d00';ctx.font=`800 ${34*scale}px "Baloo Tammudu 2",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('బా',cx,cy+2);
  ctx.setLineDash([10*scale,8*scale]);ctx.lineDashOffset=-now/45;
  ctx.strokeStyle=ring<ARENA_RADIUS?'#ff3355':'#fff6e5';ctx.lineWidth=Math.max(2,4*scale);
  ctx.beginPath();ctx.arc(cx,cy,ring*scale,0,7);ctx.stroke();ctx.setLineDash([]);
  ctx.restore();
  const fighters=[...(state.fighters||[])].sort((a,b)=>(display.get(a.id)?.y??a.y)-(display.get(b.id)?.y??b.y));
  for(const f of fighters){
    const p=display.get(f.id)||f,x=X(p.x),y=Y(p.y),c=characterById(f.characterId),r=27*scale;
    const bob=f.alive?Math.sin(now/260+f.x)*2*scale:0;
    if(now-f.swingAt<240&&f.alive){
      ctx.save();ctx.globalAlpha=.34;ctx.fillStyle=c.color;ctx.beginPath();ctx.moveTo(x,y+bob);
      ctx.arc(x,y+bob,f.reachForDraw||c.reach*scale,f.angle-1.1,f.angle+1.1);ctx.closePath();ctx.fill();
      const sweep=f.angle-1.1+((now-f.swingAt)/240)*2.2;
      ctx.globalAlpha=.9;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y+bob);ctx.lineTo(x+Math.cos(sweep)*c.reach*scale,y+bob+Math.sin(sweep)*c.reach*scale);ctx.stroke();ctx.restore();
    }
    if(now-f.specialAt<480&&f.alive){
      const p2=(now-f.specialAt)/480;ctx.save();ctx.globalAlpha=1-p2;ctx.strokeStyle=c.color;ctx.lineWidth=7*scale;
      ctx.beginPath();ctx.arc(x,y,150*scale*p2,0,7);ctx.stroke();ctx.restore();
    }
    ctx.save();if(!f.alive)ctx.globalAlpha=.45;
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x,y+r*.95,r*.95,r*.3,0,0,7);ctx.fill();
    ctx.fillStyle=now-f.hitAt<130?'#ffffff':c.color;ctx.strokeStyle=c.dark;ctx.lineWidth=4*scale;
    ctx.beginPath();ctx.arc(x,y+bob,r,0,7);ctx.fill();ctx.stroke();
    ctx.save();ctx.beginPath();ctx.arc(x,y+bob,r,0,7);ctx.clip();ctx.translate(x,y+bob);ctx.rotate(f.angle+.65);ctx.fillStyle=c.dark;ctx.fillRect(-r,-7*scale,r*2,14*scale);ctx.restore();
    const fx=Math.cos(f.angle),fy=Math.sin(f.angle),px=-fy,py=fx;
    const punch=now-f.swingAt<240?12*scale:0;
    [[-1,0],[1,punch]].forEach(([side,extra])=>{
      const hx=x+fx*(r*.75+extra)+px*side*r*.62,hy=y+bob+fy*(r*.75+extra)+py*side*r*.62;
      ctx.fillStyle=c.skin;ctx.strokeStyle=c.dark;ctx.lineWidth=3*scale;ctx.beginPath();ctx.arc(hx,hy,10*scale,0,7);ctx.fill();ctx.stroke();
    });
    if(c.staff){ctx.strokeStyle='#7a3f12';ctx.lineWidth=6*scale;ctx.beginPath();ctx.moveTo(x+px*r,y+bob+py*r-r);ctx.lineTo(x+px*r*.7,y+bob+py*r*.7+r*1.2);ctx.stroke();}
    const hx=x+fx*r*.38,hy=y+bob+fy*r*.38,hr=r*.62;
    ctx.fillStyle=c.skin;ctx.beginPath();ctx.arc(hx,hy,hr,0,7);ctx.fill();
    if(f.isBaba){
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(hx+fx*hr*.25,hy+fy*hr*.25+hr*.35,hr*.72,0,Math.PI);ctx.fill();
      ctx.fillStyle='#ef476f';ctx.beginPath();ctx.arc(hx-fx*hr*.18,hy-fy*hr*.18-hr*.38,hr*.72,Math.PI,0);ctx.fill();
      ctx.fillStyle='#ffb703';ctx.beginPath();ctx.arc(hx-fx*hr*.18,hy-fy*hr*.18-hr*1.02,hr*.25,0,7);ctx.fill();
    }else{
      ctx.fillStyle=c.hair;ctx.beginPath();ctx.arc(hx-fx*hr*.22,hy-fy*hr*.22-hr*.18,hr*.78,Math.PI*.95,Math.PI*2.05);ctx.fill();
      if(c.bun){ctx.beginPath();ctx.arc(hx-px*hr*.85,hy-py*hr*.85-hr*.45,hr*.42,0,7);ctx.fill();ctx.fillStyle='#ffb703';ctx.beginPath();ctx.arc(hx-px*hr*.85,hy-py*hr*.85-hr*.45,hr*.15,0,7);ctx.fill();}
      if(c.beard){ctx.fillStyle='#4a2c14';ctx.beginPath();ctx.arc(hx+fx*hr*.28,hy+fy*hr*.28+hr*.3,hr*.62,0,Math.PI);ctx.fill();}
    }
    ctx.fillStyle='#171233';
    [-0.32,0.32].forEach(off=>{ctx.beginPath();ctx.arc(hx+fx*hr*.48+px*off*hr,hy+fy*hr*.48+py*off*hr,Math.max(1.8,3*scale),0,7);ctx.fill();});
    if(!f.alive){ctx.strokeStyle='#e11d48';ctx.lineWidth=7*scale;ctx.beginPath();ctx.moveTo(x-r*.7,y-r*.7);ctx.lineTo(x+r*.7,y+r*.7);ctx.moveTo(x+r*.7,y-r*.7);ctx.lineTo(x-r*.7,y+r*.7);ctx.stroke();}
    ctx.restore();
    const label=f.isBaba?'★ Baba ★':f.name;
    ctx.font=`800 ${Math.max(12,16*scale)}px "Baloo 2",sans-serif`;ctx.textAlign='center';
    ctx.lineWidth=4;ctx.strokeStyle='rgba(23,18,51,.9)';ctx.strokeText(label,x,y-r-30*scale);
    ctx.fillStyle='#fff6e5';ctx.fillText(label,x,y-r-30*scale);
    const bw=76*scale,bh=Math.max(6,9*scale),bx=x-bw/2,by=y-r-22*scale,pct=Math.max(0,f.hp/f.maxHp);
    ctx.fillStyle='rgba(15,11,38,.78)';ctx.beginPath();ctx.roundRect(bx,by,bw,bh,bh/2);ctx.fill();
    ctx.fillStyle=pct>.5?'#22c55e':pct>.25?'#ffb703':'#ef476f';ctx.beginPath();ctx.roundRect(bx,by,bw*pct,bh,bh/2);ctx.fill();
    if(f.id===selfId){
      const ey=by+bh+3;ctx.fillStyle='rgba(15,11,38,.78)';ctx.beginPath();ctx.roundRect(bx,ey,bw,5,3);ctx.fill();
      ctx.fillStyle=f.energy>=100?'#ffd60a':'#4cc9f0';ctx.beginPath();ctx.roundRect(bx,ey,bw*(f.energy/100),5,3);ctx.fill();
      const ty=y-r-48*scale+Math.sin(now/240)*4;
      ctx.fillStyle='#ffd60a';ctx.beginPath();ctx.moveTo(x-10*scale,ty);ctx.lineTo(x+10*scale,ty);ctx.lineTo(x,ty+14*scale);ctx.closePath();ctx.fill();
    }
  }
  for(const p of particles){
    const age=(now-p.born)/520;if(age>1)continue;
    ctx.save();ctx.globalAlpha=1-age;ctx.fillStyle=p.color;
    ctx.beginPath();ctx.arc(X(p.x+p.vx*age),Y(p.y+p.vy*age),Math.max(2,5*scale*(1-age)),0,7);ctx.fill();ctx.restore();
  }
}

export default function App(){
  const socketRef=useRef(null);
  const [connected,setConnected]=useState(false);
  const [name,setName]=useState(()=>stored('ba-name','Vishnu'));
  const [characterId,setCharacterId]=useState(()=>stored('ba-character','veerudu'));
  const [voice,setVoice]=useState(()=>stored('ba-voice','1')!=='0');
  const [sfxOn,setSfxOn]=useState(()=>stored('ba-sfx','1')!=='0');
  const [room,setRoom]=useState(null);
  const [playerId,setPlayerId]=useState(null);
  const [joinCode,setJoinCode]=useState(()=>new URLSearchParams(location.search).get('room')?.toUpperCase()||'');
  const [error,setError]=useState('');
  const [pending,setPending]=useState('');
  const [homeIndex,setHomeIndex]=useState(0);
  const [latestLine,setLatestLine]=useState(null);
  const [copied,setCopied]=useState(false);
  const {playClip,stopVoice,sfx}=useAudio(voice,sfxOn);
  const audioRef=useRef({playClip,sfx}); audioRef.current={playClip,sfx};
  const roomRef=useRef(null); roomRef.current=room;
  const displayRef=useRef(new Map()); const particlesRef=useRef([]); const seenFxRef=useRef(new Set());
  const canvasRef=useRef(null);
  const inputRef=useRef({dx:0,dy:0,attack:false,special:false});
  const keysRef=useRef(new Set()); const joyRef=useRef({dx:0,dy:0}); const buttonsRef=useRef({attack:false,special:false});
  const [joyKnob,setJoyKnob]=useState({x:0,y:0});
  const [held,setHeld]=useState({attack:false,special:false});
  const [showGo,setShowGo]=useState(false); const prevStateRef=useRef(null);

  useEffect(()=>{store('ba-name',name)},[name]);
  useEffect(()=>{store('ba-character',characterId)},[characterId]);
  useEffect(()=>{store('ba-voice',voice?'1':'0');if(!voice)stopVoice();},[voice,stopVoice]);
  useEffect(()=>{store('ba-sfx',sfxOn?'1':'0')},[sfxOn]);
  useEffect(()=>{const t=setInterval(()=>setHomeIndex(i=>(i+1)%HOME_LINES.length),4200);return()=>clearInterval(t)},[]);

  const sendInput=useCallback(()=>{
    const keys=keysRef.current;
    let dx=joyRef.current.dx,dy=joyRef.current.dy;
    if(keys.has('a')||keys.has('arrowleft'))dx-=1;
    if(keys.has('d')||keys.has('arrowright'))dx+=1;
    if(keys.has('w')||keys.has('arrowup'))dy-=1;
    if(keys.has('s')||keys.has('arrowdown'))dy+=1;
    const next={dx,dy,attack:buttonsRef.current.attack||keys.has(' ')||keys.has('j'),special:buttonsRef.current.special||keys.has('k')||keys.has('shift')};
    const prev=inputRef.current;
    if(Math.abs(next.dx-prev.dx)>.01||Math.abs(next.dy-prev.dy)>.01||next.attack!==prev.attack||next.special!==prev.special){
      inputRef.current=next;socketRef.current?.emit('input',next);
    }
  },[]);

  useEffect(()=>{
    const socket=io();socketRef.current=socket;
    socket.on('connect',()=>{
      setConnected(true);
      let session=null;try{session=JSON.parse(localStorage.getItem('ba-session')||'null')}catch{}
      const queryRoom=new URLSearchParams(location.search).get('room')?.toUpperCase();
      if(session?.code&&session?.playerId&&(!queryRoom||queryRoom===session.code)){
        socket.emit('rejoinRoom',{code:session.code,playerId:session.playerId,name:stored('ba-name','Vishnu'),characterId:stored('ba-character','veerudu')},(res)=>{
          if(res?.ok){setRoom(res.room);setPlayerId(res.playerId);}
          else removeStored('ba-session');
        });
      }
    });
    socket.on('disconnect',()=>setConnected(false));
    socket.on('roomUpdate',(next)=>{
      setRoom(next);
      for(const fx of next.fx||[]){
        if(seenFxRef.current.has(fx.seq))continue;seenFxRef.current.add(fx.seq);
        if(Date.now()-fx.at>4000)continue;
        if(fx.type==='hit'){
          audioRef.current.sfx('hit');
          for(let i=0;i<12;i++){const a=Math.random()*Math.PI*2,s=35+Math.random()*95;particlesRef.current.push({x:fx.x,y:fx.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color:fx.color,born:Date.now()});}
        }else if(['swing','ko','special','start','win','ring'].includes(fx.type))audioRef.current.sfx(fx.type);
      }
      if(seenFxRef.current.size>300)seenFxRef.current=new Set([...seenFxRef.current].slice(-120));
    });
    socket.on('babaLine',(line)=>{
      setLatestLine(line);
      if(Date.now()-line.at<=4000)audioRef.current.playClip(line.clip,{important:line.important});
      if(line.kind==='join')audioRef.current.sfx('join');
    });
    return()=>socket.disconnect();
  },[]);

  useEffect(()=>{
    if(!room||room.state==='lobby')return;
    let raf;
    const loop=()=>{
      const canvas=canvasRef.current,state=roomRef.current;
      if(canvas&&state){
        for(const f of state.fighters||[]){
          const old=displayRef.current.get(f.id);
          if(!old)displayRef.current.set(f.id,{x:f.x,y:f.y});
          else{old.x+=(f.x-old.x)*.35;old.y+=(f.y-old.y)*.35;}
        }
        particlesRef.current=particlesRef.current.filter(p=>Date.now()-p.born<560);
        drawArena(canvas,state,playerId,displayRef.current,particlesRef.current,Date.now());
      }
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf);
  },[room?.state,playerId]);

  useEffect(()=>{
    const down=(e)=>{
      const tag=document.activeElement?.tagName;
      if(tag==='INPUT'||tag==='TEXTAREA')return;
      const key=e.key.toLowerCase();
      if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();
      keysRef.current.add(key);sendInput();
    };
    const up=(e)=>{keysRef.current.delete(e.key.toLowerCase());sendInput();};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
  },[sendInput]);

  const emitAck=(event,payload)=>new Promise(resolve=>{
    if(!socketRef.current?.connected)return resolve({ok:false,error:'Still connecting… try again in a second.'});
    socketRef.current.emit(event,payload,resolve);
  });
  const enterRoom=async(event,payload,pendingLabel)=>{
    if(!name.trim()){setError('Enter your name first, warrior!');return;}
    setError('');setPending(pendingLabel);
    const res=await emitAck(event,{...payload,name:name.trim().slice(0,16),characterId});
    setPending('');
    if(!res?.ok){setError(res?.error||'Something went wrong. Try again.');return;}
    setRoom(res.room);setPlayerId(res.playerId);
    store('ba-session',JSON.stringify({code:res.code,playerId:res.playerId}));
    history.replaceState(null,'',`?room=${res.code}`);
  };
  const leave=()=>{
    socketRef.current?.emit('leaveRoom');removeStored('ba-session');
    setRoom(null);setPlayerId(null);setLatestLine(null);displayRef.current.clear();seenFxRef.current.clear();
    history.replaceState(null,'',location.pathname);
  };
  const selectFighter=(id)=>{
    setCharacterId(id);
    if(room?.state==='lobby')socketRef.current?.emit('selectCharacter',{characterId:id});
  };
  const toggleVoice=(next)=>{setVoice(next);if(next)setTimeout(()=>playClip('home0',{force:true}),30);};
  useEffect(()=>{ if(prevStateRef.current==='countdown'&&room?.state==='playing'){setShowGo(true);const t=setTimeout(()=>setShowGo(false),550);return()=>clearTimeout(t);} prevStateRef.current=room?.state; },[room?.state]);
  const self=room?.players.find(p=>p.id===playerId);
  const selfFighter=room?.fighters.find(f=>f.id===playerId);
  const isHost=room?.hostId===playerId;
  const voted=room?.rematchVotes.includes(playerId);
  const winner=room?.fighters.find(f=>f.id===room.winnerId);
  const results=useMemo(()=>[...(room?.fighters||[])].sort((a,b)=>(b.alive-a.alive)||(b.hp-a.hp)),[room]);
  const confetti=useMemo(()=>Array.from({length:42},(_,i)=>({left:(i*37)%100,delay:(i%14)*.18,duration:2.6+(i%9)*.2,color:['#ffb703','#ef476f','#06d6a0','#4cc9f0','#fff6e5'][i%5],size:7+(i%4)*3})),[]);

  const joystick=(e)=>{
    const rect=e.currentTarget.getBoundingClientRect();
    let dx=(e.clientX-(rect.left+rect.width/2))/(rect.width/2);
    let dy=(e.clientY-(rect.top+rect.height/2))/(rect.height/2);
    const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}
    if(Math.hypot(dx,dy)<.14){dx=0;dy=0;}
    joyRef.current={dx,dy};setJoyKnob({x:dx*34,y:dy*34});sendInput();
  };
  const joystickEnd=()=>{joyRef.current={dx:0,dy:0};setJoyKnob({x:0,y:0});sendInput();};
  const hold=(key,value)=>{buttonsRef.current[key]=value;setHeld(h=>({...h,[key]:value}));sendInput();};

  if(!room){
    const line=HOME_LINES[homeIndex];
    return <main className="page home-page">
      <div className="home-column">
        <div className="home-toggles"><Toggles voice={voice} sfx={sfxOn} onVoice={toggleVoice} onSfx={setSfxOn}/></div>
        <div className="eyebrow">బాబా అఖాడా సమర్పించు</div>
        <h1 className="game-title"><span>BATTLE</span><span>ARENA</span></h1>
        <p className="subtitle">4 fighters · 1 ring · endless Baba commentary</p>
        <section className="baba-row">
          <button type="button" className="baba-tap" onClick={()=>playClip(line.clip,{force:true})} aria-label="Tap Baba — he talks!"><BabaFigure size={118}/></button>
          <div><Bubble line={line}/><div className="tap-caption">👆 Tap Baba — he talks!</div></div>
        </section>
        <div className="fighter-strip">{CHARACTERS.map((c,i)=><div key={c.id} style={{animationDelay:`${i*.45}s`}}><FighterAvatar character={c} size={64}/></div>)}</div>
        <section className="main-card">
          <label className="field-label" htmlFor="warrior-name">YOUR WARRIOR NAME</label>
          <input id="warrior-name" className="name-input" value={name} maxLength={16} placeholder="e.g. Vishnu" onChange={e=>setName(e.target.value)}/>
          <h2 className="section-heading">CHOOSE YOUR FIGHTER</h2>
          <div className="fighter-grid">{CHARACTERS.map(c=><FighterCard key={c.id} character={c} selected={characterId===c.id} onSelect={selectFighter}/>)}</div>
          {error&&<div className="error-box">{error}</div>}
          <button type="button" className="hero-button" disabled={Boolean(pending)} onClick={()=>enterRoom('createRoom',{mode:'baba'},'baba')}>
            <BabaFigure size={34} className="mini-baba"/><span>{pending==='baba'?'Baba is coming…':'Play with Baba!'}</span>
          </button>
          <p className="button-caption">Baba himself enters the ring, fights you, and teases you in Telugu the whole match. Friends can still join with the room code.</p>
          <button type="button" className="create-button" disabled={Boolean(pending)} onClick={()=>enterRoom('createRoom',{mode:'friends'},'create')}>
            {pending==='create'?'Opening the akhada…':'⚔ Create Room — Play with Friends'}
          </button>
          <p className="button-caption">You get a private invite code. Share this link with friends, then give them the code. Bots fill empty slots, so you can also fight solo.</p>
          <div className="divider"><span>OR JOIN A FRIEND</span></div>
          <div className="join-row">
            <input className="code-input" value={joinCode} maxLength={6} placeholder="ROOM CODE" onChange={e=>setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/>
            <button type="button" className="join-button" disabled={joinCode.length<4||Boolean(pending)} onClick={()=>enterRoom('joinRoom',{code:joinCode},'join')}>{pending==='join'?'Joining…':'Join Room'}</button>
          </div>
          {!connected&&<p className="connecting">Connecting to the akhada…</p>}
        </section>
        <section className="help-grid">
          <div className="help-card"><strong>Move</strong><span>WASD / arrow keys, or the on-screen joystick</span></div>
          <div className="help-card"><strong>Attack</strong><span>Space / J, or tap ATK — hold to keep swinging</span></div>
          <div className="help-card"><strong>Special</strong><span>K / Shift, or SP when your energy bar is full</span></div>
        </section>
        <footer className="footer">Last fighter standing wins. After 40 seconds the ring shrinks — stay in the middle!</footer>
      </div>
    </main>;
  }

  const header=<header className="room-header">
    <BabaFigure size={64}/><Bubble line={latestLine||room.latestLine} small/>
    <div className="header-toggles"><Toggles voice={voice} sfx={sfxOn} onVoice={toggleVoice} onSfx={setSfxOn}/></div>
  </header>;

  if(room.state==='lobby'){
    const slots=[];
    for(const p of room.players)slots.push({type:'human',player:p});
    if(room.mode==='baba')slots.push({type:'baba'});
    while(slots.length<4)slots.push({type:'empty',key:slots.length});
    const startLabel=room.mode==='baba'?'⚔ Fight Baba!':room.humanCount>1?'⚔ Start Battle':'⚔ Start vs Bots';
    return <main className="page room-page">{header}
      <section className="lobby-card">
        <div className="invite-label">PRIVATE ROOM · INVITE CODE</div>
        <div className="room-code">{room.code}</div>
        <button type="button" className="copy-button" onClick={async()=>{try{await navigator.clipboard.writeText(room.code)}catch{}setCopied(true);setTimeout(()=>setCopied(false),1800);}}>{copied?'Copied!':'Copy code'}</button>
        <p className="lobby-helper">{room.mode==='baba'
          ?'Baba is already in the ring waiting for you! Friends can join too — share this link, then give them this code. Bots fill any empty slots.'
          :"Share this link with your friends, then tell them this code — they tap Join Room and enter it. Up to 4 humans; bots fill the rest."}</p>
        <h2 className="roster-heading">{room.mode==='baba'?'YOU VS BABA — WARRIORS IN THE ROOM':`WARRIORS IN THE ROOM (${room.humanCount}/4)`}</h2>
        <div className="slot-grid">{slots.map((slot,i)=>{
          if(slot.type==='empty')return <div className="slot empty" key={`empty-${i}`}><strong>Empty slot</strong><span>A bot will fight here</span></div>;
          if(slot.type==='baba')return <div className="slot baba-slot" key="baba"><FighterAvatar character="baba" size={62}/><strong style={{color:'#f4840c'}}>Baba</strong><span>The Akhada Master</span><span className="ready-text">★ Ready to fight you! ★</span></div>;
          const p=slot.player,c=characterById(p.characterId);
          const sub=[c.name,p.host?'Host':null,p.id===playerId?'You':null].filter(Boolean).join(' · ');
          return <div className={`slot ${p.id===playerId?'mine':''}`} key={p.id}><FighterAvatar character={c} size={62}/><strong style={{color:c.color}}>{p.name}</strong><span>{sub}</span><span className={p.ready?'ready-text':'dim-text'}>{!p.connected?'Reconnecting…':p.ready?'Ready!':'Choosing…'}</span></div>;
        })}</div>
        <h2 className="section-heading left">YOUR FIGHTER</h2>
        <div className="fighter-grid compact-grid">{CHARACTERS.map(c=><FighterCard key={c.id} character={c} compact selected={characterId===c.id} onSelect={selectFighter}/>)}</div>
        {error&&<div className="error-box">{error}</div>}
        <div className="lobby-actions">
          <button type="button" className={`ready-button ${self?.ready?'ready':''}`} onClick={()=>socketRef.current?.emit('setReady',{ready:!self?.ready})}>{self?.ready?'✓ Ready!':"I'm Ready"}</button>
          {isHost
            ?<button type="button" className="start-button" disabled={pending==='start'} onClick={async()=>{setPending('start');const res=await emitAck('startGame',{});setPending('');if(!res?.ok)setError(res?.error||'Could not start.');}}>{pending==='start'?'Starting…':startLabel}</button>
            :<div className="waiting-box">Waiting for the host to start the battle…</div>}
        </div>
        <div className="mobile-toggles"><Toggles voice={voice} sfx={sfxOn} onVoice={toggleVoice} onSfx={setSfxOn}/></div>
        <button type="button" className="leave-link" onClick={leave}>Leave room</button>
      </section>
    </main>;
  }

  const countdown=showGo?'GO!':room.countdownMs>2000?'3':room.countdownMs>1000?'2':room.countdownMs>0?'1':'GO!';
  const rematchLabel=room.humanCount>1?`Rematch! (${room.rematchVotes.length}/${room.humanCount} ready)`:room.mode==='baba'?'⚔ Fight Baba Again!':'⚔ Rematch vs Bots';
  return <main className="battle-page">{header}
    <section className="arena-wrap">
      <canvas ref={canvasRef} className="arena-canvas"/>
      <div className="hp-chips">{room.fighters.map(f=>{const c=characterById(f.characterId),pct=Math.max(0,f.hp/f.maxHp*100);return <div className={`hp-chip ${f.alive?'':'dead'}`} key={f.id}>
        <strong style={{color:c.color}}>{f.isBaba?'★ Baba ★':`${f.name}${f.id===playerId?' (you)':''}`}</strong>
        <span className="chip-bar"><i style={{width:`${pct}%`,background:pct>50?'#22c55e':pct>25?'#ffb703':'#ef476f'}}/></span>
      </div>;})}</div>
      {(room.state==='countdown'||showGo)&&<div className="countdown-overlay"><div className="countdown-te">సిద్ధంగా ఉండండి!</div><div className="countdown-number" key={countdown}>{countdown}</div><div>Round {room.round} · last fighter standing wins</div></div>}
      {selfFighter&&!selfFighter.alive&&room.state==='playing'&&<div className="out-pill">You're out! Watch the rest of the fight — and plan your revenge.</div>}
      <div className="desktop-hint">WASD / arrows to move · Space attack · K special</div>
      {room.state!=='finished'&&<>
        <div className="joystick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);joystick(e);}} onPointerMove={e=>{if(e.buttons)joystick(e);}} onPointerUp={joystickEnd} onPointerCancel={joystickEnd}>
          <div className="joystick-knob" style={{transform:`translate(${joyKnob.x}px,${joyKnob.y}px)`}}/>
        </div>
        <div className="battle-buttons">
          <button type="button" className={`sp-button ${selfFighter?.energy>=100?'full':''} ${held.special?'held':''}`}
            onPointerDown={e=>{e.preventDefault();hold('special',true);}} onPointerUp={()=>hold('special',false)} onPointerLeave={()=>hold('special',false)} onPointerCancel={()=>hold('special',false)}>SP</button>
          <button type="button" className={`atk-button ${held.attack?'held':''}`}
            onPointerDown={e=>{e.preventDefault();hold('attack',true);}} onPointerUp={()=>hold('attack',false)} onPointerLeave={()=>hold('attack',false)} onPointerCancel={()=>hold('attack',false)}>ATK</button>
        </div>
      </>}
      {room.state==='finished'&&winner&&<div className="winner-overlay">
        {confetti.map((p,i)=><span className="confetti" key={i} style={{left:`${p.left}%`,width:p.size,height:p.size*1.6,background:p.color,animationDelay:`${p.delay}s`,animationDuration:`${p.duration}s`}}/>)}
        <section className="winner-card">
          <div className="winner-te">{winner.id===playerId?'నువ్వే ఛాంపియన్!':'యుద్ధం ముగిసింది!'}</div>
          <div className="winner-avatar"><FighterAvatar character={winner.characterId} size={104}/></div>
          <h2 style={{color:characterById(winner.characterId).color}}>{winner.isBaba?'Baba wins!':`${winner.name} wins!`}</h2>
          <p>{characterById(winner.characterId).name} · {winner.kills} knockout{winner.kills===1?'':'s'} · Round {room.round}</p>
          <div className="results">{results.map(f=>{const c=characterById(f.characterId);return <div className="result-row" key={f.id}>
            <strong style={{color:c.color}}>{f.isBaba?'★ Baba ★':`${f.name}${f.id===playerId?' (you)':''}`}</strong>
            <span>{f.alive?`${Math.ceil(f.hp)} HP left`:'Knocked out'} · {f.kills} KO{f.kills===1?'':'s'}{room.rematchVotes.includes(f.id)?' · rematch ✓':''}</span>
          </div>;})}</div>
          <button type="button" className="rematch-button" disabled={voted} onClick={()=>socketRef.current?.emit('rematchVote',{})}>
            {voted?`Waiting for others… (${room.rematchVotes.length}/${room.humanCount})`:rematchLabel}
          </button>
          <button type="button" className="winner-leave" onClick={leave}>Leave room</button>
        </section>
      </div>}
    </section>
  </main>;
}

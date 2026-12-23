import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { ARENA_RADIUS, BOTS, CHARACTERS, CODE_CHARS, IMPORTANT_LINES, LINES, characterById } from '../shared/game.js';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const PORT=process.env.PORT||3001;
const TEST_MODE=process.env.NODE_ENV==='test';
const rooms=new Map();
const app=express();
app.get('/health',(_req,res)=>res.json({ok:true,game:'BATTLE ARENA',rooms:rooms.size}));
const distDir=path.join(__dirname,'..','dist');
if(fs.existsSync(distDir)){
  app.use(express.static(distDir));
  app.get('*',(req,res,next)=>{ if(req.path.startsWith('/socket.io')) return next(); res.sendFile(path.join(distDir,'index.html')); });
}else app.get('/',(_req,res)=>res.send('BATTLE ARENA server is running. Build the client with `npm run build`, or use `npm run dev`.'));
const server=http.createServer(app);
const io=new Server(server,{cors:{origin:'*'}});

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cleanName=(raw)=>String(raw??'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
const cleanCharacter=(id)=>CHARACTERS.some(c=>c.id===id)?id:CHARACTERS[0].id;
const makeCode=()=>Array.from({length:6},()=>CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)]).join('');
let lineSeq=0, fxSeq=0;

function snapshot(room){
  return {
    code:room.code, mode:room.mode, state:room.state, round:room.round,
    hostId:room.hostId, humanCount:room.players.size,
    players:[...room.players.values()].map(p=>({id:p.id,name:p.name,characterId:p.characterId,ready:p.ready,host:p.id===room.hostId,connected:p.connected})),
    fighters:room.fighters.map(f=>({
      id:f.id,name:f.name,characterId:f.characterId,isBot:f.isBot,isBaba:f.isBaba,
      x:Math.round(f.x*10)/10,y:Math.round(f.y*10)/10,angle:f.angle,
      hp:Math.max(0,Math.round(f.hp*10)/10),maxHp:f.maxHp,energy:Math.round(f.energy),
      alive:f.alive,kills:f.kills,swingAt:f.swingAt,hitAt:f.hitAt,specialAt:f.specialAt,
    })),
    ringRadius:Math.round(room.ringRadius), elapsed:room.elapsed,
    countdownMs:room.state==='countdown'?Math.max(0,room.countdownEndsAt-Date.now()):0,
    winnerId:room.winnerId, rematchVotes:[...room.rematchVotes],
    latestLine:room.latestLine, fx:room.fx.slice(-24),
  };
}
const emitRoom=(room)=>io.to(room.code).emit('roomUpdate',snapshot(room));
function say(room,kind){
  const lines=LINES[kind]; if(!lines) return;
  const index=Math.floor(Math.random()*lines.length);
  const line={seq:++lineSeq,kind,index,clip:`${kind}${index}`,te:lines[index][0],en:lines[index][1],at:Date.now(),important:IMPORTANT_LINES.has(kind)};
  room.latestLine=line;
  io.to(room.code).emit('babaLine',line);
}
function addFx(room,fx){ room.fx.push({seq:++fxSeq,at:Date.now(),...fx}); if(room.fx.length>60) room.fx.splice(0,room.fx.length-60); }

function addPlayer(socket,room,{name,characterId,playerId}){
  const id=playerId||crypto.randomUUID();
  let player=room.players.get(id);
  if(player){ player.socketId=socket.id; player.connected=true; if(name)player.name=cleanName(name)||player.name; if(characterId)player.characterId=cleanCharacter(characterId); }
  else { player={id,socketId:socket.id,name:cleanName(name),characterId:cleanCharacter(characterId),ready:false,connected:true}; room.players.set(id,player); }
  socket.join(room.code); socket.data.roomCode=room.code; socket.data.playerId=id;
  room.updatedAt=Date.now();
  return player;
}
function createRoom(socket,payload,ack){
  const name=cleanName(payload?.name);
  if(!name) return ack?.({ok:false,error:'Enter your name first, warrior!'});
  let code=makeCode(); while(rooms.has(code)) code=makeCode();
  const room={code,mode:payload?.mode==='baba'?'baba':'friends',state:'lobby',round:1,hostId:null,
    players:new Map(),fighters:[],ringRadius:ARENA_RADIUS,elapsed:0,countdownEndsAt:0,startedAt:0,
    winnerId:null,rematchVotes:new Set(),latestLine:null,fx:[],timer:null,updatedAt:Date.now(),
    ringAnnounced:false,lastTauntAt:0,lastBabaHitLineAt:0,lastBabaHurtLineAt:0};
  rooms.set(code,room);
  const player=addPlayer(socket,room,{name,characterId:payload?.characterId});
  room.hostId=player.id;
  say(room,'welcome'); emitRoom(room);
  ack?.({ok:true,code,playerId:player.id,mode:room.mode,room:snapshot(room)});
}
function joinRoom(socket,payload,ack,{rejoin=false}={}){
  const code=String(payload?.code||'').trim().toUpperCase();
  const room=rooms.get(code);
  if(!room) return ack?.({ok:false,error:rejoin?'This room no longer exists.':'That room code was not found. Check the code and try again.'});
  const existing=payload?.playerId?room.players.get(payload.playerId):null;
  if(existing){
    const player=addPlayer(socket,room,{name:payload.name,characterId:payload.characterId,playerId:existing.id});
    emitRoom(room);
    return ack?.({ok:true,code,playerId:player.id,mode:room.mode,room:snapshot(room)});
  }
  if(rejoin) return ack?.({ok:false,error:'You are not in this room anymore.'});
  const name=cleanName(payload?.name);
  if(!name) return ack?.({ok:false,error:'Enter your name first, warrior!'});
  if(room.state!=='lobby') return ack?.({ok:false,error:'That battle is already running. Ask the host for a rematch invite, or create your own room.'});
  const max=room.mode==='baba'?3:4;
  if(room.players.size>=max) return ack?.({ok:false,error:room.mode==='baba'?'This room is full — Baba himself takes the fourth slot!':'This room already has 4 players.'});
  const player=addPlayer(socket,room,{name,characterId:payload?.characterId});
  say(room,'join'); emitRoom(room);
  ack?.({ok:true,code,playerId:player.id,mode:room.mode,room:snapshot(room)});
}
function currentRoom(socket){
  const room=rooms.get(socket.data.roomCode||'');
  if(!room) return {};
  const player=room.players.get(socket.data.playerId||'');
  return {room,player};
}
function leaveRoom(socket,{explicit=true}={}){
  const {room,player}=currentRoom(socket);
  if(!room||!player) return;
  socket.leave(room.code); socket.data.roomCode=null; socket.data.playerId=null;
  if(!explicit){ player.connected=false; const f=room.fighters.find(x=>x.id===player.id); if(f) f.input={dx:0,dy:0,attack:false,special:false}; emitRoom(room); return; }
  room.players.delete(player.id); room.rematchVotes.delete(player.id);
  if(room.players.size===0){ if(room.timer)clearInterval(room.timer); rooms.delete(room.code); return; }
  if(room.hostId===player.id) room.hostId=[...room.players.keys()][0];
  const f=room.fighters.find(x=>x.id===player.id);
  if(f&&room.state!=='finished'){ f.isBot=true; }
  room.updatedAt=Date.now(); emitRoom(room);
}

function startBattle(room,{rematch=false}={}){
  const humans=[...room.players.values()];
  const roster=humans.map(p=>({id:p.id,name:p.name,characterId:p.characterId,isBot:false,isBaba:false}));
  if(room.mode==='baba') roster.push({id:`baba-${room.code}`,name:'Baba',characterId:'baba',isBot:true,isBaba:true});
  let botIndex=0;
  while(roster.length<4){ const b=BOTS[botIndex++]; roster.push({id:`bot-${room.code}-${botIndex}`,name:b.name,characterId:b.characterId,isBot:true,isBaba:false}); }
  room.fighters=roster.map((entry,i)=>{
    const c=characterById(entry.characterId);
    const a=-Math.PI/2+i*(Math.PI/2), r=ARENA_RADIUS*0.62;
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    return {...entry,x,y,vx:0,vy:0,angle:Math.atan2(-y,-x),hp:c.hp,maxHp:c.hp,speed:c.speed,damage:c.damage,reach:c.reach,
      energy:40,alive:true,kills:0,input:{dx:0,dy:0,attack:false,special:false},
      attackReadyAt:0,specialReadyAt:0,swingAt:0,hitAt:0,specialAt:0,lowHpAnnounced:false,
      phase:Math.random()*Math.PI*2,strafe:Math.random()<0.5?-1:1};
  });
  room.state='countdown'; room.countdownEndsAt=Date.now()+3000; room.elapsed=0;
  room.ringRadius=ARENA_RADIUS; room.ringAnnounced=false; room.winnerId=null;
  room.rematchVotes.clear(); room.fx=[]; room.lastTauntAt=Date.now();
  room.lastBabaHitLineAt=0; room.lastBabaHurtLineAt=0; room.updatedAt=Date.now();
  say(room,rematch?'rematch':room.mode==='baba'?'babaStart':'start');
  io.to(room.code).emit('gameStarted',{round:room.round,mode:room.mode,rematch});
  emitRoom(room);
  if(room.timer)clearInterval(room.timer);
  let last=Date.now();
  room.timer=setInterval(()=>{ const now=Date.now(); const dt=Math.min(0.1,(now-last)/1000); last=now; tick(room,dt,now); },33);
}
function finishBattle(room,winner){
  room.state='finished'; room.winnerId=winner?.id||null; room.updatedAt=Date.now();
  for(const f of room.fighters) f.input={dx:0,dy:0,attack:false,special:false};
  say(room,winner?.isBaba?'babaWin':'win');
  addFx(room,{type:'win',fighterId:winner?.id});
  emitRoom(room);
}
function damage(room,attacker,target,amount,kx,ky,now,{special=false}={}){
  if(!target.alive||room.state!=='playing')return;
  const before=target.hp;
  target.hp-=amount; target.vx+=kx; target.vy+=ky; target.hitAt=now;
  if(attacker&&attacker!==target) attacker.energy=clamp(attacker.energy+0.9*amount,0,100);
  addFx(room,{type:'hit',fighterId:target.id,attackerId:attacker?.id,x:target.x,y:target.y,color:characterById(target.characterId).color,amount:Math.round(amount*10)/10});
  const crossedLow=before>target.maxHp*0.25&&target.hp<=target.maxHp*0.25&&target.hp>0;
  if(target.hp<=0){
    target.hp=0; target.alive=false;
    if(attacker&&attacker!==target)attacker.kills+=1;
    addFx(room,{type:'ko',fighterId:target.id,x:target.x,y:target.y});
    say(room,target.isBaba?'babaKo':'ko');
  }else if(crossedLow&&!target.lowHpAnnounced){
    target.lowHpAnnounced=true;
    if(Math.random()<0.7)say(room,'lowHp');
  }else if(attacker?.isBaba&&!target.isBot&&now-room.lastBabaHitLineAt>7000&&Math.random()<0.5){
    room.lastBabaHitLineAt=now; say(room,'babaHit');
  }else if(target.isBaba&&attacker&&!attacker.isBot&&now-room.lastBabaHurtLineAt>7000&&Math.random()<0.5){
    room.lastBabaHurtLineAt=now; say(room,'babaHurt');
  }else if(!special&&amount>=16&&Math.random()<0.45){
    say(room,'hit');
  }
}
function tryAttack(room,f,now){
  if(!f.alive||now<f.attackReadyAt)return;
  const foes=room.fighters.filter(o=>o.alive&&o!==f);
  const nearest=foes.sort((a,b)=>dist(f,a)-dist(f,b))[0];
  if(nearest&&dist(f,nearest)<=f.reach+26)f.angle=Math.atan2(nearest.y-f.y,nearest.x-f.x);
  const cd=f.isBaba?580:f.isBot?720:500;
  f.attackReadyAt=now+cd; f.swingAt=now;
  addFx(room,{type:'swing',fighterId:f.id,x:f.x,y:f.y,angle:f.angle,reach:f.reach,color:characterById(f.characterId).color});
  const mult=f.isBaba?0.92:f.isBot?0.72:1;
  for(const target of foes){
    const d=dist(f,target); if(d>f.reach+20)continue;
    let diff=Math.atan2(target.y-f.y,target.x-f.x)-f.angle;
    while(diff>Math.PI)diff-=Math.PI*2; while(diff<-Math.PI)diff+=Math.PI*2;
    if(Math.abs(diff)>1.15)continue;
    const m=d||1;
    damage(room,f,target,f.damage*mult,(target.x-f.x)/m*260,(target.y-f.y)/m*260,now);
  }
}
function trySpecial(room,f,now){
  if(!f.alive||f.energy<100||now<f.specialReadyAt)return;
  f.energy=0; f.specialReadyAt=now+1000; f.specialAt=now;
  f.vx+=Math.cos(f.angle)*420; f.vy+=Math.sin(f.angle)*420;
  addFx(room,{type:'special',fighterId:f.id,x:f.x,y:f.y,color:characterById(f.characterId).color});
  say(room,f.isBaba?'babaSpecial':'special');
  for(const target of room.fighters.filter(o=>o.alive&&o!==f)){
    const d=dist(f,target); if(d>150)continue;
    const m=d||1, kb=520*(1-d/150)+80;
    damage(room,f,target,22,(target.x-f.x)/m*kb,(target.y-f.y)/m*kb,now,{special:true});
  }
}
function botInput(room,f,now){
  const foes=room.fighters.filter(o=>o.alive&&o!==f);
  if(!foes.length)return{dx:0,dy:0,attack:false,special:false};
  let pool=foes;
  if(f.isBaba){ const humans=foes.filter(o=>!o.isBot); if(humans.length)pool=humans; }
  const target=pool.sort((a,b)=>dist(f,a)-dist(f,b))[0];
  const d=dist(f,target), dx=(target.x-f.x)/(d||1), dy=(target.y-f.y)/(d||1);
  const centreDist=Math.hypot(f.x,f.y);
  let mx=0,my=0;
  if(centreDist>room.ringRadius-55){ mx=-f.x/(centreDist||1); my=-f.y/(centreDist||1); }
  else if(d>f.reach*0.75){ mx=dx; my=dy; }
  else {
    const s=Math.sin(now/700+f.phase)*f.strafe;
    mx=-dy*s-dx*0.25; my=dx*s-dy*0.25;
  }
  const m=Math.hypot(mx,my)||1;
  return{dx:mx/m,dy:my/m,attack:d<=f.reach+18,special:f.energy>=100&&d<150};
}
function tick(room,dt,now){
  if(room.state==='countdown'){
    if(now>=room.countdownEndsAt){ room.state='playing'; room.startedAt=now; room.lastTauntAt=now; addFx(room,{type:'start'}); }
    emitRoom(room); return;
  }
  if(room.state!=='playing')return;
  room.elapsed+=dt;
  room.ringRadius=room.elapsed<=40?ARENA_RADIUS:Math.max(120,ARENA_RADIUS-3.2*(room.elapsed-40));
  if(room.elapsed>40&&!room.ringAnnounced){ room.ringAnnounced=true; say(room,'ring'); addFx(room,{type:'ring'}); }
  const baba=room.fighters.find(f=>f.isBaba&&f.alive);
  if(baba&&now-room.lastTauntAt>=16000){ room.lastTauntAt=now; say(room,'babaTaunt'); }
  for(const f of room.fighters){
    if(!f.alive)continue;
    if(f.isBot)f.input=botInput(room,f,now);
    const input=f.input||{dx:0,dy:0};
    const im=Math.hypot(input.dx||0,input.dy||0);
    let mx=0,my=0;
    if(im>0.14){ mx=(input.dx/im)*Math.min(1,im); my=(input.dy/im)*Math.min(1,im); f.angle=Math.atan2(my,mx); }
    f.x+=(mx*f.speed+f.vx)*dt; f.y+=(my*f.speed+f.vy)*dt;
    const decay=Math.exp(-6*dt); f.vx*=decay; f.vy*=decay;
    const cd=Math.hypot(f.x,f.y), max=ARENA_RADIUS-22;
    if(cd>max){ f.x*=max/cd; f.y*=max/cd; }
    f.energy=clamp(f.energy+4.5*dt,0,100);
    if(input.attack)tryAttack(room,f,now);
    if(input.special)trySpecial(room,f,now);
    if(Math.hypot(f.x,f.y)>room.ringRadius)damage(room,null,f,7*dt,0,0,now,{special:true});
  }
  for(let i=0;i<room.fighters.length;i++)for(let j=i+1;j<room.fighters.length;j++){
    const a=room.fighters[i],b=room.fighters[j]; if(!a.alive||!b.alive)continue;
    const d=dist(a,b); if(d>=44||d===0)continue;
    const push=(44-d)/2,ux=(b.x-a.x)/d,uy=(b.y-a.y)/d;
    a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push;
  }
  const alive=room.fighters.filter(f=>f.alive);
  if(alive.length<=1)finishBattle(room,alive[0]||[...room.fighters].sort((a,b)=>b.hp-a.hp)[0]);
  else if(room.elapsed>=180)finishBattle(room,[...alive].sort((a,b)=>b.hp-a.hp)[0]);
  else emitRoom(room);
}

io.on('connection',(socket)=>{
  socket.on('createRoom',(payload,ack)=>createRoom(socket,payload||{},ack));
  socket.on('joinRoom',(payload,ack)=>joinRoom(socket,payload||{},ack));
  socket.on('rejoinRoom',(payload,ack)=>joinRoom(socket,payload||{},ack,{rejoin:true}));
  socket.on('selectCharacter',(payload={})=>{ const{room,player}=currentRoom(socket); if(!room||!player||room.state!=='lobby')return; player.characterId=cleanCharacter(payload.characterId); emitRoom(room); });
  socket.on('setReady',(payload={})=>{ const{room,player}=currentRoom(socket); if(!room||!player)return; player.ready=Boolean(payload.ready); emitRoom(room); });
  socket.on('startGame',(_payload,ack)=>{
    const{room,player}=currentRoom(socket);
    if(!room||!player)return ack?.({ok:false,error:'You are not in this room anymore.'});
    if(room.hostId!==player.id)return ack?.({ok:false,error:'Only the room host can start the battle.'});
    if(room.state!=='lobby')return ack?.({ok:false,error:'That battle is already running. Ask the host for a rematch invite, or create your own room.'});
    startBattle(room); ack?.({ok:true});
  });
  socket.on('input',(payload={})=>{
    const{room,player}=currentRoom(socket); if(!room||!player)return;
    const f=room.fighters.find(x=>x.id===player.id); if(!f||f.isBot)return;
    f.input={dx:clamp(Number(payload.dx)||0,-1,1),dy:clamp(Number(payload.dy)||0,-1,1),attack:Boolean(payload.attack),special:Boolean(payload.special)};
  });
  socket.on('rematchVote',(_payload,ack)=>{
    const{room,player}=currentRoom(socket);
    if(!room||!player||room.state!=='finished')return ack?.({ok:false});
    room.rematchVotes.add(player.id); emitRoom(room); ack?.({ok:true,votes:room.rematchVotes.size});
    if(room.rematchVotes.size>=room.players.size){ room.round+=1; startBattle(room,{rematch:true}); }
  });
  socket.on('leaveRoom',()=>leaveRoom(socket));
  socket.on('disconnect',()=>leaveRoom(socket,{explicit:false}));
  if(TEST_MODE){
    socket.on('test:skipCountdown',()=>{ const{room}=currentRoom(socket); if(room&&room.state==='countdown')room.countdownEndsAt=Date.now(); });
    socket.on('test:teleport',(p={})=>{ const{room}=currentRoom(socket); const f=room?.fighters.find(x=>x.id===p.fighterId); if(f){f.x=Number(p.x)||0;f.y=Number(p.y)||0;f.vx=0;f.vy=0;} });
    socket.on('test:setHp',(p={})=>{ const{room}=currentRoom(socket); const f=room?.fighters.find(x=>x.id===p.fighterId); if(f)f.hp=Number(p.hp); });
    socket.on('test:setEnergy',(p={})=>{ const{room}=currentRoom(socket); const f=room?.fighters.find(x=>x.id===p.fighterId); if(f)f.energy=Number(p.energy); });
  }
});
setInterval(()=>{ const cutoff=Date.now()-24*60*60*1000; for(const[code,room]of rooms)if(room.updatedAt<cutoff){if(room.timer)clearInterval(room.timer);rooms.delete(code);} },60*60*1000).unref?.();
server.listen(PORT,()=>console.log(`BATTLE ARENA listening on ${PORT}`));

// Canonical Battle Arena data: the original Muse game, ported faithfully.
export const ARENA_RADIUS = 330;
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const CHARACTERS = [
  { id:'veerudu', name:'Veerudu', title:'The Balanced Brawler', blurb:'No weakness, no mercy. The all-rounder.', color:'#ffb703', dark:'#b97e00', skin:'#a0663a', hair:'#171717', hp:120, speed:215, damage:13, reach:78, reachLabel:'Medium', dots:[3,3,3] },
  { id:'meena', name:'Merupu Meena', title:'Lightning on Two Feet', blurb:"Blink and she's already behind you.", color:'#ef476f', dark:'#b81f4b', skin:'#8a5632', hair:'#171717', hp:95, speed:265, damage:10, reach:70, reachLabel:'Short', dots:[3,5,2], bun:true },
  { id:'kittu', name:'Konda Kittu', title:'The Walking Mountain', blurb:'Hits like a falling boulder. Slowly.', color:'#06d6a0', dark:'#04805f', skin:'#7c4a28', hair:'#4a2c14', hp:165, speed:175, damage:17, reach:72, reachLabel:'Short', dots:[5,2,5], beard:true },
  { id:'nila', name:'Neeli Nila', title:'Long-Reach Trickster', blurb:'Her staff finds you before you find her.', color:'#4cc9f0', dark:'#1d7fa8', skin:'#b07a4a', hair:'#17365d', hp:105, speed:230, damage:11, reach:105, reachLabel:'Long', dots:[3,4,2], staff:true },
];
export const BABA_CHARACTER = { id:'baba', name:'Baba', title:'The Akhada Master', blurb:'He taught everyone else. Now he fights you.', color:'#f4840c', dark:'#b14c12', skin:'#b07a4a', hair:'#ffffff', hp:155, speed:228, damage:14, reach:86, reachLabel:'Long', dots:[4,3,4] };
export const ALL_CHARACTERS=[...CHARACTERS,BABA_CHARACTER];
export const characterById=(id)=>ALL_CHARACTERS.find(c=>c.id===id)||CHARACTERS[0];
export const BOTS=[
  {name:'Bot Raju',characterId:'meena'},
  {name:'Bot Seenu',characterId:'kittu'},
  {name:'Bot Lakshmi',characterId:'nila'},
  {name:'Bot Gopi',characterId:'veerudu'},
];

// Every line: Telugu first, English underneath, recorded clip <kind><index>.mp3.
export const LINES={
  home:[['సౌండ్ పెంచు బాబూ! నేను మాట్లాడతాను!',"Turn the sound up, child! I'll talk!"]],
  welcome:[
    ['రండి రండి! నా అఖాడా రెడీ! ధైర్యం ఉంటే లోపలికి రండి!','Come, come! My akhada is ready! Step in if you dare!'],
    ['హా హా! నలుగురు యోధులు, ఒకే ఛాంపియన్! ఎవరో చూద్దాం!',"Ha ha! Four warriors, one champion! Let's see who!"],
  ],
  join:[
    ['అరే! కొత్త యోధుడు వచ్చేశాడు! ఇక మజా మొదలు!','Hey! A new warrior has arrived! Now the fun begins!'],
    ['వచ్చావా బాబూ? గుండె ధైర్యం తెచ్చుకున్నావా?',"You've come, my child? Did you bring your courage?"],
  ],
  start:[
    ['మొదలుపెట్టండి! దెబ్బలు గట్టిగా కొట్టండి! ఎవరు గెలుస్తారో చూద్దాం!',"Begin! Hit hard! Let's see who wins!"],
    ['యుద్ధం మొదలైంది! పారిపోయే వాళ్ళకి నా దగ్గర మార్కులు లేవు!','The battle has begun! No marks from me for running away!'],
  ],
  hit:[
    ['అయ్యో! ఏం దెబ్బరా అది! నక్షత్రాలు కనిపిస్తున్నాయా?','Ouch! What a hit! Seeing stars yet?'],
    ['ఆహా! గట్టి దెబ్బ! నేను కూడా ఉలిక్కిపడ్డాను!','Wow, solid hit! Even I jumped!'],
  ],
  special:[['ప్రత్యేక శక్తి వచ్చేసింది! అందరూ జాగ్రత్త!','A special move! Everyone, careful!']],
  ko:[
    ['పడిపోయాడు! అయ్యో పాపం! నా కళ్ళలో నీళ్ళు వస్తున్నాయి!','Down he goes! Oh dear! Tears in my eyes!'],
    ['ఔట్! ఒక యోధుడు ఔట్! మిగిలినవాళ్ళు జాగ్రత్త!','Out! One warrior is out! Survivors, beware!'],
  ],
  ring:[['వలయం చిన్నదవుతోంది! మధ్యలోకి రండి, లేకపోతే దెబ్బ తింటారు!','The ring is shrinking! Get to the centre or take damage!']],
  lowHp:[['ఊపిరి ఆడటం లేదు! చివరి ప్రయత్నం చెయ్యి బాబూ!','Barely breathing! One last push, my child!']],
  win:[
    ['గెలిచేశాడు! ఛాంపియన్! నా ఆశీర్వాదం నీకే!','He wins! Champion! My blessings are yours!'],
    ['ఛాంపియన్ వచ్చేశాడు! మిఠాయిలు పంచండి, డప్పులు కొట్టండి!','The champion is here! Share the sweets, beat the drums!'],
  ],
  rematch:[['మళ్ళీ యుద్ధమా? హా హా! నాకు చాలా ఇష్టం!','A rematch? Ha ha! I love it!']],
  babaStart:[['నేనే బాబాని! నాతో యుద్ధమా? రా బాబూ, చూపించు నీ ధైర్యం!','I am Baba himself! Fighting me? Come, show your courage!']],
  babaHit:[
    ['హా హా! నా దెబ్బ ఎలా ఉంది? ఇంకా కావాలా?','Ha ha! How was my hit? Want more?'],
    ['అరే బాబూ! నా చేతి దెబ్బ తిన్నావా?','Hey child! Tasted my hand yet?'],
  ],
  babaHurt:[
    ['అయ్యో! నన్ను కొడతావా? సరే సరే, చూసుకుందాం!',"Ouch! You hit me? Alright, alright, we'll see!"],
    ['ఆహా! నీకు ధైర్యం ఎక్కువే! నేను కూడా మెచ్చుకున్నాను!',"Wow, you're brave! Even I'm impressed!"],
  ],
  babaSpecial:[['నా ప్రత్యేక శక్తి! పక్కకు జరగండి పిల్లలూ!','My special power! Move aside, children!']],
  babaKo:[['అయ్యయ్యో! నేను పడిపోయాను! నువ్వు గట్టివాడివే బాబూ!',"Oh no! I'm down! You're a tough one, child!"]],
  babaWin:[['హా హా హా! నేనే ఛాంపియన్! పెద్దవాళ్ళని గౌరవించాలి బాబూ!','Ha ha ha! I am the champion! Respect your elders, child!']],
  babaTaunt:[
    ['ఏంటి బాబూ, భయపడుతున్నావా? దగ్గరికి రా!','What, child, scared? Come closer!'],
    ['నేను ఇంకా యంగే! చూడు నా స్పీడు!',"I'm still young! Watch my speed!"],
  ],
};
export const HOME_LINES=[
  {clip:'home0',te:LINES.home[0][0],en:LINES.home[0][1]},
  {clip:'welcome0',te:LINES.welcome[0][0],en:LINES.welcome[0][1]},
  {clip:'babaStart0',te:LINES.babaStart[0][0],en:LINES.babaStart[0][1]},
  {clip:'welcome1',te:LINES.welcome[1][0],en:LINES.welcome[1][1]},
];
export const IMPORTANT_LINES=new Set(['ko','win','babaKo','babaWin','babaStart','start','rematch']);
export const VOICE_CLIPS=Object.entries(LINES).flatMap(([kind,lines])=>lines.map((_,i)=>`${kind}${i}`));

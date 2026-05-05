let mp={peer:null,conns:[],isHost:false,players:[],turn:0,single:true};
let game={hands:[],dealer:[],deck:[],bets:[]};

function deck(){
 const s=['♠','♥','♦','♣'],r=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
 let d=[]; for(let su of s)for(let ra of r)d.push({su,ra});
 return d.sort(()=>Math.random()-0.5);
}

function val(hand){
 let t=0,a=0;
 hand.forEach(c=>{
  if(c.ra==='A'){a++;t+=11;}
  else if(['K','Q','J'].includes(c.ra))t+=10;
  else t+=parseInt(c.ra);
 });
 while(t>21&&a){t-=10;a--;}
 return t;
}

function draw(){return game.deck.pop();}

function startSingle(){
 mp.single=true;
 mp.players=[{name:getName(),balance:250}];
 startGame();
}

function createRoom(){
 mp.single=false; mp.isHost=true;
 mp.peer=new Peer();
 mp.peer.on('open',id=>{
  let code=id.slice(0,6);
  document.getElementById('info').innerHTML="Code: "+code;
  mp.players.push({name:getName(),balance:250,id});
 });
 mp.peer.on('connection',c=>{
  mp.conns.push(c);
  c.on('data',d=>handle(d));
 });
}

function joinRoom(){
 let code=document.getElementById('code').value;
 if(code.length>6) return alert("max 6 Zeichen");
 mp.peer=new Peer();
 mp.peer.on('open',id=>{
  let c=mp.peer.connect(code);
  mp.conns=[c];
  c.on('open',()=>c.send({type:'join',name:getName()}));
  c.on('data',d=>handle(d));
 });
}

function handle(d){
 if(d.type==='join' && mp.isHost){
  mp.players.push({name:d.name,balance:250});
  broadcast({type:'players',players:mp.players});
 }
 if(d.type==='players'){ mp.players=d.players; startGame(); }
 if(d.type==='action' && mp.isHost){ process(d.action); }
 if(d.type==='state'){ game=d.game; render(); }
}

function broadcast(m){ mp.conns.forEach(c=>c.send(m)); }

function startGame(){
 document.getElementById('menu').style.display='none';
 document.getElementById('game').style.display='block';

 game.deck=deck();
 game.hands=mp.players.map(()=>[draw(),draw()]);
 game.dealer=[draw(),draw()];
 game.bets=mp.players.map(()=>10);

 mp.turn=0;
 render(); sync();
}

function render(){
 document.getElementById('players').innerHTML=
 mp.players.map((p,i)=>i===mp.turn?'<span class=active>'+p.name+'</span>':p.name).join(" | ");

 document.getElementById('dealer').innerHTML=
 game.dealer.map(c=>'<span class=card>'+c.ra+c.su+'</span>').join("")+" ("+val(game.dealer)+")";

 let t=document.getElementById('table'); t.innerHTML="";
 game.hands.forEach((h,i)=>{
  let d=document.createElement('div');
  d.innerHTML=pName(i)+": "+h.map(c=>'<span class=card>'+c.ra+c.su+'</span>').join("")+" ("+val(h)+")";
  t.appendChild(d);
 });
}

function pName(i){return mp.players[i].name;}

function action(a){
 if(mp.single||mp.isHost) process(a);
 else mp.conns[0].send({type:'action',action:a});
}

function process(a){
 let h=game.hands[mp.turn];

 if(a==='hit'){ h.push(draw()); }
 if(a==='stand'){ mp.turn++; }

 if(val(h)>21) mp.turn++;

 if(mp.turn>=mp.players.length){
  dealerPlay();
  return;
 }

 sync();
}

function dealerPlay(){
 while(val(game.dealer)<17) game.dealer.push(draw());
 endRound();
}

function endRound(){
 game.hands.forEach((h,i)=>{
  let pv=val(h),dv=val(game.dealer);
  if(pv>21) mp.players[i].balance-=game.bets[i];
  else if(dv>21||pv>dv) mp.players[i].balance+=game.bets[i];
  else if(pv<dv) mp.players[i].balance-=game.bets[i];
 });

 alert("Runde fertig!");
 startGame();
}

function sync(){
 if(!mp.single) broadcast({type:'state',game});
 render();
}

function getName(){return document.getElementById('name').value||"Player";}

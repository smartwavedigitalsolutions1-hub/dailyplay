// DailyPlay USA — Cloudflare Worker + KV edition.
// Daily Word + Daily Quiz + streaks + today's leaderboard. Free plan friendly.
const WHATSAPP = "https://wa.me/923708793459";

const WORDS = ("APPLE BRAVE CANDY DELTA EAGLE FANCY GRAPE HASTY IGLOO JOLLY KOALA LEMON MANGO NOBLE OCEAN PIANO QUEEN RIVER SOLAR TIGER UMBER VIVID WATER XENON YIELD ZEBRA ONION CRANE SLATE MOUND PRIDE GLOBE FLAME SHINE BREAD CLOUD DREAM EARTH FROST GIANT HONEY IVORY JAZZY KNEEL LIGHT MUSIC NIGHT OASIS PEARL QUILT ROBIN STONE TOAST UNITY VIOLA WALTZ YOUTH ZESTY AMBER BIRCH COAST DAISY ELBOW FABLE GECKO HAPPY INLET JUMBO KARMA LILAC MAPLE NERVE OZONE PUPIL QUARK RIDGE SABLE TULIP URBAN VERSE WILDS YARNS ZONAL MINTY FJORD GLYPH CRISP DWARF").split(" ");

// [category, question, [options], correctIndex]
const QUIZ = [
["Movies","Which movie features a ship called the Titanic?",["Avatar","Titanic","Jaws","Rocky"],1],
["Movies","Who played Jack in Titanic?",["Brad Pitt","Tom Cruise","Leonardo DiCaprio","Matt Damon"],2],
["Movies","Which film series has a character named Darth Vader?",["Star Trek","Star Wars","The Matrix","Avatar"],1],
["Movies","What is the name of the cowboy in Toy Story?",["Buzz","Rex","Woody","Hamm"],2],
["Movies","Which movie is about a clownfish searching for his son?",["Shrek","Finding Nemo","Cars","Up"],1],
["Movies","Who directed Jaws and E.T.?",["James Cameron","Steven Spielberg","Ridley Scott","Tim Burton"],1],
["Movies","In The Wizard of Oz, what color are Dorothy's slippers?",["Silver","Blue","Ruby red","Gold"],2],
["Movies","Which superhero is known as the Dark Knight?",["Superman","Batman","Spider-Man","Iron Man"],1],
["Sports","How many players from one team are on a basketball court at once?",["4","5","6","7"],1],
["Sports","In American football, how many points is a touchdown worth?",["3","6","7","2"],1],
["Sports","Which sport uses a shuttlecock?",["Tennis","Squash","Badminton","Table tennis"],2],
["Sports","How many rings are on the Olympic flag?",["4","5","6","7"],1],
["Sports","In baseball, how many strikes make an out?",["2","3","4","5"],1],
["Sports","Which city hosts the Rose Bowl game?",["Pasadena","Miami","Dallas","Phoenix"],0],
["Sports","How long is a marathon, roughly?",["13 miles","20 miles","26 miles","32 miles"],2],
["Sports","In soccer, what is it called when a player scores three goals in a game?",["Hat trick","Triple play","Grand slam","Birdie"],0],
["U.S. States","What is the capital of Texas?",["Houston","Dallas","Austin","San Antonio"],2],
["U.S. States","Which state is known as the Sunshine State?",["California","Florida","Arizona","Nevada"],1],
["U.S. States","What is the largest U.S. state by area?",["Texas","California","Alaska","Montana"],2],
["U.S. States","Which state has the Grand Canyon?",["Utah","Colorado","Arizona","New Mexico"],2],
["U.S. States","What is the capital of New York state?",["New York City","Albany","Buffalo","Rochester"],1],
["U.S. States","Which state is the smallest by area?",["Delaware","Rhode Island","Connecticut","Hawaii"],1],
["U.S. States","Mount Rushmore is in which state?",["Wyoming","Montana","South Dakota","North Dakota"],2],
["U.S. States","Which state is known as the Lone Star State?",["Oklahoma","Texas","Kansas","Nebraska"],1],
["U.S. States","What is the capital of California?",["Los Angeles","San Francisco","Sacramento","San Diego"],2],
["U.S. States","Which state was the 50th to join the USA?",["Alaska","Hawaii","Arizona","New Mexico"],1],
["General Knowledge","How many continents are there on Earth?",["5","6","7","8"],2],
["General Knowledge","What is the chemical symbol for gold?",["Gd","Go","Au","Ag"],2],
["General Knowledge","How many sides does a hexagon have?",["5","6","7","8"],1],
["General Knowledge","Which planet is known as the Red Planet?",["Venus","Mars","Jupiter","Saturn"],1],
["General Knowledge","What is the largest ocean on Earth?",["Atlantic","Indian","Arctic","Pacific"],3],
["General Knowledge","How many minutes are in a full day?",["1240","1440","1600","720"],1],
["General Knowledge","Which animal is known as man's best friend?",["Cat","Horse","Dog","Parrot"],2],
["General Knowledge","What gas do plants absorb from the air?",["Oxygen","Nitrogen","Carbon dioxide","Helium"],2],
["General Knowledge","How many colors are in a rainbow?",["6","7","8","5"],1],
["General Knowledge","What is the fastest land animal?",["Lion","Horse","Cheetah","Gazelle"],2],
["General Knowledge","Which instrument measures temperature?",["Barometer","Thermometer","Altimeter","Hygrometer"],1],
["General Knowledge","How many legs does a spider have?",["6","8","10","12"],1],
["General Knowledge","What is the main ingredient in guacamole?",["Tomato","Avocado","Onion","Pepper"],1],
["General Knowledge","Which metal is liquid at room temperature?",["Iron","Mercury","Copper","Aluminum"],1],
["General Knowledge","How many hours are in a week?",["148","168","188","120"],1],
["General Knowledge","What do bees collect from flowers to make honey?",["Pollen","Nectar","Sap","Seeds"],1],
["General Knowledge","Which bird cannot fly but swims?",["Eagle","Penguin","Owl","Falcon"],1],
["General Knowledge","What is the square root of 144?",["11","12","13","14"],1],
["General Knowledge","Which organ pumps blood through the body?",["Liver","Brain","Heart","Lung"],2],
["General Knowledge","How many zeros are in one million?",["5","6","7","9"],1]
];

function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shuffled(arr,seedStr){const r=rng(hashSeed(seedStr));const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;}

function etDate(offsetDays){
  const now=new Date(Date.now()+(offsetDays||0)*86400000);
  return new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
}
function dayNumber(dateStr){return Math.floor(Date.parse(dateStr+"T12:00:00Z")/86400000);}

function wordForDate(dateStr){
  const d=dayNumber(dateStr), n=WORDS.length;
  const cycle=Math.floor(d/n), idx=((d%n)+n)%n;
  let perm=shuffled(WORDS,"word-cycle-"+cycle);
  if(idx===0){
    const prev=shuffled(WORDS,"word-cycle-"+(cycle-1));
    if(perm[0]===prev[n-1]){const t=perm[0];perm[0]=perm[1];perm[1]=t;}
  }
  return perm[idx];
}

function quizForDate(dateStr){
  const d=dayNumber(dateStr);
  const plan=[["Movies",1],["Sports",1],["U.S. States",1],["General Knowledge",2]];
  const picked=[];
  for(const [cat,k] of plan){
    const pool=QUIZ.map((q,i)=>({q,i})).filter(x=>x.q[0]===cat);
    const n=pool.length;
    const cycle=Math.floor((d*k)/n), start=((d*k)%n+n)%n;
    let perm=shuffled(pool,"quiz-"+cat+"-"+cycle);
    let slice=perm.slice(start,start+k);
    if(slice.length<k){
      const next=shuffled(pool,"quiz-"+cat+"-"+(cycle+1));
      slice=slice.concat(next.slice(0,k-slice.length));
    }
    for(const x of slice) picked.push(x.i);
  }
  // deterministic order + option shuffle
  const order=shuffled(picked,"quiz-order-"+dateStr);
  return order.map(qi=>{
    const q=QUIZ[qi];
    const opts=q[2].map((text,oi)=>({text,correct:oi===q[3]}));
    const so=shuffled(opts,"quiz-opts-"+dateStr+"-"+qi);
    return {id:qi,category:q[0],question:q[1],options:so.map(o=>o.text),correctIndex:so.findIndex(o=>o.correct)};
  });
}

function scoreGuess(guess,answer){
  const res=Array(5).fill("absent");const used=Array(5).fill(false);
  for(let i=0;i<5;i++) if(guess[i]===answer[i]){res[i]="correct";used[i]=true;}
  for(let i=0;i<5;i++){ if(res[i]==="correct")continue;
    for(let j=0;j<5;j++) if(!used[j]&&guess[i]===answer[j]){res[i]="present";used[j]=true;break;} }
  return res;
}

const BAD_WORDS=["fuck","shit","bitch","asshole","bastard","dick","pussy","whore","slut","nigger","faggot","porn","sex"];
function validateName(raw){
  const name=String(raw||"").trim().replace(/\s+/g," ");
  if(name.length<2||name.length>24) return {error:"Name must be 2–24 characters."};
  if(!/[A-Za-z0-9]/.test(name)) return {error:"Name must contain a letter or number."};
  if(/(https?:|www\.|\.(com|net|org|io|dev|xyz|info|biz|co|me|tv|gg)\b)/i.test(name)) return {error:"Website names are not allowed."};
  const norm=name.toLowerCase().replace(/[^a-z]/g,"");
  for(const w of BAD_WORDS) if(norm.includes(w)) return {error:"Please choose a friendly name."};
  return {name};
}
function validateGuess(raw,prev){
  const g=String(raw||"").toUpperCase().trim();
  if(!/^[A-Z]{5}$/.test(g)) return {error:"Enter a 5-letter word."};
  if(prev.includes(g)) return {error:"You already tried that word."};
  if(/^(.)\1{4}$/.test(g)) return {error:"That is not a real word."};
  if(!/[AEIOUY]/.test(g)) return {error:"That does not look like a real word."};
  if(!/[^AEIOU]/.test(g)) return {error:"That does not look like a real word."};
  let seq=true;for(let i=1;i<5;i++) if(g.charCodeAt(i)!==g.charCodeAt(i-1)+1) seq=false;
  if(seq) return {error:"That does not look like a real word."};
  return {guess:g};
}

function json(data,status){
  return new Response(JSON.stringify(data),{status:status||200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
}

async function getPlayer(env,id){
  const raw=await env.GAME.get("player:"+id);
  if(raw){try{return JSON.parse(raw);}catch(e){}}
  return {id,name:"",streak:0,lastPlayed:"",daysPlayed:0,totalPoints:0,games:{}};
}
async function savePlayer(env,p){await env.GAME.put("player:"+p.id,JSON.stringify(p));}

function todayGame(p,date){
  if(!p.games[date]) p.games[date]={guesses:[],wordDone:false,won:false,quizAnswers:[],points:0,streakCounted:false};
  return p.games[date];
}
function markPlayed(p,date,g){
  if(g.streakCounted) return;
  g.streakCounted=true;
  const yest=etDate(-1);
  p.streak=(p.lastPlayed===yest)?p.streak+1:1;
  p.lastPlayed=date;p.daysPlayed++;
}
async function updateLeaderboard(env,p,date){
  if(!p.name) return;
  const key="lb:"+date;
  let lb=[];const raw=await env.GAME.get(key);
  if(raw){try{lb=JSON.parse(raw);}catch(e){}}
  const g=p.games[date];const pts=g?g.points:0;
  lb=lb.filter(e=>e.id!==p.id);
  if(pts>0|| (g&&(g.wordDone||g.quizAnswers.length>=5))) lb.push({id:p.id,name:p.name,points:pts,streak:p.streak});
  lb.sort((a,b)=>b.points-a.points);
  await env.GAME.put(key,JSON.stringify(lb.slice(0,100)),{expirationTtl:60*60*24*3});
}
async function getLeaderboard(env,date){
  const raw=await env.GAME.get("lb:"+date);
  if(!raw) return [];
  try{return JSON.parse(raw).slice(0,20);}catch(e){return [];}
}

function publicState(p,date){
  const g=todayGame(p,date);
  const answer=wordForDate(date);
  const quiz=quizForDate(date);
  return {
    date, name:p.name, streak:p.streak, daysPlayed:p.daysPlayed, totalPoints:p.totalPoints,
    word:{guesses:g.guesses, results:g.guesses.map(x=>scoreGuess(x,answer)), done:g.wordDone, won:g.won,
          answer:g.wordDone?answer:null, triesLeft:6-g.guesses.length},
    quiz:{questions:quiz.map((q,i)=>({category:q.category,question:q.question,options:q.options,
          answered:i<g.quizAnswers.length,
          yourChoice:i<g.quizAnswers.length?g.quizAnswers[i]:null,
          correctIndex:i<g.quizAnswers.length?q.correctIndex:null})),
          answered:g.quizAnswers.length, done:g.quizAnswers.length>=5,
          score:g.quizAnswers.reduce((s,c,i)=>s+(c===quiz[i].correctIndex?20:0),0)},
    pointsToday:g.points
  };
}

async function handleApi(request,env,url){
  const date=etDate(0);
  if(url.pathname==="/api/leaderboard") return json({date,leaderboard:await getLeaderboard(env,date)});
  let body={};
  if(request.method==="POST"){try{body=await request.json();}catch(e){return json({error:"Bad request."},400);}}
  const id=String(body.playerId||url.searchParams.get("playerId")||"");
  if(!/^[A-Za-z0-9-]{8,64}$/.test(id)) return json({error:"Invalid player."},400);
  const p=await getPlayer(env,id);
  const g=todayGame(p,date);

  if(url.pathname==="/api/state"){
    return json({state:publicState(p,date),leaderboard:await getLeaderboard(env,date)});
  }
  if(url.pathname==="/api/name"&&request.method==="POST"){
    const v=validateName(body.name);
    if(v.error) return json({error:v.error},400);
    p.name=v.name;await savePlayer(env,p);await updateLeaderboard(env,p,date);
    return json({state:publicState(p,date),leaderboard:await getLeaderboard(env,date)});
  }
  if(url.pathname==="/api/guess"&&request.method==="POST"){
    if(g.wordDone) return json({error:"Today's word game is finished."},400);
    const v=validateGuess(body.guess,g.guesses);
    if(v.error) return json({error:v.error},400);
    const answer=wordForDate(date);
    g.guesses.push(v.guess);
    let pts=0;
    if(v.guess===answer){g.wordDone=true;g.won=true;pts=70-10*g.guesses.length;}
    else if(g.guesses.length>=6){g.wordDone=true;g.won=false;}
    if(g.wordDone){g.points+=pts;p.totalPoints+=pts;markPlayed(p,date,g);}
    await savePlayer(env,p);
    if(g.wordDone) await updateLeaderboard(env,p,date);
    return json({state:publicState(p,date),leaderboard:await getLeaderboard(env,date)});
  }
  if(url.pathname==="/api/quiz/answer"&&request.method==="POST"){
    const quiz=quizForDate(date);
    const idx=g.quizAnswers.length;
    if(idx>=5) return json({error:"Today's quiz is finished."},400);
    const choice=Number(body.choice);
    if(!Number.isInteger(choice)||choice<0||choice>3) return json({error:"Pick an answer first."},400);
    g.quizAnswers.push(choice);
    if(g.quizAnswers.length>=5){
      const score=g.quizAnswers.reduce((s,c,i)=>s+(c===quiz[i].correctIndex?20:0),0);
      g.points+=score;p.totalPoints+=score;markPlayed(p,date,g);
    }
    await savePlayer(env,p);
    if(g.quizAnswers.length>=5) await updateLeaderboard(env,p,date);
    return json({state:publicState(p,date),leaderboard:await getLeaderboard(env,date)});
  }
  return json({error:"Not found."},404);
}

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DailyPlay USA — Daily Word & Quiz Games</title>
<meta name="description" content="Play a free daily word game and daily quiz. Earn points, keep your streak, and climb today's leaderboard. New games every day at midnight ET.">
<style>
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:#ffffff;color:#17202b;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden}
a{color:#0b7c86}
header{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.95);border-bottom:2px solid #f2c14e;backdrop-filter:blur(6px)}
.nav{max-width:860px;margin:0 auto;padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.logo{font-weight:900;font-size:22px;color:#17202b;text-decoration:none}
.logo span{color:#0b7c86}.logo em{color:#d99a16;font-style:normal}
.nav nav{display:flex;flex-wrap:wrap;gap:6px}
.nav nav a{text-decoration:none;font-weight:700;font-size:14px;padding:7px 12px;border:2px solid #e3e8ee;border-radius:999px;color:#17202b;background:#fff}
.nav nav a:hover{border-color:#0b7c86;color:#0b7c86}
main{max-width:860px;margin:0 auto;padding:16px 14px 40px;position:relative}
.hero{text-align:center;padding:18px 6px 6px}
.hero h1{margin:0;font-size:clamp(28px,6vw,42px);letter-spacing:.5px}
.hero p{margin:8px auto;max-width:560px;color:#45566a}
.tiles-float{font-size:26px;letter-spacing:8px;animation:bob 2.6s ease-in-out infinite}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.card{border:2px solid #e3e8ee;border-radius:18px;padding:18px;margin:18px 0;background:#fff;box-shadow:0 6px 24px rgba(23,32,43,.06);scroll-margin-top:110px}
.card h2{margin:0 0 4px;font-size:24px}
.sub{color:#45566a;margin:0 0 12px;font-size:14px}
.stats{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}
.pill{background:#fff7e0;border:2px solid #f2c14e;border-radius:999px;padding:6px 14px;font-weight:800;font-size:14px}
.pill.teal{background:#e6f6f7;border-color:#0b7c86}
.flame{display:inline-block;animation:pulse 1.4s ease-in-out infinite}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
.namebar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}
.namebar input{font-size:16px;padding:10px 14px;border:2px solid #cfd8e2;border-radius:12px;min-width:min(260px,80vw)}
button{font:inherit;cursor:pointer}
.btn{background:#0b7c86;color:#fff;border:0;border-radius:12px;padding:11px 20px;font-weight:800}
.btn:hover{background:#096670}
.btn.gold{background:#d99a16}.btn.gold:hover{background:#b97f0e}
.msg{min-height:22px;text-align:center;font-weight:700;color:#b3261e}
.msg.ok{color:#1e7d32}
.board{display:grid;grid-template-rows:repeat(6,54px);gap:6px;justify-content:center;margin:14px 0}
.row{display:grid;grid-template-columns:repeat(5,54px);gap:6px}
.tile{width:54px;height:54px;border:2px solid #cfd8e2;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:27px;font-weight:900;text-transform:uppercase;background:#fff;transition:transform .35s}
.tile.filled{border-color:#7d8fa3;animation:pop .15s}
@keyframes pop{50%{transform:scale(1.12)}}
.tile.correct{background:#2e9e4f;border-color:#2e9e4f;color:#fff;transform:rotateX(360deg)}
.tile.present{background:#e3b505;border-color:#e3b505;color:#fff;transform:rotateX(360deg)}
.tile.absent{background:#8a97a5;border-color:#8a97a5;color:#fff;transform:rotateX(360deg)}
.kb{max-width:560px;margin:10px auto}
.kb .krow{display:flex;gap:5px;justify-content:center;margin:5px 0}
.key{flex:1;max-width:52px;min-height:52px;border:0;border-radius:9px;background:#e9eef3;font-weight:800;font-size:15px;color:#17202b;padding:0 2px}
.key.wide{max-width:82px;font-size:13px}
.key.correct{background:#2e9e4f;color:#fff}.key.present{background:#e3b505;color:#fff}.key.absent{background:#8a97a5;color:#fff}
.key:active{transform:scale(.94)}
.center{text-align:center}
.qcat{display:inline-block;background:#e6f6f7;color:#0b7c86;font-weight:800;border-radius:999px;padding:3px 12px;font-size:13px}
.qtext{font-size:20px;font-weight:800;margin:12px 0}
.opts{display:grid;gap:9px}
.opt{text-align:left;padding:13px 15px;border:2px solid #cfd8e2;border-radius:13px;background:#fff;font-weight:700;font-size:16px}
.opt:hover{border-color:#0b7c86}
.opt.right{background:#e5f6ea;border-color:#2e9e4f}
.opt.wrong{background:#fdecea;border-color:#b3261e}
.opt:disabled{opacity:.85;cursor:default}
table{width:100%;border-collapse:collapse}
th,td{padding:9px 8px;border-bottom:1px solid #e3e8ee;text-align:left}
th{color:#45566a;font-size:13px;text-transform:uppercase;letter-spacing:.5px}
tr.me td{background:#fff7e0;font-weight:800}
footer{border-top:2px solid #e3e8ee;padding:22px 14px 90px;max-width:860px;margin:0 auto}
details{border:1px solid #e3e8ee;border-radius:12px;padding:12px 15px;margin:9px 0;background:#fbfcfd}
summary{font-weight:800;cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary::before{content:"\\25B8 ";color:#0b7c86}
details[open] summary::before{content:"\\25BE "}
.wa{position:fixed;right:16px;bottom:16px;z-index:30;background:#25d366;color:#fff;text-decoration:none;font-weight:900;padding:13px 18px;border-radius:999px;box-shadow:0 8px 22px rgba(0,0,0,.25)}
.toast{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);background:#17202b;color:#fff;padding:11px 18px;border-radius:999px;font-weight:700;opacity:0;pointer-events:none;transition:opacity .25s;z-index:40}
.toast.show{opacity:1}
.confetti{position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden}
.confetti i{position:absolute;top:-14px;width:9px;height:14px;animation:fall 2.4s ease-in forwards}
@keyframes fall{to{transform:translateY(105vh) rotate(720deg);opacity:.2}}
@media(max-width:480px){.board{grid-template-rows:repeat(6,48px)}.row{grid-template-columns:repeat(5,48px)}.tile{width:48px;height:48px;font-size:24px}.key{min-height:50px}}
</style>
</head>
<body>
<header><div class="nav">
<a class="logo" href="#top">Daily<span>Play</span> <em>USA</em></a>
<nav><a href="#word">Daily Word</a><a href="#quiz">Daily Quiz</a><a href="#leaderboard">Leaderboard</a></nav>
</div></header>
<main id="top">
<section class="hero">
<div class="tiles-float" aria-hidden="true">🟩🟨⬜🟩🟨</div>
<h1>Today's Games Are Ready!</h1>
<p>One daily word, one daily quiz, fresh every day at midnight ET. Earn points, build your streak, and climb today's leaderboard — free, no signup.</p>
<div class="stats">
<span class="pill"><span class="flame">🔥</span> Streak: <b id="streak">0</b></span>
<span class="pill teal">⭐ Points today: <b id="points">0</b></span>
<span class="pill">⏰ New games in <b id="countdown">--:--:--</b></span>
</div>
<div class="namebar">
<input id="nameInput" maxlength="24" placeholder="Your leaderboard name" aria-label="Your leaderboard name">
<button class="btn" id="saveName" type="button">Save name</button>
</div>
<div class="msg" id="nameMsg"></div>
</section>

<!--ADSTERRA-BANNER-TOP --><div style="text-align:center"><script>atOptions={'key':'b6f364815f4f41ee0f9f767b03807521','format':'iframe','height':90,'width':728,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/b6f364815f4f41ee0f9f767b03807521"></script></div><div style="text-align:center"><script>atOptions={'key':'c9704eab46f9f17efb8d15629e8722c8','format':'iframe','height':50,'width':320,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/c9704eab46f9f17efb8d15629e8722c8"></script></div>
<section class="card" id="word">
<h2>🟩 Daily Word</h2>
<p class="sub">Guess today's 5-letter word in 6 tries. Green = right spot, yellow = wrong spot, gray = not in the word.</p>
<div class="board" id="board" aria-label="Word game board"></div>
<div class="msg" id="wordMsg"></div>
<div class="kb" id="keyboard"></div>
<div class="center" id="wordActions"></div>
</section>

<section class="card" id="quiz">
<h2>🧠 Daily Quiz</h2>
<p class="sub">5 questions a day — movies, sports, U.S. states and general knowledge. 20 points per correct answer.</p>
<div id="quizBox"></div>
<div class="center" id="quizActions"></div>
</section>

<!-- ADSTERRA-BANNER-MID --><div style="text-align:center"><script>atOptions={'key':'2ad30e212002aacdfcb8225e81366f6c','format':'iframe','height':250,'width':300,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/2ad30e212002aacdfcb8225e81366f6c"></script></div><div style="text-align:center"><script>atOptions={'key':'53aa370269a1708d8b209f6ae5cd17e8','format':'iframe','height':60,'width':468,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/53aa370269a1708d8b209f6ae5cd17e8"></script></div><script async="async" fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/ad045b825023a5315d89252b2308a6fd"></script><div id="container-ad045b825023a5315d89252b2308a6fd"></div>
<section class="card" id="leaderboard">
<h2>🏆 Today's Leaderboard</h2>
<p class="sub">Players who saved a name and finished a game today. Points reset every day.</p>
<div id="lbBox"><p class="sub">Loading…</p></div>
<div class="center" style="margin-top:12px"><button class="btn gold" id="refreshLb" type="button">Refresh leaderboard</button></div>
<div class="msg" id="lbMsg"></div>
</section>
</main>

<footer>
<details><summary>About DailyPlay USA</summary>
<p>DailyPlay USA is a free daily games site: one word puzzle and one 5-question quiz every day, with streaks and a daily leaderboard. New games arrive at midnight Eastern Time.</p></details>
<details><summary>How the daily games work</summary>
<p>Daily Word: guess the 5-letter word in 6 tries — fewer tries, more points (up to 60). Daily Quiz: 5 questions, 20 points each (up to 100). Finish either game to keep your streak alive. Save a name so your score appears on today's leaderboard.</p></details>
<details><summary>Contact</summary>
<p>Questions or feedback? Message us on WhatsApp: <a href="${WHATSAPP}" target="_blank" rel="noopener">Chat on WhatsApp</a>.</p></details>
<details><summary>Privacy</summary>
<p>We save only your chosen display name, scores and streak, tied to a random ID stored in your browser. No account, no email, no password. Clearing your browser data starts a fresh player. Ads on this site are served by our advertising partner, which may use cookies as described in its own privacy policy.</p></details>
<details><summary>Terms</summary>
<p>Points and streaks are for fun only and have no cash value. Please use a friendly display name; names with profanity or website addresses are rejected. One player profile per browser — please play fair.</p></details>
<p class="center" style="color:#45566a">© DailyPlay USA — new games every day.</p>
</footer>

<a class="wa" href="${WHATSAPP}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">💬 WhatsApp</a>
<div class="toast" id="toast"></div>
<!-- ADSTERRA-SCRIPTS --><script src="https://abscloud.org/1/3b13bced33dfc32079c5f515f4c7a4be"></script><script src="https://abscloud.org/9/8bff1be5f0f0ba4f8be2f9ae5a2e16d2"></script><div style="text-align:center"><script>atOptions={'key':'e029b0d2b7783d735e8a5947e1b6956f','format':'iframe','height':300,'width':160,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/e029b0d2b7783d735e8a5947e1b6956f"></script></div><div style="text-align:center"><script>atOptions={'key':'17e6d036d152cc380fde9947f41498ba','format':'iframe','height':600,'width':160,'params':{}};</script><script data-cfasync="false" src="https://bauval.org/22/17e6d036d152cc380fde9947f41498ba"></script></div>
<script>
var playerId=localStorage.getItem("dp_player");
if(!playerId||!/^[A-Za-z0-9-]{8,64}$/.test(playerId)){
  playerId="p-"+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  localStorage.setItem("dp_player",playerId);
}
var state=null,current="",busy=false,quizView=0;
function el(id){return document.getElementById(id);}
function toast(t){var x=el("toast");x.textContent=t;x.classList.add("show");setTimeout(function(){x.classList.remove("show");},2200);}
function api(path,body){
  var opts=body?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{};
  return fetch(path,opts).then(function(r){return r.json().then(function(d){if(!r.ok)throw new Error(d.error||"Something went wrong.");return d;});});
}
function load(){
  return api("/api/state?playerId="+encodeURIComponent(playerId)).then(function(d){
    state=d.state;quizView=Math.min(state.quiz.answered,4);
    render(d.leaderboard);
  }).catch(function(){el("wordMsg").textContent="Could not load today's games. Check your connection and refresh.";});
}
function render(lb){
  el("streak").textContent=state.streak;
  el("points").textContent=state.pointsToday;
  if(state.name&&document.activeElement!==el("nameInput"))el("nameInput").value=state.name;
  renderBoard();renderKeyboard();renderQuiz();
  if(lb)renderLb(lb);
}
function renderBoard(){
  var b=el("board");b.innerHTML="";
  for(var r=0;r<6;r++){
    var row=document.createElement("div");row.className="row";
    var guess=state.word.guesses[r]||(r===state.word.guesses.length&&!state.word.done?current:"");
    for(var c=0;c<5;c++){
      var t=document.createElement("div");t.className="tile";
      var ch=guess[c]||"";t.textContent=ch;
      if(state.word.guesses[r])t.classList.add(state.word.results[r][c]);
      else if(ch)t.classList.add("filled");
      row.appendChild(t);
    }
    b.appendChild(row);
  }
  var msg=el("wordMsg"),act=el("wordActions");act.innerHTML="";
  if(state.word.done){
    msg.className="msg ok";
    msg.textContent=state.word.won?("🎉 You got it in "+state.word.guesses.length+"! Come back tomorrow for a new word.")
      :("😅 Today's word was "+state.word.answer+". New word tomorrow!");
    var btn=document.createElement("button");btn.className="btn gold";btn.type="button";btn.textContent="Copy my result";
    btn.onclick=function(){
      var grid=state.word.results.map(function(r){return r.map(function(x){return x==="correct"?"🟩":x==="present"?"🟨":"⬜";}).join("");}).join("\\n");
      copyText("DailyPlay USA — Daily Word "+(state.word.won?state.word.guesses.length:"X")+"/6\\n"+grid+"\\n"+location.href);
    };
    act.appendChild(btn);
  }else{
    msg.className="msg";msg.textContent=state.word.triesLeft+" tries left";
  }
}
function renderKeyboard(){
  var rows=["QWERTYUIOP","ASDFGHJKL","ZXCVBNM"];
  var status={};
  state.word.guesses.forEach(function(g,r){for(var i=0;i<5;i++){
    var s=state.word.results[r][i],old=status[g[i]];
    if(s==="correct"||(s==="present"&&old!=="correct")||!old)status[g[i]]=s;
  }});
  var kb=el("keyboard");kb.innerHTML="";
  rows.forEach(function(rowStr,ri){
    var row=document.createElement("div");row.className="krow";
    if(ri===2)row.appendChild(makeKey("ENTER","wide",submitGuess));
    rowStr.split("").forEach(function(ch){
      var k=makeKey(ch,status[ch]||"",function(){typeLetter(ch);});
      row.appendChild(k);
    });
    if(ri===2)row.appendChild(makeKey("⌫","wide",backspace));
    kb.appendChild(row);
  });
}
function makeKey(label,cls,fn){
  var k=document.createElement("button");k.type="button";k.className="key "+cls;k.textContent=label;
  k.onclick=function(){fn();};return k;
}
function typeLetter(ch){
  if(!state||state.word.done||busy)return;
  if(current.length<5){current+=ch;renderBoard();}
}
function backspace(){if(busy)return;current=current.slice(0,-1);renderBoard();}
function submitGuess(){
  if(!state||state.word.done||busy)return;
  if(current.length<5){el("wordMsg").className="msg";el("wordMsg").textContent="Type a 5-letter word first.";return;}
  busy=true;
  api("/api/guess",{playerId:playerId,guess:current}).then(function(d){
    state=d.state;current="";busy=false;render(d.leaderboard);
    if(state.word.done&&state.word.won)confetti();
  }).catch(function(e){
    busy=false;el("wordMsg").className="msg";el("wordMsg").textContent=e.message;
  });
}
document.addEventListener("keydown",function(e){
  if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA"))return;
  if(e.key==="Enter"){
    if(e.target&&e.target.tagName==="A")return;
    submitGuess();
  }
  else if(e.key==="Backspace")backspace();
  else if(/^[a-zA-Z]$/.test(e.key))typeLetter(e.key.toUpperCase());
});
function renderQuiz(){
  var box=el("quizBox"),act=el("quizActions");box.innerHTML="";act.innerHTML="";
  var q=state.quiz;
  if(q.done&&quizView>=5){
    box.innerHTML="<p class='qtext center'>🏁 Quiz finished: "+q.score+" / 100 points</p><p class='sub center'>New quiz tomorrow at midnight ET.</p>";
    var btn=document.createElement("button");btn.className="btn gold";btn.type="button";btn.textContent="Copy my quiz result";
    btn.onclick=function(){copyText("DailyPlay USA — Daily Quiz: "+(q.score/20)+"/5 ("+q.score+" pts)\\n"+location.href);};
    act.appendChild(btn);return;
  }
  var i=Math.min(quizView,4),item=q.questions[i];
  var head=document.createElement("div");
  head.innerHTML="<span class='qcat'>"+item.category+"</span> <span class='sub'>Question "+(i+1)+" of 5</span>";
  box.appendChild(head);
  var qt=document.createElement("p");qt.className="qtext";qt.textContent=item.question;box.appendChild(qt);
  var opts=document.createElement("div");opts.className="opts";
  item.options.forEach(function(text,oi){
    var b=document.createElement("button");b.type="button";b.className="opt";b.textContent=text;
    if(item.answered){
      b.disabled=true;
      if(oi===item.correctIndex)b.classList.add("right");
      else if(oi===item.yourChoice)b.classList.add("wrong");
    }else{
      b.onclick=function(){answerQuiz(oi);};
    }
    opts.appendChild(b);
  });
  box.appendChild(opts);
  if(item.answered){
    var fb=document.createElement("p");fb.className="center";
    fb.innerHTML=item.yourChoice===item.correctIndex?"<b style='color:#1e7d32'>✅ Correct! +20 points</b>":"<b style='color:#b3261e'>❌ Not quite — the green answer is correct.</b>";
    box.appendChild(fb);
    var next=document.createElement("button");next.className="btn";next.type="button";
    next.textContent=i>=4?"See my score":"Next question →";
    next.onclick=function(){quizView=i+1;renderQuiz();};
    act.appendChild(next);
  }
}
function answerQuiz(choice){
  if(busy)return;busy=true;
  api("/api/quiz/answer",{playerId:playerId,choice:choice}).then(function(d){
    state=d.state;busy=false;render(d.leaderboard);
    if(state.quiz.done&&state.quiz.score===100)confetti();
  }).catch(function(e){busy=false;toast(e.message);});
}
function renderLb(lb){
  var box=el("lbBox");
  if(!lb||!lb.length){box.innerHTML="<p class='sub'>No scores yet today — be the first! Save your name, finish a game, and you will appear here.</p>";return;}
  var html="<table><tr><th>#</th><th>Player</th><th>Points</th><th>Streak</th></tr>";
  lb.forEach(function(e,i){
    var medal=i===0?"🥇":i===1?"🥈":i===2?"🥉":(i+1);
    html+="<tr"+(state&&e.name===state.name?" class='me'":"")+"><td>"+medal+"</td><td>"+escapeHtml(e.name)+"</td><td><b>"+e.points+"</b></td><td>🔥 "+e.streak+"</td></tr>";
  });
  box.innerHTML=html+"</table>";
  if(state&&!state.name)box.innerHTML+="<p class='sub'>Save your name above so your score shows here.</p>";
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function copyText(t){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(function(){toast("Copied! Share it anywhere.");},function(){toast("Copy failed — long-press to copy.");});
  }else toast("Copy is not supported in this browser.");
}
function confetti(){
  var wrap=document.createElement("div");wrap.className="confetti";
  var colors=["#2e9e4f","#f2c14e","#0b7c86","#e3b505","#ff7a59"];
  for(var i=0;i<60;i++){
    var p=document.createElement("i");
    p.style.left=Math.random()*100+"vw";
    p.style.background=colors[i%colors.length];
    p.style.animationDelay=(Math.random()*0.6)+"s";
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(function(){wrap.remove();},3400);
}
el("saveName").onclick=function(){
  var name=el("nameInput").value;
  api("/api/name",{playerId:playerId,name:name}).then(function(d){
    state=d.state;render(d.leaderboard);
    el("nameMsg").className="msg ok";el("nameMsg").textContent="Saved! Your score will show on today's leaderboard.";
  }).catch(function(e){el("nameMsg").className="msg";el("nameMsg").textContent=e.message;});
};
el("refreshLb").onclick=function(){
  api("/api/leaderboard").then(function(d){renderLb(d.leaderboard);el("lbMsg").textContent="";})
  .catch(function(){el("lbMsg").className="msg";el("lbMsg").textContent="Refresh failed — check your connection.";});
};
function tickCountdown(){
  var now=new Date();
  var et=new Date(now.toLocaleString("en-US",{timeZone:"America/New_York"}));
  var mid=new Date(et);mid.setHours(24,0,0,0);
  var diff=Math.max(0,mid-et);
  var h=Math.floor(diff/3600000),m=Math.floor(diff%3600000/60000),s=Math.floor(diff%60000/1000);
  el("countdown").textContent=h+"h "+m+"m "+s+"s";
  if(diff<1500)load();
}
setInterval(tickCountdown,1000);tickCountdown();
load();
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      if (!env.GAME) return json({ error: "Storage is not configured yet." }, 500);
      return handleApi(request, env, url);
    }
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
    }
    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\n", { headers: { "content-type": "text/plain" } });
    }
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  }
};

'use strict';
/* Fictional field and the four-round championship. Loaded before the race simulation. */
// Sixteen two-car teams: body colour and accent for stripes, helmet and number panels.
const TEAMS=[['#ed5f40','#f4f1e8'],['#49a1ed','#f4dd59'],['#f4dd59','#1b2a44'],['#e8e7d8','#d0302a'],['#9d80da','#f4f1e8'],['#47cda5','#1b2a44'],['#1c3f8f','#ff8b08'],['#141a22','#ffcf2e'],
 ['#2f9a4a','#f4f1e8'],['#e84a8a','#141a22'],['#c9ced3','#1f63c9'],['#7a1f2b','#e8d7a8'],['#00a0b0','#f4f1e8'],['#5a6b1f','#f4dd59'],['#d63bd0','#f4f1e8'],['#333b49','#47cda5']];
const RIVALS=[
 ['Rafael Duarte',7],['Tom Brennan',12],['Marco Villani',3],['Kenji Sato',28],['Luke Hartman',9],['Diego Ferraz',21],['Sam Whitaker',48],['Pierre Laval',5],
 ['Nico Brandt',15],['Jack Mercer',2],['Hugo Alves',18],['Ryan Castell',10],['Alex Novak',6],['Ben Carver',14],['Mateo Rojas',20],['Owen Pike',30],
 ['Felipe Moura',11],['Chris Dalton',26],['Ivan Petrov',77],['Scott Reyes',4],['Leo Marchetti',60],['Dan Holloway',8],['Yuri Tanaka',51],['Gus Figueira',33],
 ['Max Lindqvist',19],['Andre Silva',45],['Colin Ward',22],['Theo Blanc',27],['Bruno Leite',83],['Eddie Faulk',98],['Paulo Neves',16],['Victor Hale',55]
].map(([name,number],i)=>{const [base,accent]=TEAMS[Math.floor(i/2)];return {name,number,short:name.split(' ').pop().slice(0,3).toUpperCase(),base,accent,helmet:i%2?'#eeeeea':accent};});

// Push-to-pass energy, in seconds of boost, scales with race length.
function p2pBudget(laps){return Math.min(120,25+8*laps);}

// Car setup: wing trades straight-line speed for cornering grip; gearing trades acceleration for top speed.
const CarSetup={
 gears:{short:{accel:1.12,top:-8,label:'curta'},medium:{accel:1,top:0,label:'média'},long:{accel:.9,top:8,label:'longa'}},
 advice:{serramar:[7,'short'],portazur:[9,'short'],valeverde:[8,'short'],indianapolis:[5,'medium'],daytona:[2,'long'],milwaukee:[8,'short'],pocono:[5,'medium'],talladega:[1,'long'],bristol:[9,'short'],phoenix:[7,'short'],darlington:[6,'medium'],gateway:[7,'short'],michigan:[2,'long']},
 read(wing,gear){const w=Math.max(1,Math.min(9,Math.round(Number(wing)||5))),g=this.gears[gear]?gear:'medium',k=(w-5)/4;
  return {wing:w,gear:g,aero:1+k*.55,top:-10*k+this.gears[g].top,accel:this.gears[g].accel};}
};

const Season=(()=>{
 const key='indy-retro-racing.season.v3',calendar=['milwaukee','phoenix','bristol','gateway','pocono','michigan','talladega','darlington','daytona','indianapolis'];
 // IndyCar-style table: every classified car scores.
 const POINTS=[50,40,35,32,30,28,26,24,22,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5];
 const fresh=()=>({version:1,round:0,points:{},history:[]});
 let data=fresh();
 try{const v=JSON.parse(localStorage.getItem(key)||'null');
  if(v?.version===1&&Number.isInteger(v.round)&&v.round>=0&&v.round<=calendar.length&&v.points&&typeof v.points==='object'){
   data={version:1,round:v.round,points:{},history:Array.isArray(v.history)?v.history.filter(h=>calendar.includes(h?.track)).slice(0,calendar.length):[]};
   for(const [k,p] of Object.entries(v.points))if(/^(player|r\d+)$/.test(k)&&Number.isSafeInteger(p)&&p>=0)data.points[k]=p;
  }}catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify(data));}catch{}}
 const pointsFor=pos=>POINTS[pos-1]??5;
 return {calendar,pointsFor,
  get round(){return data.round},get complete(){return data.round>=calendar.length},
  track(){return calendar[Math.min(data.round,calendar.length-1)]},
  reset(){data=fresh();save();},
  award(order){if(data.round>=calendar.length)return [];const earned=order.map((e,i)=>({key:e.key,position:i+1,points:pointsFor(i+1)}));
   for(const e of earned)data.points[e.key]=(data.points[e.key]||0)+e.points;
   data.history.push({track:calendar[data.round],position:earned.find(e=>e.key==='player')?.position??null});data.round++;save();return earned;},
  table(){return Object.entries(data.points).map(([key,points])=>({key,points})).sort((a,b)=>b.points-a.points||(a.key==='player'?-1:b.key==='player'?1:0));},
  history(){return data.history.slice();}
 };
})();

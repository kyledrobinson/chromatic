import { block, mix, series, type Paint } from "./city-art";

// Looking north from the islands: CityPlace, the dome, the tower,
// the financial district, then the stepped waterfront condos.
const distant=series(106,i=>block(i*11,146+Math.round(19*Math.cos(i*.17))+i*31%29,16,100));
const buildings=[
  [0,170,35],[39,134,22],[67,145,31],[106,160,23],[133,138,18],[158,124,27],
  [189,139,23],[213,151,28],[244,119,18],[265,145,27],[300,162,18],[325,152,29],
  [365,157,22],[382,140,22],[437,149,22],[462,130,25],[490,153,16],[510,111,20],
  [537,126,23],[562,91,20],[587,126,25],[618,111,21],[643,102,27],[675,136,18],
  [695,122,22],[724,105,22],[751,139,28],[785,151,19],[808,141,25],[839,138,22],
  [869,155,19],[892,125,31],[925,153,23],[951,148,27],[985,166,19],[1015,128,29],[1051,145,23],[1079,165,25]
];
const facades=buildings.map(([x,y,w],i)=>{
  const face=Math.floor(w*.68);
  const lights=series(Math.floor((220-y)/5),r=>series(Math.floor((w-3)/4),c=>
    (i*23+r*37+c*11+r*c*3)%17<6 ? block(x+2+c*4,y+3+r*5,2.3,1.6) : ""));
  return {body:block(x,y,w,225-y)+block(x+3,y-3-i%5,w-7,5+i%5),
    glass:block(x,y,face,225-y),lights,
    mullions:i%2 ? series(Math.floor((220-y)/4),r=>block(x,y+2+r*4,w,.7))
      : series(Math.floor(face/3),c=>block(x+2+c*3,y,.75,220-y))};
});
const front=series(51,i=>block(i*22,181+i*53%30,25,44));
const quay=series(180,i=>block(i*6.2,218-i%3,1+i%4,1.5));

export function Toronto({shade,low,mid,high,glow,deep,edge,glass,lights,beacon,horizon,dark}:Paint) {
  return <>
  <path d={distant} fill={mix(glass,horizon,.5)} opacity=".65"/>
  <g fill={edge}>
    {facades.map(({body,glass:face,lights:windows,mullions},i)=><g key={i}>
      <path d={body}/>
      <path d={face} fill={glass} opacity={.35+i%5*.12}/>
      <path d={mullions} fill={high} opacity={.07+(1-dark)*.18}/>
      <path d={windows} fill={i%3 ? lights : glow} opacity={.08+dark*(.38+i%4*.16)}/>
    </g>)}
  </g>
  {/* The bank towers and their stepped and chamfered crowns. */}
  <path fill={shade} d="M585 211V89L600 78L615 89V211ZM677 201V98H680V90H686V80H698V90H704V98H707V201Z"/>
  <path fill={glass} d="M600 78L615 89V200H600ZM694 92H701V182H694Z"/>
  <path fill={mix(high,shade,.46+dark*.35)} d="M620 200V77H624V71H644V77H650V200Z"/>
  <path fill={edge} d="M640 76H650V202H640Z"/>
  <path d={series(26,i=>block(621,79+i*4,27,1.5)+block(679,101+i*4,26,1.1))} fill={dark>.5?lights:shade} opacity=".45"/>
  <path stroke={glow} strokeWidth="1" d="M600 79V61M691 82V64M638 71V63"/>
  {/* CN Tower: tapering legs, main observation deck, SkyPod and antenna. */}
  <g transform="translate(416 0)">
    <path fill={deep} d="M-16 223L-4 95H4L16 223H11L0 153L-11 223Z"/>
    <path fill={edge} d="M-7 222L-3 96H3L7 222Z"/>
    <path fill={mix(glass,glow,.32)} d="M-16 222L-4 97H-2L-13 222Z"/>
    <path fill={deep} d="M-4 104L-2 66H2L4 104ZM-5 67H5L3 72H-3Z"/>
    <path stroke={deep} strokeWidth="2.5" d="M0 68V45"/>
    <path stroke={deep} strokeWidth="1.3" d="M0 45V22"/>
    <path stroke={beacon} strokeWidth="2" strokeDasharray="5 4" d="M0 57V22"/>
    <path fill={deep} d="M-5 88H5L8 91L16 94V97L14 98V103L10 107L4 112H-4L-10 107L-14 103V98L-16 97V94L-8 91Z"/>
    <path stroke={mix(glow,beacon,dark)} strokeWidth="2" d="M-16 96H16M-13 103H13M-5 68H5"/>
    <path stroke={glow} opacity=".66" d="M-12 100H12M-9 106H9"/>
    <path stroke={beacon} strokeWidth="2" opacity={dark} d="M-2 114L-6 206M2 114L6 206"/>
    <circle cy="22" r="1.6" fill={beacon}/>
  </g>
  <path d={front} fill={mix(shade,low,.22)}/>
  <path d={series(168,i=>block(i*7,199+i*31%17,4,2))} fill={lights} opacity={.13+dark*.78}/>
  <g transform="translate(327 197)">
    <path d="M-54 3Q-45-29 0-29T54 3V19H-54Z" fill={mix(high,shade,.28+dark*.4)}/>
    <path d="M-39 0Q-31-28 0-29Q29-27 39 0M-20 0Q-17-25 0-29Q16-24 20 0" fill="none" stroke={edge} opacity=".62"/>
    <path d="M-55 0Q0-6 55 0V18H-55Z" fill={deep}/>
    <path d="M-52 4Q0-1 52 4" stroke={glow} strokeWidth="2" fill="none"/>
  </g>
  <path fill={deep} d="M0 203L105 211L211 206L295 214H409L500 208L608 213L713 209L850 213L960 205L1100 212V225H0Z"/>
  <path d={quay} fill={lights} opacity={.25+dark*.75}/>
  </>;
}

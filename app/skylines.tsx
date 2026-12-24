import type { City } from "./cities";
import { Toronto } from "./toronto";
import { block, mix, series, type Paint } from "./city-art";

// All illustrations share a 1100 × 340 frame with water at y=224. Keep
// landmark silhouettes inside the central crop for narrow comparisons.
type Block=[number,number,number];
function district(p:Paint,blocks:Block[],floor=224) {
  return blocks.map(([x,y,w],i)=>{
    const h=floor-y;
    const face=Math.floor(.66*w);
    const floors=Math.floor((h-3)/5);
    return <g key={i}>
      <path fill={p.edge} d={block(x,y,w,h)+block(x+4,y-3,w-9,4)}/>
      <path fill={p.glass} opacity={.36+i%5*.12} d={block(x,y,face,h)}/>
      <path fill={p.high} opacity={.12+(1-p.dark)*.15}
        d={i%3 ? series(floors,r=>block(x+1,y+2+r*5,w-2,1)) : series(Math.floor(face/4),r=>block(x+2+r*4,y,1,h))}/>
      <path fill={i%3 ? p.lights : p.glow} opacity={.08+p.dark*(.42+i%3*.17)}
        d={series(floors,r=>series(Math.floor(w/5),c=>(i*11+r*37+c*7+r*c)%19<7 ? block(x+1+c*5,y+2+r*5,3,1.7) : ""))}/>
    </g>;
  });
}

function shore(p:Paint,level=214) {
  return <>
    <rect y={level} width="1100" height={225-level} fill={p.deep}/>
    <path fill={p.lights} d={series(153,i=>block(i*7.2,level+1,1+i%4,1.6))} opacity={.14+.86*p.dark}/>
  </>;
}

function dial(p:Paint,x:number,y:number,r:number) {
  const [hours,minutes]=p.clock.split(":").map(Number);
  return <g transform={`translate(${x} ${y})`}>
    <circle r={r+2} fill={p.deep}/><circle r={r} fill={p.glow}/>
    <path stroke={p.deep} strokeWidth="1.6" d={"M0 0V-"+r*.83} transform={"rotate("+minutes*6+")"}/>
    <path stroke={p.deep} strokeWidth="2.1" d={"M0 0V-"+r*.55} transform={"rotate("+(hours*30+minutes/2)+")"}/>
  </g>;
}

function Vancouver(p:Paint) {
  const roof=mix(p.glow,p.glass,.18+.42*p.dark);
  return <>
    <path fill={mix(p.horizon,p.glass,.42)} d="M0 108L98 75L119 84L156 64L210 98L303 54L330 70L372 62L400 75L482 44L506 51L540 36L628 96L712 65L756 76L806 42L865 85L901 77L991 119L1100 63V214H0Z"/>
    <path fill={roof} opacity=".7" d="M430 64L482 44L506 51L540 36L594 73L547 52L526 68L528 51L503 64L481 53ZM261 74L303 54L330 70L302 65L296 77L290 66ZM767 69L806 42L843 69L809 56L794 67L796 57Z"/>
    <path fill={p.glass} opacity=".68" d="M0 82L165 116L212 97L270 111L381 81L541 119L659 96L721 119L935 68L1100 92V215H0Z"/>
    {district(p,[[0,130,51],[55,157,34],[99,108,34],[142,137,40],[181,119,39],[224,148,36],[268,101,30],[303,127,24],[330,117,33],[367,151,41],[431,120,36],[471,146,52],[520,126,29],[564,162,27],[595,138,35],[630,156,32],[664,128,30],[707,113,40],[764,159,37],[807,146,56],[881,116,37],[930,155,52],[1006,129,45],[1059,141,42]])}
    <path fill={p.shade} d="M386 186V99H397V186ZM369 96H414L406 106H377Z"/>
    <path stroke={p.deep} strokeWidth="2" d="M392 100V72"/>
    <path stroke={p.glow} strokeWidth="2" d="M369 97H414"/>
    {/* BC Place's radial roof masts above the north bank */}
    <path fill={p.edge} d="M287 171Q431 139 576 171L559 214H307Z"/>
    {Array.from({length:15},(_,i)=>{
      const x=295+19*i, y=128+Math.abs(i-7)**1.5;
      return <g key={i} transform={`translate(${x} ${y})`}>
        <path stroke={roof} fill="none" d="M-14 40L0 0L14 40M0 0V48"/>
        <circle r="1.7" fill={p.glow}/>
      </g>;
    })}
    <path fill={roof} d="M287 171Q431 142 576 171L572 184Q431 168 291 184Z"/>
    <path fill={p.lights} opacity=".74" d={series(26,i=>block(304+10*i,188,6,9))}/>
    <circle cx="662" cy="166" r="46" fill={p.glass} stroke={roof} strokeWidth="2"/>
    <g stroke={roof} fill="none" opacity=".85">
      {[14,30,40].map(r=><ellipse key={r} cx="662" cy="166" rx={r} ry="46"/>)}
      {[14,30,40].map(r=><ellipse key={r} cx="662" cy="166" rx="46" ry={r}/>)}
    </g>
    <path fill={p.edge} d="M597 199H727L709 218H611Z"/>
    {shore(p)}
  </>;
}

function Montreal(p:Paint) {
  const white=mix(p.glow,p.glass,.24);
  return <>
    <path fill={mix(p.glass,p.horizon,.34)} d="M0 132Q188 46 309 102Q506 25 708 100Q904 85 1100 156V221H0Z"/>
    <path stroke={p.edge} strokeWidth="2" d="M512 82V46M504 53H520"/>
    {district(p,[[0,146,45],[70,164,39],[146,133,48],[224,96,43],[288,119,36],[329,101,34],[365,88,47],[419,123,39],[475,140,49],[560,113,32],[614,127,46],[667,154,33],[768,145,35],[812,136,32],[886,164,55],[956,150,63],[1044,161,63]])}
    <path fill={p.shade} d="M362 101H377V90H384V78H397V90H404V101H413V163H362ZM550 177V108H560V168H581V108H591V177Z"/>
    <path fill={p.edge} d={series(29,i=>`M${i*39} 218v-36l19 -${9+i%4*3} 20 ${9+i%4*3}v36Z`)}/>
    <path fill={p.lights} opacity={.28+.65*p.dark} d={series(135,i=>block(i*8.2,192,3,9))}/>
    <g transform="translate(435 142)">
      <path stroke={white} strokeWidth="5" fill="none" d="M-28 75L0 0L28 75"/>
      <circle fill="none" stroke={white} r="68" strokeWidth="4"/>
      {Array.from({length:36},(_,i)=><g key={i} transform={`rotate(${i*10})`}>
        <path stroke={white} opacity=".7" d="M0 0L-6 -67L6 -67Z" fill="none"/>
        <rect x="-4" y="-75" width="8" height="7" rx="2" fill={p.deep} stroke={p.glow}/>
      </g>)}
      <circle r="7" fill={white}/>
    </g>
    <path fill={white} d="M652 218L657 122H654V114H661V104H675V114H682V122H679L684 218Z"/>
    <path fill={p.shade} d="M660 104L668 85L676 104ZM661 156H664V202H661ZM672 156H675V202H672Z"/>
    {dial(p,668,135,8)}
    {shore(p)}
  </>;
}

function London(p:Paint) {
  const stone=mix(p.edge,p.lights,.22+.23*p.dark);
  return <>
    <path fill={mix(p.horizon,p.low,.39)} d={series(65,i=>block(17*i,153+i*13%32,22,75))}/>
    <path fill={stone} d="M122 222V147H582V222ZM237 173V96H290V173ZM330 154L349 82L368 154Z"/>
    <path fill={p.edge} d="M230 95L240 54L249 88H278L288 54L296 95ZM313 151L349 102L388 151ZM110 152L145 132H537L582 152Z"/>
    <path fill={p.lights} opacity={.3+p.dark*.7} d={series(41,i=>block(136+i*10,161,5,24)+block(136+i*10,190,5,16))}/>
    <path fill={p.deep} d={series(12,i=>block(127+i*38,144,6,68)+`M${119+i*38} 148l11-33 11 33Z`)}/>
    <path fill={stone} d="M403 215V85H443V215Z"/>
    <path fill={p.deep} d="M400 91L413 67V54L423 24L433 54V67L446 91ZM400 125H446V129H400ZM400 137H446V141H400Z"/>
    <path fill={p.glow} d={series(5,i=>block(414+i*4,56,2,11)+block(407+i*7,145,2,42))}/>
    {dial(p,423,108,15)}
    <path fill={p.deep} d="M0 211H1100V225H0Z"/>
    <g transform="translate(493 0)">
      <path fill={p.edge} d={"M0 170H650V224H0Z"+series(5,i=>`M${i*131+5} 225v-9q60-74 121 0v9Z`)} fillRule="evenodd"/>
      <path stroke={p.glass} strokeWidth="4" d="M0 170H650"/>
      <path fill={p.lights} d={series(9,i=>block(65*i,153,3,16)+block(65*i-2,148,7,7))}/>
    </g>
  </>;
}

function Lagos(p:Paint) {
  const span=mix(p.glass,p.glow,.54);
  return <>
    {district(p,[[0,167,56],[89,178,42],[134,130,39],[180,150,35],[218,172,50],[265,118,38],[311,143,26],[351,166,46],[403,156,27],[462,169,32],[501,148,29],[539,174,64],[615,155,38],[659,109,31],[702,133,31],[749,152,45],[855,162,28],[948,173,27],[990,161,52]])}
    <path fill={p.deep} d={series(150,i=>`M${i*8} 225v-22q7 -${10+i%5*3} 16 0v22Z`)}/>
    <path fill={p.edge} d={series(15,i=>block(i*82,174,10,51))}/>
    <path fill={p.shade} d="M415 224L435 45H446L466 224H449L441 86L432 224Z"/>
    <path fill={span} d="M433 50L441 33L448 50L444 56H437Z"/>
    <path stroke={span} strokeWidth="1.4" opacity=".92" d={series(19,i=>
      `M${434-i*.32} ${52+i*3}L${180+i*12} 174M${447+i*.32} ${52+i*3}L${700-i*12} 174`)}/>
    <path stroke={p.lights} strokeWidth="2" d="M436 50L421 180M446 50L459 180"/>
    <path fill={p.deep} d="M0 171H1100V182H0Z"/>
    <path fill={p.glow} opacity={.2+.8*p.dark} d={series(82,i=>block(i*14,172,7,2))}/>
    <path fill={p.deep} d="M710 214H767L755 223H718ZM723 211L727 202H746L754 211Z"/>
    <path stroke={p.shade} d="M732 204V182"/>
  </>;
}

function Tokyo(p:Paint) {
  const steel=mix(p.glow,p.glass,.56);
  const gold=mix(p.lights,"#FFB433",.62);
  return <>
    <path fill={mix(p.horizon,p.low,.4)} d={series(70,i=>block(i*16,132+i*17%51,20,97))}/>
    <g transform="translate(414 0)">
      <path d="M-21 202Q-8 126 -5 66H5Q8 126 21 202Z" fill={p.edge} stroke={steel} strokeWidth="3"/>
      <path d={series(14,i=>`M${-6-i} ${72+i*9}l${13+i*2} 9m0-9l${-13-i*2} 9`)} fill="none" stroke={steel}/>
      <path fill={steel} d="M-20 93H20L12 106H-12ZM-11 61H11L8 72H-8Z"/>
      <path stroke={p.glow} strokeWidth="3" d="M-20 94H20M-12 62H12M0 68V29"/>
      <path stroke={p.edge} strokeWidth="2" d="M0 55V13"/>
      <circle cy="13" r="1.8" fill={p.beacon}/>
    </g>
    {district(p,[[0,132,67],[70,97,43],[125,145,47],[183,112,26],[227,121,48],[283,135,35],[319,143,59],[381,164,51],[441,143,45],[499,98,51],[564,152,21],[728,139,31],[768,124,49],[828,146,57],[897,91,46],[951,139,32],[999,111,59],[1060,148,43]])}
    <path fill={mix(gold,p.deep,.34)} d="M588 215L581 86H650L643 215Z"/>
    <path fill={gold} opacity=".75" d={series(22,i=>block(588,91+i*5,54,2))}/>
    <path fill={p.glow} d="M581 87L576 67L592 71L603 66L618 72L632 66L655 70L650 87Z"/>
    <path fill={p.deep} d="M653 158H743L736 216H661Z"/>
    <path fill={gold} d="M708 155C690 144 641 153 652 131C666 111 709 147 758 110Q750 144 708 155Z"/>
    {shore(p)}
    <path fill={mix(p.beacon,p.deep,.31)} d="M0 166L577 207V216Q512 191 468 219H454Q341 163 240 218H225Q127 156 0 217Z"/>
  </>;
}

function Mumbai(p:Paint) {
  const concrete=mix(p.glow,p.glass,.45);
  return <>
    <g opacity=".76">
      {district(p,[[0,142,43],[51,157,27],[96,95,32],[130,81,26],[168,133,23],[245,135,34],[282,89,23],[314,132,32],[354,113,27],[389,153,53],[460,144,20],[500,153,52],[552,169,23],[591,138,33],[648,94,27],[688,73,25],[722,96,28],[759,125,18],[803,111,21],[850,154,49],[922,141,36],[969,130,31],[1053,174,56]])}
    </g>
    <path fill={p.edge} d={series(23,i=>block(i*50,183,9,41))}/>
    {[411,608].map(x=><g key={x} transform={`translate(${x} 0) skewX(-3)`}>
      <path fill={concrete} d="M-22 223L-5 45H5L22 223H10L0 95L-10 223Z"/>
      <path stroke={p.edge} strokeWidth="2" d="M-16 208L-3 47H3L16 208"/>
      <path stroke={concrete} d={series(17,i=>`M${-5-i*.31} ${52+i*4}L${-103+i*5} 183M${5+i*.31} ${52+i*4}L${103-i*5} 183`)}/>
      <circle cy="45" r="2.3" fill={p.beacon}/>
    </g>)}
    <path fill={p.deep} d="M0 179H1100V190H0Z"/>
    <path fill={p.lights} d={series(92,i=>block(12*i,181,5,2))} opacity={.22+p.dark*.78}/>
  </>;
}

function Sydney(p:Paint) {
  const shell=mix(p.glow,p.glass,.14+.3*p.dark);
  const seam=mix(p.glass,p.edge,.44);
  return <>
    {district(p,[[0,141,46],[59,117,41],[116,120,36],[171,138,44],[239,170,46],[315,156,20],[371,167,27],[539,173,26],[789,170,41],[895,155,32],[970,149,42],[1021,163,63]])}
    <path fill={p.deep} d="M0 201Q100 175 300 207T756 198T1100 199V225H0Z"/>
    <path fill={p.edge} d="M338 156H1096V164H338Z"/>
    <g transform="translate(659 0)">
      <path stroke={p.shade} strokeWidth="6" fill="none" d="M-209 194Q0 -109 209 194M-209 172Q0 -115 209 172"/>
      <path stroke={p.shade} strokeWidth="1.8" d={series(39,i=>{
        const x=(i-19)*10, y=42.5+151.5*(x/209)**2;
        return `M${x} ${y}l5 -16 5 16M${x} ${y}V156`;
      })}/>
      <path fill={seam} d="M-241 213L-235 124H-209L-203 213ZM241 213L235 124H209L203 213Z"/>
      <path stroke={p.shade} d="M-7 31V13M7 31V13"/>
      <path fill={p.glow} d="M-7 13H3V18H-7ZM7 13H17V18H7Z"/>
    </g>
    <g transform="translate(432 0)">
      <path fill={seam} d="M-133 190Q-92 137 -47 137L67 191ZM3 188Q72 117 110 142L84 196Z"/>
      <path fill={shell} stroke={seam} d="M-112 194Q-116 167 -152 146Q-87 144 -46 194ZM-59 190Q-60 155 -107 111Q-12 120 9 193ZM-14 185Q-17 142 -55 88Q47 110 54 192ZM12 190Q51 116 108 116Q77 157 80 190ZM64 191Q107 145 152 151Q123 169 119 191Z"/>
      <path fill={p.glass} d="M-99 188Q-78 155 -59 188ZM-55 188Q-36 135 -15 188ZM-10 188Q23 117 64 188ZM71 188Q99 157 120 188Z"/>
      <path fill={p.deep} d="M-141 186H142V199H166L177 222H-160Z"/>
      <path fill={p.lights} d={series(39,i=>block(-136+i*7,192,5,3))}/>
      <path stroke={seam} strokeWidth="3" d="M-146 203H167M-153 211H172"/>
    </g>
  </>;
}

export const skylines:Record<City["name"],(paint:Paint)=>React.ReactElement>={
  Toronto, Vancouver, "Montréal":Montreal, London, Lagos, Tokyo, Mumbai, Sydney
};

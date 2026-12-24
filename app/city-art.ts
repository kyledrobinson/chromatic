import { clamp, sample } from "./colour";

export type Paint={
  shade:string; low:string; mid:string; high:string; glow:string;
  deep:string; edge:string; glass:string; lights:string; beacon:string;
  horizon:string; dark:number; clock:string;
};

export const mix=(a:string,b:string,t:number)=>sample(a,b,"oklab",clamp(t));
export const series=(count:number,draw:(i:number)=>string)=>Array.from({length:count},(_,i)=>draw(i)).join("");
export const block=(x:number,y:number,w:number,h:number)=>`M${x} ${y}h${w}v${h}h-${w}Z`;

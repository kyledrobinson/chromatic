export type Observation = {published:number; colours:string[]};
export const cameraUrl="https://opendata.toronto.ca/transportation/tmc/rescucameraimages/CameraImages/loc9207.jpg";
export const licenceUrl="https://open.toronto.ca/open-data-licence/";
export const attribution="Contains information licensed under the Open Government Licence – Toronto.";
export const credit="City of Toronto · Camera 9207. "+attribution+" "+licenceUrl;
export const lifetime=15*60*1000;

// Never colour an earlier moment with a later frame, or bridge a missing quarter.
export function observationAt(history:Observation[]|undefined,at:number) {
  return history?.find(row=>row.published<=at && at-row.published<lifetime);
}
export function publication(row:Observation) {
  return new Date(row.published).toLocaleTimeString("en-GB",{timeZone:"America/Toronto",hour:"2-digit",minute:"2-digit"});
}

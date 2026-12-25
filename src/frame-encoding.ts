// Each SDK tile is shown using 16 grey levels. Quantize before computing
// the dirty hash, so invisible sublevel changes need not cross BLE.
export function quantizeAndHash(rgba:Uint8ClampedArray):number {
 let hash=2166136261
 for(let i=0;i<rgba.length;i+=4){
  const q=Math.round(rgba[i]/17)*17
  rgba[i]=rgba[i+1]=rgba[i+2]=q
  rgba[i+3]=255
  hash=Math.imul(hash^q,16777619)
 }
 return hash>>>0
}

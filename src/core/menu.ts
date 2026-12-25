import type {Mode} from './cube.ts'
export type MenuItem = {readonly sides:Mode, readonly size:number, readonly title:string, readonly tag:string}
export const menuItems:readonly MenuItem[]=[
  {sides:6,size:6,title:'普通骰 · 6 颗',tag:'6'},
  {sides:6,size:5,title:'普通骰 · 5 颗',tag:'5'},
  {sides:6,size:4,title:'普通骰 · 4 颗',tag:'4'},
  {sides:6,size:3,title:'普通骰 · 3 颗',tag:'3'},
  {sides:6,size:2,title:'普通骰 · 2 颗',tag:'2'},
  {sides:6,size:1,title:'普通骰 · 1 颗',tag:'1'},
  {sides:4,size:1,title:'四面骰 D4',tag:'4'},
  {sides:'6n',size:1,title:'六面骰 D6',tag:'6'},
  {sides:8,size:1,title:'八面骰 D8',tag:'8'},
  {sides:10,size:1,title:'十面骰 D10',tag:'10'},
  {sides:12,size:1,title:'十二面骰 D12',tag:'12'},
  {sides:20,size:1,title:'二十面骰 D20',tag:'20'},
  {sides:100,size:2,title:'百分骰 D100',tag:'00'}
]

export function maxDiceCount(mode:Mode,more:boolean):number {
 return mode===100?2:mode===6?(more?6:4):more?4:1
}
const expandedMenu:readonly MenuItem[]=menuItems.flatMap(item=>item.sides===6||item.sides===100?[item]:
 Array.from({length:4},(_,i)=>({...item,size:i+1,title:item.title+' × '+(i+1)})))
export const menuOptions=(more:boolean)=>more?expandedMenu:menuItems
export function countOptions(mode:Mode,more:boolean){
 const enabled=mode!==100&&(mode===6||more)
 return {enabled,length:mode===6?maxDiceCount(mode,more):4}
}

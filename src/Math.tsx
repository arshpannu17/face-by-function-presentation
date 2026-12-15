import katex from 'katex'
import {memo} from 'react'
export const Eq=memo(function Eq({expr,tone=''}:{expr:string,tone?:string}){
  return <div className={'eq '+tone} dangerouslySetInnerHTML={{__html:katex.renderToString(expr,{displayMode:true,throwOnError:true,strict:'error'})}}/>
})

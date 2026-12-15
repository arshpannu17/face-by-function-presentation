import katex from 'katex'
import {memo} from 'react'
import {svgFor, useTexReady} from './manim/tex'

// Traceable SVG once the TeX engine has loaded; KaTeX until then.
export const Eq=memo(function Eq({expr,tone=''}:{expr:string,tone?:string}){
  useTexReady()
  const svg=svgFor(expr)
  const html=svg??katex.renderToString(expr,{displayMode:true,throwOnError:true,strict:'error'})
  return <div className={'eq '+tone} data-expr={expr} dangerouslySetInnerHTML={{__html:html}}/>
})

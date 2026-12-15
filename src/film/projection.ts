import * as T from 'three'

// Low-cost path for school machines without WebGL. Reuse the camera and
// transforms, projecting the actual curve samples instead of lit triangles.
export function projection(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')!
  const matrix=new T.Matrix4()
  const view=new T.Matrix4()
  const point=new T.Vector3()
  function project(x:number,y:number,z=0){
    point.set(x,y,z).applyMatrix4(matrix)
    return [800+800*point.x,450-450*point.y] as const
  }
  function rect(w:number,h:number){
    ctx.beginPath()
    ctx.moveTo(...project(-w/2,h/2))
    ctx.lineTo(...project(w/2,h/2))
    ctx.lineTo(...project(w/2,-h/2))
    ctx.lineTo(...project(-w/2,-h/2))
    ctx.closePath()
  }
  return {
    setSize(w:number,h:number,_style:boolean){canvas.width=w;canvas.height=h},
    render(scene:T.Scene,camera:T.PerspectiveCamera){
      ctx.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0)
      const sky=ctx.createRadialGradient(1070,476,0,1070,476,725)
      sky.addColorStop(0,'#141518')
      sky.addColorStop(1,'black')
      ctx.fillStyle=sky
      ctx.fillRect(0,0,1600,900)
      camera.updateMatrixWorld()
      scene.updateMatrixWorld()
      view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      scene.traverseVisible(o=>{
        if(!(o instanceof T.Mesh))return
        const {geometry:g,material:m}=o
        const meta=g.userData
        matrix.multiplyMatrices(view,o.matrixWorld)
        if(meta.outline){
          const [w,h]=meta.outline
          rect(w,h)
          ctx.fillStyle='#050506';ctx.fill()
          ctx.lineWidth=2.4;ctx.strokeStyle='#4d94ff';ctx.stroke()
          ctx.globalAlpha=1
          return
        }
        if(meta.points){
          const count=Math.min(meta.points.length,1+g.drawRange.count/48)
          if(count<=1)return
          const distance=point.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.position)
          ctx.lineWidth=Math.max(1.4,2960*meta.radius*m.userData.weight.value/distance)
          ctx.lineJoin='round'
          ctx.strokeStyle='#'+m.color.getHexString()
          ctx.globalAlpha=m.opacity
          ctx.beginPath()
          for(let i=0;i<count;i++){
            const p=meta.points[i]
            const xy=project(p.x,p.y)
            if(i===0)ctx.moveTo(...xy)
            else ctx.lineTo(...xy)
          }
          ctx.stroke()
        }else if(m.uniforms?.strength){
          ctx.globalAlpha=m.uniforms.strength.value
          rect(g.parameters.width,g.parameters.height)
          ctx.lineWidth=1.8;ctx.strokeStyle='#90bfff'
          ctx.fillStyle='rgba(14,59,134,.18)'
          ctx.fill();ctx.stroke()
        }else if(m.uniforms?.photo){
          const u=m.uniforms
          const img=u.photo.value.image
          if(!img)return
          const [x,y]=project(-5.04,5.04)
          const [r,b]=project(5.04,-5.04)
          ctx.save()
          ctx.beginPath()
          ctx.rect(x,y,(r-x)*u.reveal.value,b-y);ctx.clip()
          if(u.isGraph.value){
            ctx.filter='invert(1) grayscale(1)'
            ctx.drawImage(img,1308,239,1140,1140,x,y,r-x,b-y)
          }else ctx.drawImage(img,x,y,r-x,b-y)
          ctx.restore()
        }else if(g.type==='BoxGeometry'&&m.transparent){
          ctx.globalAlpha=m.opacity
          ctx.fillStyle='#'+m.color.getHexString()
          rect(g.parameters.width,g.parameters.height);ctx.fill()
        }else if(g.type==='SphereGeometry'&&m.color){
          const [x,y]=project(0,0)
          if(!Number.isFinite(x+y))return
          ctx.fillStyle='#'+m.color.getHexString()
          ctx.globalAlpha=m.opacity
          ctx.beginPath();ctx.arc(x,y,g.parameters.radius*10,0,2*Math.PI);ctx.fill()
        }else if(g.type==='CylinderGeometry'&&g.parameters.radiusTop<.02){
          ctx.lineWidth=4
          ctx.strokeStyle='#ffb35b'
          ctx.beginPath();ctx.moveTo(...project(0,-.65));ctx.lineTo(...project(0,.65));ctx.stroke()
        }
        ctx.globalAlpha=1
      })
    },
    dispose(){ctx.clearRect(0,0,1600,900)}
  }
}

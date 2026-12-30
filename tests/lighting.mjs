import assert from 'node:assert/strict'
import {relief} from '../js/finish-map.js'
import {hdrSky} from '../js/radiance.js'
import * as T from '../js/three.js'
import {finish} from '../js/lighting.js'
globalThis.window={maxDetail:false,lowPower:false}
const img={width:128,height:64,data:new Uint8ClampedArray(128*64*4)}
for(let i=0;i<128*64;i++)img.data.set(i%128<64?[8,40,117,255]:[159,99,66,255],i*4)
const surface=relief(img,3)
assert.equal(relief(img,3),surface)
assert.ok(surface.data[2]<90&&surface.data[98*4+2]>190)
assert.ok(surface.data.some((v,i)=>i%4===3&&v<254))
assert.ok(surface.data.some((v,i)=>i%4===0&&Math.abs(v-128)>5))
const sky=hdrSky()
assert.ok(sky.values.some(x=>x>4))
assert.ok(sky.values.every(x=>Number.isFinite(x)&&x>=0))
assert.equal(hdrSky(),sky)
const mesh=name=>{
 const m=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name}))
 finish(m,'webb')
 return m
}
const gold=mesh('JWST-mirror-sm'),fabric=mesh('cloth')
assert.ok(gold.material.metalness>.9&&gold.material.roughness<.2)
assert.ok(gold.receiveShadow&&gold.castShadow)
assert.ok(fabric.material.roughnessMap&&fabric.material.normalMap&&fabric.material.aoMap)
assert.equal(fabric.material.normalMap,mesh('cloth').material.normalMap)
console.log('PASS · tangent slopes, roughness, occlusion, HDR range, material reuse, mirrors and shadows')

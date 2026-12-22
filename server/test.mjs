import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'quickdine-'))
const PORT=String(20000+Math.floor(Math.random()*20000))
const url='http://127.0.0.1:'+PORT
let child,n=0
async function start(){
 child=spawn(process.execPath,['server.mjs'],{env:{...process.env,NODE_ENV:'test',PORT,MONGODB_URI:'',JSON_SECRET:'',CLOUDINARY_URL:'',QD_DATA:path.join(dir,'test.json')},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{if(!child.stdout.readableEnded)throw Error('Startup failed')})])
}
async function stop(){
 if(child?.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit')}
}
async function request(route,token='',body,expected=200,method=body?'POST':'GET'){
 const form=body instanceof FormData
 const r=await fetch(url+'/api/'+route,{method,headers:{authorization:'Bearer '+token,...form?{}:{'Content-Type':'application/json'}},body:form?body:JSON.stringify(body)})
 const d=await r.json()
 assert.equal(r.status,expected,route+' '+r.status+' '+d?.message)
 assert(!JSON.stringify(d).includes('"password":'))
 console.log(++n,method,route,r.status)
 return d
}
const password='QuickDine!26'
const login=async role=>(await request('auth/login','',{email:role+'@example.com',password})).token
try{
 await start()
 assert.equal((await request('health')).mode,'demo')
 for(const file of ['/','/app.js','/style.css','/hero.png'])assert.equal((await fetch(url+file)).status,200)
 await request('auth/register','',{email:'test@example.com',password,name:'Test',role:'admin'},400)
 const u=await login('user'),a=await login('admin'),o=await login('owner')
 const v=(await request('auth/register','',{email:'test@example.com',password,name:'Test'},201)).token
 await request('auth/register','',{email:'TEST@example.com',password,name:'Test'},409)
 await request('admin/stats',u,undefined,403)
 await request('owner/bookings','',undefined,401)
 assert.equal((await request('restaurants?search=Italian')).length,1)
 const r=await request('owner/restaurant',o)
 const date=new Date(Date.now()+172800000).toISOString().slice(0,10)
 const slot='restaurants/'+r.slug+'/availability?date='+date
 const b={date,restaurantId:r._id,time:r.availableSlots[0],guests:2}
 await request('bookings',u,{...b,time:'00:01'},409)
 await request('bookings',u,{...b,date:'2001-01-01'},409)
 await request('bookings',u,{...b,guests:1.5},409)
 const booking=await request('bookings',u,b,201)
 assert.match(booking.bookingId,/^QD-/)
 await request('bookings',u,b,409)
 assert.equal((await request(slot))[0].availableSeats,r.totalSeats-2)
 assert.equal((await request('bookings/my',u)).bookings[0].restaurant.name,r.name)
 assert.equal((await request('owner/bookings',o))[0].user.role,'user')
 const move='bookings/'+booking._id+'/reschedule'
 const target={date,time:r.availableSlots[1],guests:4}
 await request(move,v,target,404,'PUT')
 await request(move,o,target,403,'PUT')
 await request(move,u,{...target,date:'2027-02-29'},400,'PUT')
 await request(move,u,{...target,guests:r.totalSeats+1},409,'PUT')
 assert.equal((await request(slot))[0].availableSeats,r.totalSeats-2)
 assert.equal((await request(move,u,target,200,'PUT')).bookingId,booking.bookingId)
 const after=await request(slot)
 assert.equal(after[0].availableSeats,r.totalSeats)
 assert.equal(after[1].availableSeats,r.totalSeats-4)
 await request(move,u,{...target,guests:r.totalSeats},200,'PUT')
 assert.equal((await request(slot))[1].availableSeats,0)
 const cancel='bookings/'+booking._id+'/cancel'
 await request(cancel,v,{},404,'PUT')
 await request(cancel,u,{},200,'PUT')
 await request(move,u,target,409,'PUT')
 await request(cancel,u,{},409,'PUT')
 await request('auth/login','',{email:'a@@b.com',password},400)
 await request('auth/login','',{email:'a@b.com',password:'a'.repeat(73)},400)
 await request('owner/restaurant',o,undefined,400,'PUT')
 assert.equal((await fetch(url)).headers.get('x-content-type-options'),'nosniff')
 assert.match((await fetch(url)).headers.get('content-security-policy'),/frame-ancestors 'none'/)
 assert.equal((await request(slot))[1].availableSeats,r.totalSeats)
 assert.equal((await request(slot))[0].availableSeats,r.totalSeats)
 const race=await Promise.all([u,v].map(token=>fetch(url+'/api/bookings',{method:'POST',headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...b,guests:r.totalSeats})})))
 assert.deepEqual(race.map(x=>x.status).sort(),[201,409])
 const full=await race.find(x=>x.ok).json()
 await request('owner/bookings/'+full._id+'/status',o,{status:'cancelled'},200,'PUT')
 const newOwner=(await request('auth/register','',{email:'new@example.com',password,name:'New',role:'owner'},201)).token
 const form=new FormData()
 for(const k of ['name','description','cuisine','address','chef','location','priceRange','totalSeats','availableSlots'])form.append(k,k==='name'?'New Place':r[k])
 form.set('name','Featured')
 await request('owner/restaurant',newOwner,form,409)
 form.set('name','New Place')
 const entry=await request('owner/restaurant',newOwner,form)
 assert.equal(entry.status,'pending')
 await request('restaurants/'+entry.slug,'',undefined,404)
 const review='admin/restaurants/'+entry._id+'/approve'
 await request(review,a,{status:'rejected'},200,'PUT')
 await request('owner/restaurant',newOwner,form,200,'PUT')
 await request(review,a,{status:'approved'},200,'PUT')
 assert.equal((await request('admin/restaurants',a)).length,7)
 assert.equal((await request('admin/stats',a)).bookings.total,2)
 await stop()
 await start()
 assert.equal((await request('restaurants/'+entry.slug)).name,'New Place')
 console.log('PASS: '+n+' API checks, static assets, concurrent reservation and restart persistence')
}finally{await stop();fs.rmSync(dir,{recursive:true,force:true})}

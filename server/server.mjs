import 'dotenv/config'
import fs from 'node:fs'
import crypto from 'node:crypto'
import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import {v2 as cloud} from 'cloudinary'
import {init,rows,save,local} from './store.mjs'

const production=process.env.NODE_ENV==='production'
if(production && local) throw Error('Production requires MONGODB_URI')
const host=local?'127.0.0.1':process.env.HOST||'127.0.0.1'
fs.mkdirSync('data/images',{recursive:true})
const key=process.env.JSON_SECRET || (local && crypto.randomBytes(32).toString('hex'))
if(!key || key.length<32) throw Error('Set JSON_SECRET to a random secret of at least 32 characters.')
await init()
const app=express()
app.disable('x-powered-by')
if(!local && process.env.TRUST_PROXY==='1')app.set('trust proxy',1)
app.use((req,res,next)=>{
    res.set({
        'Content-Security-Policy':"default-src 'self'; img-src 'self' https://res.cloudinary.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
        'X-Content-Type-Options':'nosniff',
        'Referrer-Policy':'no-referrer',
        'X-Frame-Options':'DENY'
    })
    next()
})
// Bound work before parsing bodies or queuing writes. One bucket per client address.
function throttle(limit){
    const buckets=new Map()
    setInterval(()=>buckets.clear(),60000).unref()
    return (req,res,next)=>{
        const count=(buckets.get(req.ip)||0)+1
        if(count>limit || (!buckets.has(req.ip)&&buckets.size>=10000)){
            return res.set('Retry-After','60').status(429).json({message:'Too many attempts. Try again in one minute.'})
        }
        buckets.set(req.ip,count)
        next()
    }
}
app.post('/api/auth/:action',throttle(20))
app.use('/api/owner/restaurant',throttle(30))
app.use(express.json({limit:'32kb'}))
app.use('/images',express.static('data/images'))
app.use('/api',(_,res,next)=>{res.set('Cache-Control','no-store');next()})
const check=(valid,message,status=400)=>{if(!valid)throw Object.assign(Error(message),{codeHttp:status})}
const clean=(s,n=100)=>typeof s==='string'?s.trim().slice(0,n):''
const one=async(t,q)=>(await rows(t,q))[0]
const byId=(t,id)=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)?one(t,{_id:id}):null
const profile=({_id,name,email,phone,role})=>({_id,name,email,phone,role})
const clock=()=>new Date(Date.now()+19800000).toISOString().slice(0,16)
const validDate=d=>typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const active=b=>b.status==='confirmed' && b.date.slice(0,10)+'T'+b.time>clock()
const auth=role=>async(req,res,next)=>{
    let id
    try{id=jwt.verify(req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1],key,{algorithms:['HS256']}).id}catch{}
    const user=await byId('users',id)
    check(user,'Please sign in again',401)
    check(!role || user.role===role,'Permission denied',403)
    req.user=profile(user)
    next()
}
// One process owns writes. Hold the queue through the complete read/check/save cycle.
let tail=Promise.resolve()
const write=fn=>(req,res)=>{
    const task=tail.then(()=>fn(req,res))
    tail=task.catch(()=>{})
    return task
}
app.get('/api/health',(_,res)=>res.json({mode:local?'demo':'mongo',now:clock()}))
app.get('/api/auth/me',auth(),(req,res)=>res.json(req.user))
app.post('/api/auth/:action',write(async(req,res)=>{
    const {action}=req.params
    const {name,email,password,role='user',phone}=req.body||{}
    check(typeof email==='string'&&email.trim().length<=254&&typeof password==='string'&&Buffer.byteLength(password)<=72,'Check email and password length')
    const address=clean(email,254).toLowerCase()
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)&&typeof password==='string','Enter a valid email and password')
    let user=await one('users',{email:address})
    if(action==='register'){
        check(!user,'Email already registered',409)
        check(['owner','user'].includes(role)&&clean(name)&&password.length>=8&&Buffer.byteLength(password)<=72,'Check name, account type and password (8–72 bytes)')
        check(!phone || /^\+?\d{10,15}$/.test(clean(phone)),'Enter 10–15 phone digits')
        user=await save('users',{name:clean(name),email:address,role,phone:clean(phone)||undefined,password:await bcrypt.hash(password,10)})
        res.status(201)
    }else{
        check(action==='login'&&user&&await bcrypt.compare(password,user.password),'Invalid email or password',401)
    }
    res.json({...profile(user),token:jwt.sign({id:user._id},key,{expiresIn:'8h'})})
}))
app.get(['/api/restaurants','/api/restaurants/featured'],async(req,res)=>{
    const {search,location,rating,priceRange,sort}=req.query
    let list=await rows('restaurants',{status:'approved'})
    list=list.filter(r=>(!req.path.endsWith('/featured')||r.featured||r.exclusive)&&
        [r.name,r.location,r.cuisine,...(r.tags||[])].join(' ').toLowerCase().includes(clean(search).toLowerCase())&&
        r.location.toLowerCase().includes(clean(location).toLowerCase())&&
        (!rating||r.rating>=Number(rating))&&(!priceRange||[priceRange].flat().includes(r.priceRange)))
    if(sort==='rating')list.sort((a,b)=>b.rating-a.rating)
    if(['price_low','price_high'].includes(sort))list.sort((a,b)=>(a.priceRange.length-b.priceRange.length)*(sort==='price_low'?1:-1))
    res.json(list)
})
async function availability(r,date,ignore){
    check(validDate(date),'Invalid date')
    const bookings=(await rows('bookings',{restaurant:r._id,status:'confirmed',date:date+'T00:00:00.000Z'})).filter(b=>b._id!==ignore)
    const usedByTime=new Map()
    for(const b of bookings)usedByTime.set(b.time,(usedByTime.get(b.time)||0)+b.guests)
    return r.availableSlots.map(time=>{
        const used=usedByTime.get(time)||0
        const availableSeats=date+'T'+time>clock()?Math.max(0,r.totalSeats-used):0
        return {time,availableSeats,available:availableSeats>0}
    })
}
app.get(['/api/restaurants/:slug','/api/restaurants/:slug/availability'],async(req,res)=>{
    const r=await one('restaurants',{slug:req.params.slug,status:'approved'})
    check(r,'Restaurant unavailable',404)
    res.json(req.path.endsWith('/availability')?await availability(r,req.query.date):r)
})
app.put('/api/bookings/:id/reschedule',auth('user'),write(async(req,res)=>{
    const current=await byId('bookings',req.params.id)
    check(current&&current.user===req.user._id,'Booking unavailable',404)
    check(active(current),'Only upcoming reservations can be changed',409)
    const r=await byId('restaurants',current.restaurant)
    check(r?.status==='approved','Restaurant unavailable',409)
    const {date,time,guests}=req.body||{}
    await validateSlot(r,date,time,guests,req.user._id,current._id)
    res.json(await save('bookings',{...current,date,time,guests}))
}))
async function validateSlot(r,date,time,guests,user,ignore){
    const slot=(await availability(r,date,ignore)).find(s=>s.time===time)
    check(Number.isInteger(guests)&&guests>0&&slot&&slot.availableSeats>=guests,'Select a future slot with enough seats',409)
    const mine=await rows('bookings',{user,restaurant:r._id,status:'confirmed'})
    check(!mine.some(b=>b._id!==ignore&&b.date.startsWith(date)&&b.time===time),'You already booked this slot',409)
}
app.post('/api/bookings',auth('user'),write(async(req,res)=>{
    const {restaurantId,date,time,guests,occasion,specialRequests}=req.body||{}
    const r=await byId('restaurants',restaurantId)
    check(r?.status==='approved','Restaurant unavailable')
    await validateSlot(r,date,time,guests,req.user._id)
    const b=await save('bookings',{restaurant:r._id,user:req.user._id,date,time,guests,occasion:clean(occasion),specialRequests:clean(specialRequests,500),bookingId:'QD-'+crypto.randomBytes(5).toString('hex').toUpperCase()})
    res.status(201).json({...b,restaurant:r})
}))
const recent=(a,b)=>b.createdAt.localeCompare(a.createdAt)
app.get('/api/bookings/my',auth(),async(req,res)=>{
    const list=await rows('restaurants')
    const mine=await rows('bookings',{user:req.user._id})
    res.json({bookings:mine.sort(recent).map(b=>({...b,restaurant:list.find(r=>r._id===b.restaurant)}))})
})
app.put('/api/bookings/:id/cancel',auth(),write(async(req,res)=>{
    const b=await byId('bookings',req.params.id)
    check(b&&b.user===req.user._id,'Booking unavailable',404)
    check(active(b),'Only upcoming bookings can be cancelled',409)
    res.json(await save('bookings',{...b,status:'cancelled'}))
}))
app.use('/api/owner',auth('owner'))
const owned=req=>one('restaurants',{owner:req.user._id})
app.get('/api/owner/restaurant',async(req,res)=>res.json(await owned(req)||null))
const upload=multer({limits:{fileSize:5*1024*1024,fields:15,files:1,parts:17,fieldSize:8192}}).single('image')
const submit=write(async(req,res)=>{
    const old=await owned(req)
    check(Boolean(old)===(req.method==='PUT'),'Please refresh your profile',409)
    check(req.body,'Enter restaurant details')
    const fields={}
    for(const k of ['name','address','location','chef','cuisine','priceRange','description']){
        fields[k]=clean(req.body[k],k==='description'?1200:160)
        check(fields[k],'Missing '+k)
    }
    const slug=old?.slug||fields.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||crypto.randomUUID()
    check(slug!=='featured','Choose a more specific restaurant name',409)
    check(old||!await one('restaurants',{slug}),'Name already taken',409)
    const split=s=>[...new Set(clean(s,600).split(',').map(x=>x.trim()).filter(Boolean))]
    const availableSlots=split(req.body.availableSlots).sort()
    const totalSeats=Number(req.body.totalSeats)
    check(availableSlots.length&&availableSlots.every(s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)),'Use HH:MM slots, separated by commas')
    check(Number.isInteger(totalSeats)&&totalSeats>0&&totalSeats<=500&&/^[$]{1,4}$/.test(fields.priceRange),'Invalid capacity or price tier')
    if(old){
        const booked=(await rows('bookings',{restaurant:old._id})).filter(active)
        const counts={}
        for(const b of booked){
            const k=b.date+b.time
            counts[k]=(counts[k]||0)+b.guests
            check(availableSlots.includes(b.time)&&counts[k]<=totalSeats,'Existing reservations need these seats and times',409)
        }
    }
    let image=old?.image||'/restaurant_8.png'
    if(req.file){
        const buf=req.file.buffer
        const ext=buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':buf[0]===255&&buf[1]===216?'jpg':null
        check(ext,'Choose a JPEG or PNG image')
        if(process.env.CLOUDINARY_URL&&!local){
            image=(await cloud.uploader.upload('data:image/'+(ext==='jpg'?'jpeg':'png')+';base64,'+buf.toString('base64'),{folder:'QuickDine'})).secure_url
        }else{
            image='/images/'+crypto.randomUUID()+'.'+ext
            fs.writeFileSync('data'+image,buf)
        }
    }
    res.json(await save('restaurants',{...old,...fields,slug,owner:req.user._id,image,availableSlots,totalSeats,tags:split(req.body.tags),status:'pending'}))
})
app.post('/api/owner/restaurant',upload,submit)
app.put('/api/owner/restaurant',upload,submit)
async function enriched(list){
    const users=await rows('users')
    return list.sort(recent).map(b=>({...b,user:profile(users.find(u=>u._id===b.user)||{})}))
}
app.get('/api/owner/bookings',async(req,res)=>{
    const r=await owned(req)
    res.json(r?await enriched(await rows('bookings',{restaurant:r._id})):[])
})
app.put('/api/owner/bookings/:id/status',write(async(req,res)=>{
    const b=await byId('bookings',req.params.id)
    check(b&&b.restaurant===(await owned(req))?._id,'Booking unavailable',404)
    const status=req.body?.status
    check(b.status==='confirmed'&&status===(active(b)?'cancelled':'completed'),'Invalid status transition',409)
    res.json(await save('bookings',{...b,status}))
}))
app.use('/api/admin',auth('admin'))
app.get('/api/admin/restaurants',async(req,res)=>{
    const users=await rows('users')
    res.json((await rows('restaurants')).sort(recent).map(r=>({...r,owner:profile(users.find(u=>u._id===r.owner)||{})})))
})
app.put('/api/admin/restaurants/:id/approve',write(async(req,res)=>{
    const r=await byId('restaurants',req.params.id)
    const status=req.body?.status
    check(r&&['approved','rejected','pending'].includes(status),'Invalid review')
    res.json(await save('restaurants',{...r,status}))
}))
app.get('/api/admin/stats',async(req,res)=>{
    const users=await rows('users'),list=await rows('restaurants'),bookings=await rows('bookings')
    const latestBookings=await enriched(bookings.sort(recent).slice(0,10))
    res.json({users:{totalUsers:users.filter(u=>u.role==='user').length,totalOwners:users.filter(u=>u.role==='owner').length},restaurants:{total:list.length},bookings:{total:bookings.length},latestBookings:latestBookings.map(b=>({...b,restaurant:list.find(r=>r._id===b.restaurant)}))})
})
app.use('/api',(_,res)=>res.status(404).json({message:'Unknown endpoint'}))
app.use(express.static('../client/public'))
app.use((err,req,res,next)=>{
    const status=err.codeHttp||(err.code===11000?409:0)||(err.status>=400&&err.status<600?err.status:0)||(err instanceof multer.MulterError?400:500)
    if(status===500)console.error(err.name)
    res.status(status).json({message:err.codeHttp?err.message:status===409?'That entry already exists':status>=500?'Could not save or load data':'Check input and file size (5 MB max)'})
})
const port=Number(process.env.PORT||5000)
app.listen(port,host,()=>console.log('QuickDine '+(local?'demo':'MongoDB')+' http://'+host+':'+port))

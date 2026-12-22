import fs from 'node:fs'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import catalog from './catalog.mjs'
import {User} from './dist/models/User.js'
import {Restaurant} from './dist/models/Restaurants.js'
import {Booking} from './dist/models/Booking.js'

export const local = !process.env.MONGODB_URI
const models = {users:User,restaurants:Restaurant,bookings:Booking}
const file = process.env.QD_DATA || 'data/quickdine.json'
const data = local && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) :
    {users:[],restaurants:[],bookings:[]}
const plain = x => JSON.parse(JSON.stringify(x))
export async function rows(table,filter={}) {
    if (!local) return plain(await models[table].find(filter).lean())
    return data[table].filter(row=>Object.entries(filter).every(([key,val])=>row[key]===val)).map(plain)
}
export async function save(table,fields) {
    const Model=models[table]
    const doc=fields._id ? Model.hydrate(fields) : new Model(fields)
    doc.updatedAt=new Date()
    doc.createdAt ||= doc.updatedAt
    await doc.validate()
    const row=plain(doc.toObject())
    if(local){
        const next=data[table].filter(r=>r._id!==row._id).concat(row)
        fs.writeFileSync(file+'.tmp',JSON.stringify({...data,[table]:next}),{mode:0o600})
        fs.renameSync(file+'.tmp',file)
        data[table]=next
    } else {
        await Model.replaceOne({_id:doc._id},doc.toObject(),{upsert:true})
    }
    return row
}
export async function init(){
    if(!local){
        await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:8000})
        await Promise.all(Object.values(models).map(m=>m.init()))
        return
    }
    if(fs.existsSync(file)) return
    const password=await bcrypt.hash('QuickDine!26',10)
    for(const role of ['user','owner','admin']){
        await save('users',{name:{user:'Aarav',owner:'Marc',admin:'Alex'}[role],email:role+'@example.com',role,password})
    }
    for(const [i,r] of catalog.entries()){
        const owner=i===0 ? data.users[1] : await save('users',{role:'owner',name:r.chef,email:'chef'+i+'@example.com',password})
        await save('restaurants',{...r,owner:owner._id,status:'approved',totalSeats:20+i*5})
    }
}

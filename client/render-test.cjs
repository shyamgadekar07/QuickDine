// Minimal in-memory DOM for checking the production React bundle without a browser.
const fs=require('node:fs'),assert=require('node:assert/strict')
class Element{
 constructor(tag){
  this.tagName=this.nodeName=tag.toUpperCase()
  this.nodeType=1;this.ownerDocument=global.document;this.style={};this.children=[];this.attrs={};this.namespaceURI='http://www.w3.org/1999/xhtml'
 }
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k]}
 addEventListener(){}
 removeEventListener(){}
 appendChild(c){c.parentNode=this;this.children.push(c);return c}
 insertBefore(c,b){c.parentNode=this;this.children.splice(this.children.indexOf(b),0,c)}
 removeChild(c){this.children.splice(this.children.indexOf(c),1)}
 get options(){return this.children}
 get firstChild(){return this.children[0]}
 get textContent(){return (this.text||'')+this.children.map(c=>c.textContent).join('')}
 set textContent(v){this.children=[];this.text=v}
}
global.window=global
global.HTMLElement=Element
global.HTMLIFrameElement=class extends Element{}
global.addEventListener=()=>{}
global.removeEventListener=()=>{}
global.scrollTo=()=>{}
global.location={hash:(process.argv[2]||'').replace('route-','#')}
global.localStorage={getItem:k=>k==='qd-token'?'test':null}
global.sessionStorage=global.localStorage;global.localStorage.removeItem=()=>{}
const root=new Element('div')
global.document={nodeType:9,defaultView:global,addEventListener(){},createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t),getElementById:()=>root,createTextNode:t=>({nodeType:3,textContent:t})}
document.documentElement=new Element('html')
document.body=new Element('body')
root.ownerDocument=document
const venue={_id:'1',name:'Test venue',tags:[],availableSlots:['18:00'],cuisine:'Indian',owner:{email:'test@example.com'}}
const role=process.argv[3]||'user'
global.fetch=async url=>({ok:true,json:async()=>({
 '/api/auth/me':{role,name:'Test'},
 '/api/health':{mode:'demo'},
 '/api/restaurants':[venue],
 '/api/restaurants/test':venue,
 '/api/bookings/my':{bookings:[]},
 '/api/owner/restaurant':venue,
 '/api/owner/bookings':[],
 '/api/admin/stats':{users:{},restaurants:{},bookings:{},latestBookings:[]},
 '/api/admin/restaurants':[venue]
}[url]||[{time:'18:00',availableSeats:4}])})
require('./public/app.js')
setTimeout(()=>{
 const expected=location.hash==='#dashboard'?{owner:'Guest reservations',admin:'Restaurant approvals',user:'Reservation history'}[role]:location.hash?'Reserve a table':'Test venue'
 assert.ok(root.textContent.includes(expected),root.textContent)
 console.log('Rendered',expected)
},300)

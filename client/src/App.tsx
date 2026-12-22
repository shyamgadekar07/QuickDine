import * as React from 'react'
import {createRoot} from 'react-dom/client'
const {useState:state,useEffect:effect}=React
const token=()=>sessionStorage.getItem('qd-token')
async function api(path:string,method='GET',body?:any){
  const form=body instanceof FormData
  const r=await fetch('/api/'+path,{method,headers:{Authorization:'Bearer '+token(),...form?{}:{'Content-Type':'application/json'}},body:form?body:JSON.stringify(body)})
  const data=await r.json()
  if(!r.ok){
    if(r.status===401&&token()){sessionStorage.removeItem('qd-token');location.reload()}
    throw Error(data.message)
  }
  return data
}
const go=(path:string)=>{location.hash=path;window.scrollTo(0,0)}
const money=['$','$$','$$$','$$$$']
const tomorrow=()=>new Date(Date.now()+106200000).toISOString().slice(0,10)
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
function Icon({name}:{name:"heart"|"search"|"logo"|"arrow"}){
 const paths={heart:'M12 21 3 12C-3 5 7 0 12 6 17 0 27 5 21 12Z',search:'M16 16l6 6M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',logo:'M4 3v6q4 6 8 0V3M8 3v18M20 21V3Q14 7 16 13h4',arrow:'M3 12h18m-7-7 7 7-7 7'}
 return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
function Field({label,...props}:{label:string}&React.InputHTMLAttributes<HTMLInputElement>){return <label>{label}<input {...props}/></label>}
function App(){
 const [route,setRoute]=state(location.hash.slice(1)||'home'),[user,setUser]=state<any>(),[health,setHealth]=state<any>()
 const [list,setList]=state<any[]>([]),[ready,setReady]=state(false),[error,setError]=state(''),[busy,setBusy]=state(false)
 const [modal,setModal]=state(''),[saved,setSaved]=state<string[]>([])
 const [q,query]=state(''),[price,setPrice]=state(''),[cuisine,choose]=state('All'),[sort,order]=state('Featured')
 const [date,setDate]=state(tomorrow),[guests,party]=state(2)
 const [result,setResult]=state<any>(),[revision,refresh]=state(0)
 const savedKey='qd-saved-'+(user?._id||'visitor')
 effect(()=>{
   try{
     const ids=JSON.parse(localStorage.getItem(savedKey)||'[]')
     setSaved(Array.isArray(ids)?ids:[])
   }catch{setSaved([])}
 },[savedKey])
 effect(()=>{
   if(!modal)return
   const dialog=document.querySelector('dialog')!
   dialog.showModal()
   return ()=>dialog.close()
 },[modal])
 effect(()=>{
    localStorage.removeItem('qd-token')
    const change=()=>{if(location.hash!=='#confirmed')setResult(undefined);setRoute(location.hash.slice(1)||'home');setModal('');setError('');window.scrollTo(0,0)}
    window.addEventListener('hashchange',change)
    Promise.all([api('health'),token()?api('auth/me'):null]).then(([h,u])=>{setHealth(h);setUser(u);setReady(true)}).catch(e=>setError(e.message))
    return ()=>window.removeEventListener('hashchange',change)
 },[])
 effect(()=>{
    let live=true
    api('restaurants').then(rows=>{if(live)setList(rows)}).catch(e=>setError(e.message))
    return ()=>{live=false}
 },[revision,route])
 async function run(fn:()=>Promise<any>){
    if(busy)return
    setBusy(true);setError('')
    try{await fn();refresh(v=>v+1)}catch(e){setError(String((e as Error).message))}finally{setBusy(false)}
 }
 function toggle(id:string){
   const next=saved.includes(id)?saved.filter(x=>x!==id):saved.concat(id)
   setSaved(next);localStorage.setItem(savedKey,JSON.stringify(next))
 }
 const register=modal==='register'
 function login(e:React.FormEvent<HTMLFormElement>){
   e.preventDefault()
   const values=Object.fromEntries(new FormData(e.currentTarget))
   run(async()=>{
     const {token,...u}=await api('auth/'+modal,'POST',values)
     sessionStorage.setItem('qd-token',token);setUser(u);setModal('')
     if(u.role!=='user')go('dashboard')
   })
 }
 const dashboard={owner:'Owner studio',user:'My bookings',admin:'Admin panel'}[user?.role as 'user'|'admin'|'owner']
 const filtered=list.filter(r=>(route!=='saved'||saved.includes(r._id))&&(!price||price===r.priceRange)&&(cuisine==='All'||cuisine===r.cuisine)&&[r.name,r.cuisine,r.location,...(r.tags||[])].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 if(sort==='Featured')filtered.sort((a,b)=>Number(!!(b.featured||b.exclusive))-Number(!!(a.featured||a.exclusive)))
 if(sort==='Top rated')filtered.sort((a,b)=>(b.reviewCount?b.rating:0)-(a.reviewCount?a.rating:0))
 if(sort==='Price: high first')filtered.sort((a,b)=>b.priceRange.length-a.priceRange.length)
 if(sort==='Price: low first')filtered.sort((a,b)=>a.priceRange.length-b.priceRange.length)
 function reset(){query('');choose('All');setPrice('');order('Featured')}
 function explore(){reset();go('home')}
 const shared={run,busy,revision,user}
 return <>
 <header><nav><button className="brand" onClick={explore}><i><Icon name="logo"/></i>QuickDine</button>
 <button className="link" onClick={explore}>Explore</button><button className="link" onClick={()=>{reset();go('saved')}}><Icon name="heart"/> Saved{saved.length?' ('+saved.length+')':''}</button>
 {user?<><button onClick={()=>go('dashboard')}>{dashboard}</button><button className="link" onClick={()=>{sessionStorage.removeItem('qd-token');location.assign('/')}}>Sign out</button></>:<button onClick={()=>setModal('login')}>Sign in</button>}</nav></header>
 {error&&!modal&&<button role="alert" onClick={()=>setError('')}>{error} ×</button>}
 <main>{!ready?error?<button onClick={()=>location.reload()}>Retry connection</button>:<p>Connecting to QuickDine…</p>:route==='dashboard'?user?<Dashboard {...shared}/>:<button onClick={()=>setModal('login')}>Sign in to continue</button>
 :route.startsWith('table/')?<Detail {...shared} key={route} slug={/^[a-z0-9-]+$/i.test(route.slice(6))?route.slice(6):'invalid-venue'} {...{date,setDate,guests,party,setModal,setResult,setError}}/>
 :route==='confirmed'&&result?<section className="ticket"><small>✓ Reservation confirmed</small><h1>{result.restaurant.name}</h1><p>{result.date.slice(0,10)} · {result.time} IST · Party of {result.guests}</p><p>{result.restaurant.address}</p><h2>{result.bookingId}</h2><button onClick={()=>go('dashboard')}>View my bookings</button></section>
 :<>
 {route!=='saved'&&<section className="hero"><div><small>QuickDine &nbsp; / &nbsp; Table reservations</small><h1>Good food.<br/><em>Great company.</em></h1>
 <form className="search" onSubmit={e=>{e.preventDefault();document.getElementById('places')?.scrollIntoView({behavior:'smooth'})}}><Icon name="search"/><input aria-label="Search" value={q} onChange={e=>query(e.target.value)} placeholder="Restaurant, cuisine or location"/><button>Search</button></form></div></section>}
 <div className="row" id="places"><h2>{route==='saved'?'Saved places':q||price||cuisine!=='All'?'Search results':'Discover restaurants'} <sup>{filtered.length}</sup></h2>
 <select aria-label="Price" value={price} onChange={e=>setPrice(e.target.value)}><option value="">All prices</option>{money.map(m=><option key={m}>{m}</option>)}</select>
 <select aria-label="Sort" value={sort} onChange={e=>order(e.target.value)}><option>Featured</option><option>Top rated</option><option>Price: low first</option><option>Price: high first</option></select></div>
 <div className="chips">{['All',...new Set(list.map(r=>r.cuisine))].map(c=><button key={c} aria-pressed={cuisine===c} className={cuisine===c?'':'light'} onClick={()=>choose(c)}>{c}</button>)}</div>
 <div className="grid">{filtered.map(r=><article key={r._id}>
 <a href={'#table/'+r.slug}><img loading="lazy" src={r.image||'/restaurant_8.png'} alt={r.name}/><div className="pad"><div className="row"><h3>{r.name}</h3><b>{r.reviewCount?'★ '+r.rating:'New'}</b></div><p>{r.cuisine} · {r.priceRange} · {r.location}</p><strong>Find a table <Icon name="arrow"/></strong></div></a>
 <button aria-label={'Save '+r.name} aria-pressed={saved.includes(r._id)} className="heart" onClick={()=>toggle(r._id)}><Icon name="heart"/></button></article>)}</div>
 {!filtered.length&&<p>No places here yet. <button onClick={explore}>Explore all</button></p>}</>}
 </main>
 <footer>QuickDine &nbsp; · &nbsp; All times in IST {health?.mode==='demo'&&' · Local demo with sample venues'}</footer>
 {modal&&<dialog aria-label="Account" onCancel={()=>{setError('');setModal('')}}><form className="box" onClick={e=>e.stopPropagation()} onSubmit={login}>
 <div className="row"><h2>{register?'Join QuickDine':'Welcome back'}</h2><button type="button" className="light" onClick={()=>{setError('');setModal('')}}>Close</button></div>
 {register&&<><Field label="Full name" name="name" required/><Field label="Phone (optional)" type="tel" name="phone"/><label>Account type<select name="role"><option value="user">Diner</option><option value="owner">Restaurant owner</option></select></label></>}
 <Field label="Email" name="email" type="email" required/><Field label="Password" name="password" type="password" minLength={register?8:1} required/>
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy}>{register?'Create account':'Sign in'}</button><button type="button" className="light" onClick={()=>{setError('');setModal(register?'login':'register')}}>{register?'Already registered? Sign in':'Create an account'}</button>
 {health?.mode==='demo'&&!register&&<p>Demo · user@example.com, owner@example.com or admin@example.com<br/>Password · QuickDine!26</p>}
 </form></dialog>}
 </>
}
type Shared={busy:boolean,revision:number,user:any,run:(fn:()=>Promise<any>)=>Promise<void>}
type DetailProps=Shared & {slug:string,date:string,setDate:(d:string)=>void,guests:number,party:(n:number)=>void,setModal:(s:string)=>void,setResult:(b:any)=>void,setError:(s:string)=>void}
function Detail({slug,date,setDate,guests,party,user,setModal,setResult,run,busy,setError,revision}:DetailProps){
 const [failed,fail]=state(false),[loading,load]=state(false),[reload,recheck]=state(0)
 const [r,restaurant]=state<any>(),[slots,setSlots]=state<{time:string,availableSeats:number}[]>([]),[time,pick]=state('')
 effect(()=>{
   let live=true
   api('restaurants/'+slug).then(v=>{if(live)restaurant(v)}).catch(e=>{if(live){fail(true);setError(e.message)}})
   return ()=>{live=false}
 },[slug])
 effect(()=>{
   let live=true
   setSlots([]);load(!!date)
   if(date)api('restaurants/'+slug+'/availability?date='+date).then(v=>{if(live){setSlots(v);pick(t=>v.some((s:any)=>s.time===t&&s.availableSeats>=guests)?t:'')}}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)load(false)})
   return ()=>{live=false}
 },[date,revision,reload])
 if(failed)return <p>Restaurant unavailable. <a href="#home">Explore other restaurants</a></p>
 if(!r)return <p>Finding restaurant… <a href="#home">Back to explore</a></p>
 function book(e:React.FormEvent<HTMLFormElement>){
   e.preventDefault()
   if(!user)return setModal('login')
   const details=Object.fromEntries(new FormData(e.currentTarget))
   run(async()=>{
      try{setResult(await api('bookings','POST',{...details,restaurantId:r._id,date,time,guests}))}catch(e){recheck(n=>n+1);throw e}
      go('confirmed')
   })
 }
 return <><a href="#home">← Explore restaurants</a><section className="split">
 <div><img className="cover" src={r.image||'/restaurant_8.png'} alt={r.name}/><small>{r.cuisine} · {r.priceRange} · {r.reviewCount?'★ '+r.rating+' ('+r.reviewCount+' reviews)':'New'}</small><h1>{r.name}</h1><b>{r.address} · {r.location}</b><p>{r.description}</p><p>Chef {r.chef} · {(r.tags||[]).join(' · ')}</p></div>
 <form className="box" onSubmit={book}><h2>Reserve a table</h2><div className="row"><Field label="Date" type="date" min={today()} value={date} onChange={e=>{pick('');setDate(e.target.value)}} required/><Field label="Guests" type="number" min="1" max={r.totalSeats} value={guests||''} onChange={e=>{party(+e.target.value);pick('')}} required/></div>
 <div className="slotTitle">Time (IST) · seats left <button type="button" className="link" disabled={loading||!date} onClick={()=>recheck(n=>n+1)}>Refresh</button></div>
 {loading?<span role="status">Checking seats…</span>:date&&slots.length>0&&!slots.some(s=>s.availableSeats>=guests)&&<p>No time fits this party. Choose another date or fewer guests.</p>}<div className="chips">{slots.map(s=><button key={s.time} aria-pressed={time===s.time} type="button" className={time===s.time?'':'light'} disabled={s.availableSeats<guests||!s.availableSeats} onClick={()=>pick(s.time)}>{s.time} · {s.availableSeats}</button>)}</div>
 <Field label="Occasion (optional)" name="occasion" placeholder="Birthday, anniversary…"/><Field label="Special requests" name="specialRequests" maxLength={500} placeholder="Dietary needs, seating…"/>
 <button disabled={busy||loading||!slots.some(s=>s.time===time&&s.availableSeats>=guests)||!time||!!user&&user.role!=='user'}>{!user?'Sign in to book':user.role!=='user'?'Diner account required':time?'Confirm reservation · '+time:'Choose a time'}</button></form></section></>
}
function ChangeBooking({booking:b,run,busy,close}:{booking:any,close:()=>void}&Pick<Shared,'run'|'busy'>){
 const [date,setDate]=state<string>(b.date.slice(0,10)),[guests,party]=state<number>(b.guests)
 const [time,pick]=state<string>(b.time),[slots,setSlots]=state<any[]>([]),[message,setMessage]=state(''),[revision,reload]=state(0)
 effect(()=>{
    let live=true
    setSlots([]);setMessage('Checking seats…')
    if(date)api('restaurants/'+b.restaurant.slug+'/availability?date='+date).then(rows=>{
      if(!live)return
      setSlots(rows.map((s:any)=>({...s,left:s.availableSeats+(date===b.date.slice(0,10)&&s.time===b.time?b.guests:0)})))
      setMessage('')
    }).catch(e=>{if(live)setMessage(e.message)})
    return ()=>{live=false}
 },[date,revision])
 function submit(e:React.FormEvent){
    e.preventDefault()
    run(async()=>{
      try{await api('bookings/'+b._id+'/reschedule','PUT',{date,time,guests});close()}
      catch(e){reload(n=>n+1);throw e}
    })
 }
 return <form className="change" onSubmit={submit}>
 <h3>Change reservation</h3>
 <p>Your current seats stay reserved until you save. Counts include your seats.</p>
 <div className="row"><Field label="New date" type="date" min={today()} value={date} required onChange={e=>{setDate(e.target.value);pick('')}}/>
 <Field label="Party size" type="number" min="1" max={b.restaurant.totalSeats} value={guests||''} required onChange={e=>party(+e.target.value)}/></div>
 <p aria-live="polite">{date?message||'Time (IST) · available seats':'Choose a date'}</p>
 <div className="chips">{slots.map(s=><button key={s.time} type="button" aria-pressed={s.time===time} disabled={s.left<guests} className={s.time===time?'':'light'} onClick={()=>pick(s.time)}>{s.time} · {s.left}</button>)}</div>
 <div className="chips"><button disabled={busy||!slots.some(s=>s.time===time&&s.left>=guests)}>Save changes</button>
 <button type="button" className="light" disabled={busy} onClick={close}>Keep original</button></div></form>
}
function Dashboard({user,revision,run,busy}:Shared){
 const [changing,change]=state(''),[pending,onlyPending]=state(false),[search,find]=state('')
 const [data,set]=state<any>(),[err,error]=state(''),[edit,show]=state(false),[filter,select]=state('all')
 const owner=user.role==='owner',admin=user.role==='admin'
 effect(()=>{
   let live=true
   const load=admin?Promise.all([api('admin/stats'),api('admin/restaurants')]):owner?Promise.all([api('owner/restaurant'),api('owner/bookings')]):api('bookings/my')
   load.then(d=>{if(live){set(d);error('')}}).catch(e=>{if(live)error(e.message)})
   return ()=>{live=false}
 },[revision])
 if(err)return <p>{err} <button onClick={()=>location.reload()}>Reload dashboard</button></p>
 if(!data)return <p>Loading dashboard…</p>
 const r=data[0], bookings:any[]=admin?r.latestBookings:owner?data[1]:data.bookings
 const visible=bookings.filter(b=>(filter==='all'||filter===b.status)&&[b.bookingId,b.user?.name,b.restaurant?.name,b.date.slice(0,10)].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
 function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    const body=new FormData(e.currentTarget)
    run(async()=>{await api('owner/restaurant',r?'PUT':'POST',body);show(false)})
 }
 function update(b:any,status:string){
    if(status==='cancelled'&&!confirm('Cancel '+b.bookingId+'?'))return
    run(()=>api(owner?'owner/bookings/'+b._id+'/status':'bookings/'+b._id+'/cancel','PUT',{status}))
 }
 return <>
 <small>{user.name} / {user.role}</small><h1>{admin?'Admin panel':owner?'Owner studio':'My bookings'}</h1>
 {admin&&<>
 <div className="chips">{[r.users.totalUsers+' diners',r.users.totalOwners+' owners',r.restaurants.total+' restaurants',r.bookings.total+' bookings'].map(s=><b key={s}>{s}</b>)}</div>
 <div className="row"><h2>Restaurant approvals</h2><button aria-pressed={pending} className={pending?'':'light'} onClick={()=>onlyPending(!pending)}>Pending only ({data[1].filter((x:any)=>x.status==='pending').length})</button></div>{data[1].filter((x:any)=>!pending||x.status==='pending').map((x:any)=><section className="line" key={x._id}><img src={x.image||'/restaurant_8.png'} alt=""/><div><h3>{x.name}</h3><p>{x.owner.email} · {x.address} · {x.cuisine} · {x.totalSeats} seats</p><details><summary>View details</summary>{x.description} · Chef {x.chef} · {x.priceRange} · {x.availableSlots.join(', ')}</details></div><b>{x.status}</b>
 {['approved','rejected'].filter(s=>s!==x.status).map(status=><button key={status} className={status==='approved'?'':'light'} disabled={busy} onClick={()=>run(()=>api('admin/restaurants/'+x._id+'/approve','PUT',{status}))}>{status==='approved'?'Approve':'Reject'}</button>)}</section>)}</>}
 {owner&&<>
 {r&&<section className="line"><img loading="lazy" src={r.image||'/restaurant_8.png'} alt=""/><div><h3>{r.name}</h3><p>{r.totalSeats} seats per slot · {r.location}</p></div><b>{r.status}</b><button onClick={()=>show(!edit)}>{edit?'Close':'Edit profile'}</button></section>}
 {(!r||edit)&&<form className="box" onSubmit={submit}><h2>{r?'Edit restaurant':'List your restaurant'}</h2>
 <div className="grid">{Object.entries({name:'Restaurant name',chef:'Chef',cuisine:'Cuisine',address:'Street address',location:'City / area',tags:'Tags, comma separated',availableSlots:'Time slots (HH:MM, IST)'}).map(([k,label])=><Field key={k} label={label} name={k} defaultValue={r?.[k]?.toString()??(k==='availableSlots'?'18:00,19:00,20:00':'')} required={k!=='tags'}/>)}
 <Field label="Seats per slot" type="number" name="totalSeats" min="1" max="500" required defaultValue={r?.totalSeats??20}/>
 <label>Price range<select name="priceRange" defaultValue={r?.priceRange||'$$'}>{money.map(m=><option key={m}>{m}</option>)}</select></label></div>
 <Field label="Description" name="description" defaultValue={r?.description} required/><Field label="Photo · PNG or JPEG up to 5 MB" type="file" name="image" accept="image/png,image/jpeg"/>
 <p>Submitting hides the listing until an admin approves it. Existing bookings stay accessible.</p><button disabled={busy}>Submit for approval</button></form>}</>}
 <div className="row"><h2>{admin?'Latest bookings':owner?'Guest reservations':'Reservation history'}</h2><input aria-label="Find reservation" placeholder="Reference, name or date" value={search} onChange={e=>find(e.target.value)}/><select aria-label="Filter status"  value={filter} onChange={e=>select(e.target.value)}>{['all','confirmed','completed','cancelled'].map(s=><option key={s}>{s}</option>)}</select></div>
 {!visible.length&&<p>No matching reservations.</p>}
 {visible.map(b=>{
 const future=b.date.slice(0,10)+'T'+b.time>new Date(Date.now()+19800000).toISOString().slice(0,16)
 return <section className="line" key={b._id}><div><small>{b.bookingId}</small><h3>{owner?b.user.name:b.restaurant?.name}</h3><p>{b.date.slice(0,10)} · {b.time} IST · {b.guests} guests · {b.occasion} {b.specialRequests}</p>{(admin||owner)&&<p>{b.user.email} {b.user.phone}</p>}</div><b className={b.status}>{b.status}</b>
 {!admin&&!owner&&future&&b.status==='confirmed'&&b.restaurant?.status==='approved'&&changing!==b._id&&<button disabled={busy} onClick={()=>change(b._id)}>Reschedule</button>}
 {!admin&&b.status==='confirmed'&&(future||owner)&&<button disabled={busy} className="light" onClick={()=>update(b,future?'cancelled':'completed')}>{future?'Cancel':'Mark completed'}</button>}
 {!owner&&!admin&&b.restaurant?.status==='approved'&&changing!==b._id&&<button onClick={()=>go('table/'+b.restaurant.slug)}>Book again</button>}
 {changing===b._id&&b.status==='confirmed'&&<ChangeBooking booking={b} run={run} busy={busy} close={()=>change('')}/>}</section>})}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)

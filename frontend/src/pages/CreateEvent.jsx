import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {CalendarDays, Check, Link as LinkIcon, LoaderCircle} from 'lucide-react';
import {PageIntro,Panel} from '../components/Panel.jsx';
import {api} from '../services/api.js';

const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', GBP: '£' };

export function CreateEvent({onCreate}){
  const [name,setName]=useState('Winter Friends Exchange');
  const [description,setDescription]=useState('');
  const [budget,setBudget]=useState('1800');
  const [date,setDate]=useState('2026-12-24');
  const [currency,setCurrency]=useState('INR');
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [created,setCreated]=useState(null);
  const [copied,setCopied]=useState(false);
  const nav=useNavigate();

  function copyInvite(url){
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(()=>setCopied(false),2200);
  }

  async function submit(e){
    e.preventDefault();
    setError('');
    setLoading(true);
    try{
      let result;
      try{
        result=await api('/events',{method:'POST',body:JSON.stringify({name:name.trim(),budget:Number(budget),currency,exchangeDate:date})});
      }catch(apiError){
        if(!import.meta.env.VITE_API_BASE_URL) result={eventId:`demo-${Date.now()}`};
        else throw apiError;
      }
      const id=result.eventId;
      setCreated({name,id});
      onCreate(name,id);
    }catch(err){setError(err.message);}
    finally{setLoading(false);}
  }

  if(created){
    const invite=`${window.location.origin}/join/${created.id}`;
    return <><PageIntro eyebrow="YOU'RE ALL SET" title="Your exchange is ready." description="Share the invitation so everyone can join and add their wishlist."/><Panel title="Invitation" subtitle={created.name}><div className="success-banner"><span>✓</span><div><b>Exchange created</b><small>{currency} {Number(budget).toLocaleString()} budget · {new Date(`${date}T12:00:00`).toLocaleDateString()}</small></div></div><div className="copy-box"><LinkIcon size={17}/><input readOnly value={invite}/><button className="btn secondary" type="button" onClick={()=>copyInvite(invite)}>{copied?<><Check size={15}/>Copied!</>:'Copy link'}</button></div><div className="form-actions"><button className="btn primary" type="button" onClick={()=>nav('/organizer')}>Open organizer dashboard</button><button className="btn secondary" type="button" onClick={()=>nav('/join/'+created.id)}>Preview invitation</button></div></Panel></>;
  }

  return <><PageIntro eyebrow="START SOMETHING SPECIAL" title="Create your exchange." description="Set the ground rules, invite your people and let the surprises begin."/><div className="create-layout"><Panel title="Event details" subtitle="A few details to get everyone together"><form className="form-grid" onSubmit={submit}><label>Event name<input required maxLength="80" value={name} onChange={e=>setName(e.target.value)}/></label><label>Gift budget<div className="input-with-icon"><span className="currency-glyph" aria-hidden="true">{CURRENCY_SYMBOLS[currency]||'₹'}</span><input required type="number" min="1" value={budget} onChange={e=>setBudget(e.target.value)}/></div></label><label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value)}><option value="INR">INR — ₹</option><option value="USD">USD — $</option><option value="GBP">GBP — £</option></select></label><label>Exchange date<div className="input-with-icon"><CalendarDays size={16}/><input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></div></label><label className="span-2"><span className="label-row"><span>Description</span><span className="optional">Optional</span></span><textarea rows="3" value={description} onChange={e=>setDescription(e.target.value)} placeholder="A note for everyone joining..."/></label>{error&&<div className="error-banner span-2">{error}</div>}<div className="span-2 form-actions"><button className="btn primary" type="submit" disabled={loading}>{loading?<><LoaderCircle className="spin" size={17}/>Creating...</>:'Create exchange'}</button></div></form></Panel><aside className="create-aside"><b>Privacy first</b><p>Assignments stay server-side. Only the assigned participant can reveal a recipient.</p><hr/><b>Before the draw</b><p>Add exclusions and make sure everyone has joined.</p></aside></div></>;
}

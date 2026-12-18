import {useState} from 'react';
import {PageIntro,Panel} from '../components/Panel.jsx';
import {api} from '../services/api.js';
export function Restrictions({eventId=''}) {
  const [pairs,setPairs]=useState([{giver:'Alex Morgan',recipient:'Priya Shah',giverId:'',recipientId:''},{giver:'Jamie Roy',recipient:'Sam Kapoor',giverId:'',recipientId:''}]);
  const [saved,setSaved]=useState(false);
  async function save(){
    setSaved(false);
    try{
      if(import.meta.env.VITE_API_BASE_URL&&eventId){
        const exclusions=pairs.filter(p=>p.giverId&&p.recipientId).map(p=>({giverId:p.giverId,recipientId:p.recipientId}));
        await api(`/events/${eventId}/restrictions`,{method:'POST',body:JSON.stringify({eventId,exclusions})});
      }
      setSaved(true);
    }catch(err){alert(err.message);}
  }
  return <><PageIntro eyebrow="FAIR FOR EVERYONE" title="Set pairing exclusions." description="Keep certain people from drawing each other, while preserving a fair and valid draw."/><div className="restrictions-layout"><div><Panel title="Restricted pairings" subtitle="Directed exclusions"><p className="muted">Alex to Priya means Alex cannot draw Priya. Add the reverse separately if both directions should be blocked.</p>{pairs.map((p,i)=><div className="wishlist-item" key={i}><span className="lock">↔</span><div><b>{p.giver}</b><small>cannot draw</small><b>{p.recipient}</b></div><button onClick={()=>setPairs(pairs.filter((_,j)=>j!==i))}>Remove</button></div>)}</Panel></div><aside><Panel title="Draw safety" subtitle="Before you start"><div className="notice"><b>Historical pairings</b><p>The matching engine avoids repeated giver-recipient pairings when a valid draw exists.</p></div><button className="btn primary full" type="button" onClick={save}>{saved?'Exclusions saved':'Save exclusions'}</button></Panel></aside></div></>;
}

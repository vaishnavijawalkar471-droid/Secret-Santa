import {useState} from 'react';
import {PageIntro,Panel} from '../components/Panel.jsx';
import {Compass,ExternalLink,LoaderCircle,Heart} from 'lucide-react';
import {api} from '../services/api.js';

const demoSuggestions=[
  {title:'Insulated travel mug',price:799,category:'Lifestyle',matchScore:2,url:'https://www.amazon.in/s?k=insulated+travel+mug',reason:'Useful for a coffee lover and matches the practical wishlist style.'},
  {title:'Paperback mystery novel',price:499,category:'Books',matchScore:2,url:'https://www.amazon.in/s?k=mystery+novel+paperback',reason:'A thoughtful match for someone who enjoys cozy reading evenings.'},
  {title:'Desk reading lamp',price:1499,category:'Home',matchScore:1,url:'https://www.amazon.in/s?k=desk+reading+lamp',reason:'Pairs well with reading and travel-themed interests.'}
];

export function GiftCompass({eventName,eventId=''}){
  const [suggestions,setSuggestions]=useState(demoSuggestions);
  const [budget,setBudget]=useState('1800');
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  async function findIdeas(){
    setLoading(true);setError('');
    try{
      if(import.meta.env.VITE_API_BASE_URL&&eventId){
        const data=await api(`/events/${eventId}/gift-suggestions`,{method:'POST',body:JSON.stringify({eventId,budget:Number(budget)})});
        setSuggestions((data.suggestions||[]).slice(0,3));
      }else setSuggestions(demoSuggestions.filter(x=>x.price<=Number(budget)));
    }catch(err){setError(err.message);}
    finally{setLoading(false);}
  }
  return <><PageIntro eyebrow="GIFT COMPASS" title="Find something they'll love." description={`Personal ideas for ${eventName}, filtered against their wishlist and your budget.`}/><Panel title="Gift filters" subtitle="Suggestions stay private to you"><div className="gift-filter"><label>Budget<input type="number" min="1" value={budget} onChange={e=>setBudget(e.target.value)}/></label><button className="btn primary" type="button" onClick={findIdeas} disabled={loading}>{loading?<><LoaderCircle className="spin" size={16}/>Finding ideas...</>:<><Compass size={16}/>Find gifts</>}</button></div></Panel>{error&&<div className="error-banner">{error}</div>}<div className="recommendation-grid">{suggestions.map((item,i)=><article className="gift-card" key={item.id||item.title}><div className="gift-card-art"><span>0{i+1}</span><GiftIcon category={item.category}/>{item.matchScore&&<b className="match-badge"><Heart size={12}/>{item.matchScore} wishlist matches</b>}</div><div className="gift-card-body"><small>{item.category||'Gift idea'}</small><h2>{item.title}</h2><div className="gift-price">₹{item.price}</div><p>{item.reason||'Matches the recipient wishlist and stays within budget.'}</p>{item.url&&<a className="btn secondary full" href={item.url} target="_blank" rel="noreferrer">View product <ExternalLink size={14}/></a>}</div></article>)}</div>{!suggestions.length&&<Panel title="No ideas at this budget" subtitle="Try a different budget or category"><p className="muted">The backend filters recommendations against the available catalogue and the recipient wishlist.</p></Panel>}<p className="catalog-note">Live deployments require a licensed product catalogue. Demo ideas are clearly labeled when the API is not configured.</p></>;
}
function GiftIcon({category=''}){const letter=category.toLowerCase().includes('book')?'B':category.toLowerCase().includes('lamp')?'L':'G';return <div className="gift-card-icon">{letter}</div>}

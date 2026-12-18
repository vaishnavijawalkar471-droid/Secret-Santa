import { useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { Gift, Snowflake, Users, LayoutDashboard, Heart, Shuffle, PackageCheck } from 'lucide-react';
import { Landing } from './pages/Landing.jsx';
import { Organizer } from './pages/Organizer.jsx';
import { Participant } from './pages/Participant.jsx';
import { CreateEvent } from './pages/CreateEvent.jsx';
import { Wishlist } from './pages/Wishlist.jsx';
import { Restrictions } from './pages/Restrictions.jsx';
import { Reveal } from './pages/Reveal.jsx';
import { GiftTracking } from './pages/GiftTracking.jsx';
const links = [['/organizer','Organizer',LayoutDashboard],['/participant','Participant',Users],['/create','Create event',Gift],['/wishlist','Wishlist',Heart],['/restrictions','Exclusions',Shuffle],['/reveal','My draw',Snowflake],['/tracking','Gift tracking',PackageCheck]];
export default function App(){ const [eventName,setEventName]=useState('Winter Friends Exchange'); return <div className="app-shell"><header className="topbar"><Link to="/" className="brand"><span className="brand-icon"><Gift size={20}/></span> secret santa<span className="brand-light">, sorted</span></Link><nav>{links.slice(0,3).map(([to,label])=><Link key={to} to={to}>{label}</Link>)}</nav><span className="event-pill">{eventName}</span></header><main><Routes><Route path="/" element={<Landing/>}/><Route path="/organizer" element={<Organizer eventName={eventName}/>}/><Route path="/participant" element={<Participant/>}/><Route path="/create" element={<CreateEvent onCreate={setEventName}/>}/><Route path="/wishlist" element={<Wishlist/>}/><Route path="/restrictions" element={<Restrictions/>}/><Route path="/reveal" element={<Reveal/>}/><Route path="/tracking" element={<GiftTracking/>}/></Routes></main><footer>Made for long-distance friends · Private by design</footer></div> }

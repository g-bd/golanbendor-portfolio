'use client';

import { useState } from 'react';
import { FileStack, ScanLine, Workflow, ListChecks, ChartColumn } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import frames from '@/data/jerusalemPreview.json';

const copy = {
 en: {
   title:'From survey forms to a planning report', manual:'Manual', ai:'AI assisted',
   steps:['Collect','Extract','Organize','Validate','Report'],
   byHand:['Open each field sheet.','Copy counts into a table.','Group records by station and hour.','Check totals against the originals.','Build the charts and write the summary.'],
   assisted:['Index the source files.','Read counts and retain source references.','Match station names and standardize times.','Flag discrepancies for human review.','Draft charts and a report for approval.'],
   compare:'Compare morning and evening', journey:'Illustrative commute', legs:['Walk to the stop','Ride the proposed Pink Line','Walk to work'], corridor:'Corridor simulation'
 },
 he: {
   title:'מטופסי הסקר לדוח תכנון', manual:'ידני', ai:'בסיוע AI',
   steps:['איסוף','חילוץ','ארגון','בקרה','דיווח'],
   byHand:['פותחים כל טופס שטח.','מעתיקים את הספירות לטבלה.','מקבצים לפי תחנה ושעה.','משווים את הסכומים לטפסי המקור.','מכינים תרשימים וכותבים סיכום.'],
   assisted:['יוצרים אינדקס של קובצי המקור.','מחלצים ספירות ושומרים הפניה למקור.','מתאימים שמות תחנות ומאחדים שעות.','מסמנים חריגות לבדיקה אנושית.','מכינים טיוטת דוח ותרשימים לאישור.'],
   compare:'השוואת בוקר וערב', journey:'דוגמה לנסיעה לעבודה', legs:['הליכה לתחנה','נסיעה בקו הוורוד המוצע','הליכה לעבודה'], corridor:'הדמיית המסדרון'
 }
};

export function Pipeline(){
 const t=copy[useLanguage().language];
 const [ai,setAI]=useState(true);
 return <div className="pipeline reveal">
   <div className="cine-row"><h3>{t.title}</h3><div className="switcher">
   {[t.manual,t.ai].map((name,i)=><button key={name} aria-pressed={ai===Boolean(i)} onClick={()=>setAI(Boolean(i))}>{name}</button>)}</div></div>
   <ol key={String(ai)}>{[FileStack,ScanLine,Workflow,ListChecks,ChartColumn].map((Icon,i)=>
     <li key={i} style={{animationDelay:i*110+'ms'}}><Icon size={28} strokeWidth={1.4}/><strong>{t.steps[i]}</strong><p>{(ai?t.assisted:t.byHand)[i]}</p></li>)}</ol>
 </div>
}

export function Compare(){
 const t=copy[useLanguage().language];
 const [split,setSplit]=useState(50);
 return <div className="compare" dir="ltr">
   {[2,0].map(i=><img key={i} loading="lazy" alt="" src={'/'+frames[i].image.replace(/^\//,'')} style={i===0?{clipPath:'inset(0 '+(100-split)+'% 0 0)'}:{}}/>)}
   <div className="divider" style={{left:split+'%'}}/>
   <div className="cine-row">{[0,2].map(i=><span key={i}>{frames[i].time} · {frames[i].entries.toLocaleString('en-US')}</span>)}</div>
   <input aria-label={t.compare} type="range" value={split} onChange={e=>setSplit(+e.target.value)}/>
 </div>
}

export function Journey(){
 const t=copy[useLanguage().language];
 const [step,setStep]=useState(1);
 return <div className="journey"><strong>{t.journey}</strong>
 <p>{t.legs[step]}</p><input aria-label={t.journey} aria-valuetext={t.legs[step]} type="range" max="2" value={step} onChange={e=>setStep(+e.target.value)}/>
 <div className="cine-row">{t.legs.map((leg,i)=><button key={leg} aria-pressed={step===i} onClick={()=>setStep(i)}>0{i+1}</button>)}</div></div>
}

export function Mode({active,toggle,brt}:{active:boolean;toggle:()=>void;brt:boolean}){
 const t=copy[useLanguage().language];
 return <button className="cine-toggle" aria-pressed={active} onClick={toggle}>{brt?(active?t.corridor:t.journey):t.compare} <span aria-hidden>{active?'−':'+'}</span></button>
}

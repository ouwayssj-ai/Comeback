import React from 'react'
import {Globe2,ChevronDown} from 'lucide-react'
import {ui} from './ui'

export function Language({compact=false}){
 const {lang,changeLanguage}=ui()
 return <label className={'languagePicker'+(compact?' compact':'')}>
  <Globe2 size={17} aria-hidden="true"/>
  <span aria-hidden="true">{compact?lang.toUpperCase():lang==='en'?'English':'Français'}</span>
  <ChevronDown size={14} aria-hidden="true"/>
  <select value={lang} aria-label={lang==='en'?'Language':'Langue'} onChange={event=>changeLanguage(event.target.value)}>
   <option value="fr" lang="fr">Français</option><option value="en" lang="en">English</option>
  </select>
 </label>
}

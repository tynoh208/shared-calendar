import { $ } from '../../core/dom.js';
const dialog=$('#alarm-dialog');
function play(){try{const audio=new AudioContext(),gain=audio.createGain();gain.gain.setValueAtTime(.0001,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.16,audio.currentTime+.02);gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.65);const tone=audio.createOscillator();tone.frequency.setValueAtTime(880,audio.currentTime);tone.frequency.setValueAtTime(660,audio.currentTime+.3);tone.connect(gain).connect(audio.destination);tone.start();tone.stop(audio.currentTime+.7);}catch{}}
export function initializeAlarmDialog(){$('#close-alarm').addEventListener('click',()=>dialog.close());}
export function showAlarm(event){$('#alarm-title').textContent=event.title;$('#alarm-time').textContent=new Date(event.start).toLocaleString('ko-KR');$('#alarm-description').textContent=event.description||'설명이 없습니다.';if(dialog.open)dialog.close();dialog.showModal();play();}

// settings saved in the browser (localStorage) and their defaults
import { useState } from 'react';

export const DEFAULTS = {
  greet: true,        // say hello when a known face appears
  remember: true,     // keep recent chats
  cam: true,          // camera on
  mic: true,          // microphone allowed
  faceSource: 'laptop', // camera used for faces: 'laptop' = this computer, 'robot' = the ESP32-CAM
  appMode: 'web',     // 'web' = only the website robot, 'robot' = only the real robot (this decides the four settings below)
  sync: 'web',        // set by appMode: who reacts
  lookAt: 'face',     // where the head looks: 'face' = follows your face, 'mouse' = follows the mouse, 'off'
  bye: true,          // say goodbye when a known person leaves
  idle: true,         // do small fun things when it is quiet
  rate: 1, voice: '',
  voicePlace: 'both', // where Punte talks: 'laptop' | 'robot' | 'both'
  aiWhere: 'auto',    // who answers: 'auto' = Ollama on this computer first, then the server | 'local' = only this computer | 'server' = only the server
  ol: 'http://localhost:11434',   // Ollama on this computer
  localModel: 'llama3.1:8b',      // the model used on this computer
  listenSource: 'laptop', // 'laptop' = the microphone of this computer, 'robot' = the robot's microphone
  mode: 'wake',       // 'wake' | 'push' | 'always'
  wake: 'punte, buddy',
  lang: 'en',         // the language Punte answers and speaks in: en | ko | ja | hi | ne
  inLang: 'en',       // the language you speak (what the microphone listens for)
  voices: {},         // the voice of this computer for each answer language
  wakes: {},          // wake names for the other languages
  away: 2             // minutes away before the same person is greeted again
};

// What each mode fixes: who reacts, which microphone and camera are used, and where Punte talks.
export const MODE_SETTINGS = {
  web: { sync: 'web', listenSource: 'laptop', faceSource: 'laptop', voicePlace: 'laptop' },
  robot: { sync: 'robot', listenSource: 'robot', faceSource: 'robot', voicePlace: 'robot' }
};

// Settings are kept in this browser only (they are not secret).
export function useSettings() {
  const [S, setS] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('punte') || '{}') }; } catch (e) { return { ...DEFAULTS }; }
  });
  const update = patch => setS(prev => {
    const next = { ...prev, ...patch };
    try { localStorage.setItem('punte', JSON.stringify(next)); } catch (e) { /* private window: just do not save */ }
    return next;
  });
  return [{ ...S, ...(MODE_SETTINGS[S.appMode] || MODE_SETTINGS.web) }, update];
}

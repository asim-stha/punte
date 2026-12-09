import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, langOf, wakeFor, speakLang, pickVoice } from '../src/lib/languages.js';
import { wakeSplit, systemPrompt } from '../src/lib/commands.js';

test('wake names in other languages', () => {
  assert.deepEqual(wakeSplit('버디 안녕하세요', ['버디']), { woke: true, rest: '안녕하세요' });
  assert.deepEqual(wakeSplit('バディこんにちは', ['バディ']), { woke: true, rest: 'こんにちは' });
  assert.equal(wakeSplit('बडी, कैसे हो', ['बडी']).rest, 'कैसे हो');
  assert.equal(wakeSplit('안녕하세요', ['버디']).woke, false);
  assert.equal(wakeSplit('a budget plan', ['bud']).woke, false);       // English names still need a whole word
  assert.equal(wakeSplit('Hello Buddy!', ['buddy']).woke, true);
});

test('language settings', () => {
  assert.equal(langOf({}), 'en');
  assert.equal(langOf({ lang: 'xx' }), 'en');
  assert.equal(langOf({ lang: 'ko' }), 'ko');
  assert.equal(wakeFor({ lang: 'en', wake: 'robo' }), 'robo');
  assert.equal(wakeFor({ lang: 'ko', wake: 'robo' }), LANGS.ko.wake);
  assert.equal(wakeFor({ lang: 'ko', wakes: { ko: '로보' } }), '로보');
});

test('which language a sentence is spoken in', () => {
  assert.equal(speakLang('Hello there', 'ko'), 'en');
  assert.equal(speakLang('안녕하세요', 'ko'), 'ko');
  assert.equal(speakLang('안녕하세요', 'en'), 'en');
});

test('choosing a voice', () => {
  const voices = [{ name: 'David', lang: 'en-US' }, { name: 'Heami', lang: 'ko-KR' }, { name: 'Haruka', lang: 'ja_JP' }];
  assert.equal(pickVoice(voices, 'David', 'en').name, 'David');
  assert.equal(pickVoice(voices, 'David', 'ko').name, 'Heami');       // the chosen voice does not speak Korean
  assert.equal(pickVoice(voices, '', 'ja').name, 'Haruka');
  assert.equal(pickVoice(voices, '', 'hi'), null);
});

test('the AI is told the language', () => {
  assert.match(systemPrompt('Sam', [], 'Korean'), /Reply only in Korean/);
  assert.doesNotMatch(systemPrompt('Sam', [], 'English'), /Reply only in/);
  assert.doesNotMatch(systemPrompt('Sam', []), /Reply only in/);
});

import { greeting, farewell, smallTalk, robotCommand, openCommand, idleAction } from '../src/lib/commands.js';
import { PHRASES } from '../src/lib/phrases.js';
import { haveVoice } from '../src/lib/languages.js';

test('only languages with a voice are offered', () => {
  const voices = [{ name: 'David', lang: 'en-US' }, { name: 'Heami', lang: 'ko-KR' }];
  assert.equal(haveVoice(voices, 'en'), true);
  assert.equal(haveVoice(voices, 'ko'), true);
  assert.equal(haveVoice(voices, 'ja'), false);
  assert.equal(LANGS.ne, undefined);
});

test('greetings and goodbyes in each language', () => {
  assert.equal(greeting('민수', 8, 'ko'), '좋은 아침이에요, 민수님!');
  assert.match(greeting('', 23, 'ja'), /夜更かし/);
  assert.match(farewell('Sam', 22, 'hi'), /शुभ रात्रि, Sam/);
  assert.equal(greeting('Sam', 8), 'Good morning, Sam!');                 // English is unchanged
});

test('small talk in each language, English still works', () => {
  assert.equal(smallTalk('고마워', '', 10, 'ko').say, PHRASES.ko.thanks);
  assert.equal(smallTalk('ありがとう', '', 10, 'ja').say, PHRASES.ja.thanks);
  assert.equal(smallTalk('धन्यवाद', '', 10, 'hi').say, PHRASES.hi.thanks);
  assert.equal(smallTalk('안녕하세요', '', 9, 'ko').tag, 'happy');
  assert.match(smallTalk('안녕히 가세요', '', 14, 'ko').say, /안녕히 가세요/);   // goodbye wins over hello
  assert.equal(smallTalk('나 너무 외로워', '', 10, 'ko').say, PHRASES.ko.sad);
  assert.equal(smallTalk('설명해 줘 오늘 날씨', '', 10, 'ko'), null);          // everything else goes to the AI
  assert.equal(smallTalk('thanks', '', 10, 'ko').say, "You're welcome!");
  assert.equal(smallTalk('고마워', '', 10), null);                               // English mode does not know Korean
});

test('robot commands in each language', () => {
  assert.equal(robotCommand('왼쪽으로 돌아', 'ko').cmd, 'r:-45');
  assert.equal(robotCommand('한 바퀴 돌아줘', 'ko').cmd, 'r:360');
  assert.equal(robotCommand('노래 멈춰', 'ko').cmd, 'm:-1');
  assert.match(robotCommand('노래 틀어줘', 'ko').cmd, /^m:\d$/);
  assert.equal(robotCommand('右を向いて', 'ja').cmd, 'r:45');
  assert.equal(robotCommand('बाएं देखो', 'hi').cmd, 'r:-45');
  assert.equal(robotCommand('look left', 'ko').cmd, 'r:-45');               // English words always work
  assert.equal(robotCommand('왼쪽', 'en'), null);
});

test('opening sites in each language', () => {
  assert.equal(openCommand('유튜브 열어줘', 'ko').url, 'https://www.youtube.com');
  assert.match(openCommand('유튜브에서 아이유 노래 틀어줘', 'ko').url, /search_query=/);
  assert.equal(openCommand('유튜브에서 음악 틀어줘', 'ko').say, PHRASES.ko.music);
  assert.match(openCommand('グーグルで猫を検索して', 'ja').url, /google\.com\/search\?q=/);
  assert.equal(openCommand('यूट्यूब खोलो', 'hi').url, 'https://www.youtube.com');
  assert.equal(openCommand('유튜브 열어줘', 'en'), null);
});

test('idle lines in the chosen language', () => {
  assert.ok(PHRASES.ko.idle.includes(idleAction(0, 0, true, 'ko').line));
  assert.equal(idleAction(0, 0, false, 'ko').line, '');
});

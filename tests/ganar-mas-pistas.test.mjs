import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, examQuestions } from '../site/academy/ganar-mas-days.mjs';
import { pistaDia, pistaDecision, pistaExamen } from '../site/academy/ganar-mas-pistas.mjs';
const text = list => list.map(s=>s[1]).join(' ');
test('El mentor distingue las 90 frases y las 30 situaciones de decisión',()=>{
  const guiones = new Set();
  for(const d of DAYS){
    for(const [i,idx] of [0,2,4].entries()){
      const pista = pistaDia(d.n,i);
      const [en,es] = d.phrases[idx];
      assert.ok(!text(pista).includes(es));
      for (const [lang,token] of pista) {
        if(lang==='en') assert.ok(en.toLowerCase().includes(token.toLowerCase().replace(/[.,?]$/,'')) || ['from','fifteen','help you','ing'].includes(token.replace(/[.,?]$/,'')),token+' '+en);
      }
      guiones.add(text(pista));
    }
    guiones.add(text(pistaDecision(d.n)));
    const preguntas=examQuestions(d);
    const hints=preguntas.map((q,i)=>text(pistaExamen(d.n,i,q.q)));
    assert.equal(new Set(hints).size,preguntas.length);
    for(const hint of hints)assert.ok(hint && !/undefined|sin reloj|sin castigo/i.test(hint));
  }
  assert.equal(guiones.size,120);
});

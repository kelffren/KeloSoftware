// Cobertura de todas las ramas del pasaporte y su integración con el historial.
import test from 'node:test';
import assert from 'node:assert/strict';
import { city, suggested, nextStop, turn, play, begin, stamps, choiceOrder } from '../site/lingo/city.mjs';
import { freshState, memoryBlock, recordAnswer } from '../site/lingo/engine.mjs';
import { cityHTML, reviewHTML } from '../site/lingo/render.mjs';
import { COURSE, MEMORY_ROUNDS, checkAnswer } from '../site/lingo/content.mjs';

test('los dos recorridos de seis paradas y la fiesta se pueden terminar sin duplicar premios', () => {
  const state = freshState();
  assert.equal(begin(state, 6), false);
  assert.match(cityHTML(state), /Faltan 6 sellos/);
  for (let i = 0; i < 6; i++) {
    assert.equal(suggested(state), i);
    for (const route of [0,1,1]) {
      begin(state,i);
      const before = state.xp;
      if (!route) {
        assert.ok(play(state, i, 2).wrong);
        assert.equal(state.xp, before);
        const loaded = JSON.parse(JSON.stringify(state));
        begin(loaded,i);
        assert.deepEqual(loaded.trips[i], state.trips[i]);
      }
      play(state,i,0);
      assert.equal(turn(state,i), null);
      play(state,i,route);
      assert.equal(turn(state,i), city[i].routes[route][1]);
      play(state,i,0);
      assert.equal(turn(state,i), city[i].routes[route][2]);
      const result = play(state,i,0);
      assert.equal(result.bonus, route ? 0 : 5);
      assert.equal(result.stars, route ? 3 : 2);
      assert.equal(play(state,i,0), undefined);
      assert.ok(cityHTML(state,i,result).includes(city[i].routes[route][3]));
    }
    assert.equal(state.xp, 50 * (i+1));
    assert.equal(state.routes[i],3);
    assert.equal(nextStop(state,i), i+1);
  }
  for (const bonus of [15,0]) {
    assert.ok(begin(state,6));
    for(let j=0;j<5;j++) play(state,6,0);
    const result = play(state,6,0);
    assert.equal(result.bonus, bonus);
    assert.match(cityHTML(state,6,result), /barrio está de fiesta/);
  }
  assert.equal(state.xp,360);
  assert.deepEqual(stamps(state),Array(7).fill(3));
});

test('al empezar por la cocina se sigue al patio y las posiciones permanecen estables al recargar', () => {
  const s = freshState();
  begin(s,3);
  for(const n of [0,0,0,0]) play(s,3,n);
  assert.equal(nextStop(s,3),4);
  const positions = new Set();
  for (let seed=0; seed<200; seed++) {
    const t = {seed, step: 1, route: 1};
    const order = choiceOrder(t);
    assert.deepEqual(order,choiceOrder({...t}));
    positions.add(order.indexOf(0));
    assert.deepEqual(order.sort(),[0,1,2]);
  }
  assert.equal(positions.size,3);
});

test('18 bloques de memoria cubren 89 palabras, los errores aparecen en repaso', () => {
  const state = freshState();
  let offset=0;
  for (let i=0;i<18;i++) {
    state.memoryOffset=offset;
    const block = memoryBlock(state,89);
    assert.equal(block.offset,offset);
    offset+=block.count;
  }
  assert.equal(offset,89);
  recordAnswer(state,MEMORY_ROUNDS[0],false,{now:new Date(2026,4,2),practice:true});
  assert.match(reviewHTML(state,COURSE,new Date(2026,4,3)), /Empezar repaso \(1\)/);
});

test('variantes naturales de empleo, ortografía y guiones', () => {
  const ex=COURSE.units[3].lessons[0].exercises;
  assert.ok(checkAnswer(ex[6],'part-time'));
  assert.ok(checkAnswer(ex[9],'Is this a full-time job?'));
  assert.ok(!checkAnswer(ex[9],'Is this a part-time job?'));
});

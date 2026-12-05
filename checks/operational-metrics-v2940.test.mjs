import {test} from 'node:test';
import assert from 'node:assert/strict';
import {operationalMetrics} from '../REALTIME/operational-metrics.mjs';
test('disabled produces no output and no window',()=>{let calls=0;const m=operationalMetrics({write:()=>calls++});m.inc('hint_sent');m.connection(1);m.api('api_ok',20);assert.equal(m.flush(),undefined);assert.equal(calls,0);m.stop();});
test('fixed counts and buckets, no dimensions or user-supplied values',()=>{let t=0,lines=[];const m=operationalMetrics({enabled:true,clock:()=>t,write:x=>lines.push(x)});try{
 m.connection(1);m.connection(1);m.admission(1);m.inc('hint_accepted');m.inc('hint_sent');m.inc('fictional-private-token');
 m.api('api_ok',25);m.api('api_denied',26);m.api('api_error',5500);m.api('api_error',NaN);m.api('fictional-private-token',-1);t=60000;
 const d=m.flush();assert.equal(d.active_connections,2);assert.equal(d.admitted_connections,1);assert.equal(d.counters.connected,2);assert.equal(d.counters.admitted,1);assert.equal(d.counters.api_error,2);assert.equal(d.counters.hint_accepted,1);assert.equal(d.counters.hint_sent,1);assert.deepEqual(d.api_latency_bucket_counts,[1,1,0,0,0,0,0,0,1]);assert.equal(d.window_ms,60000);assert.equal(lines[0].includes('fictional-private-token'),false);
 m.connection(-1);m.admission(-1);t=120000;const next=m.flush();assert.equal(next.active_connections,1);assert.equal(next.admitted_connections,0);assert.equal(next.counters.disconnected,1);assert.equal(next.counters.hint_sent,0);assert.equal(next.api_latency_bucket_counts.reduce((a,b)=>a+b,0),0);
 }finally{m.stop();}});
test('logging failure cannot break caller; next window resets',()=>{const m=operationalMetrics({enabled:true,write:()=>{throw Error('local logger unavailable');}});try{m.inc('api_ok');assert.doesNotThrow(()=>m.flush());assert.equal(m.flush().counters.api_ok,0);}finally{m.stop();}});
test('only recognized counters; gauge stays nonnegative',()=>{const m=operationalMetrics({enabled:true,write:()=>{}});try{m.connection(-1);m.admission(-1);m.connection(100);m.inc('__proto__');m.inc('constructor');const d=m.flush();assert.equal(d.active_connections,0);assert.equal(d.admitted_connections,0);assert.equal(Object.keys(d.counters).length,13);}finally{m.stop();}});

import {test} from 'node:test';import assert from 'node:assert/strict';import {fresh,deadline,admission,LEASE_MS} from '../REALTIME/access-lease.mjs';
test('valid for five seconds from start, not receipt',()=>{assert.equal(LEASE_MS,5000);assert.equal(deadline(100,2500),5100);assert.equal(deadline(100,5100),0);assert.equal(deadline(100,5200),0);});
test('expired lease prevents send and receive',()=>{assert(fresh(5100,5099));assert(!fresh(5100,5100));assert(!fresh(0,0));assert(!fresh(NaN,1));});
test('admission requires room, user and generation',()=>{assert(admission({room:'7',user:'2',version:'0'}));for(const x of [{room:'7',user:'2'}, {room:'0',user:'2',version:'1'},{room:'7',user:'2',version:1},{room:'7',user:'2',version:'-1'},null])assert(!admission(x));});

import assert from 'node:assert';
import {analyzeHoldings,tokenVerdict,isSolanaAddress,grade} from './lib.mjs';
assert.ok(isSolanaAddress('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM'));
assert.ok(!isSolanaAddress('not an address'));assert.ok(!isSolanaAddress('0OIl'));
assert.equal(grade(0),'A');assert.equal(grade(99),'E');
const r=analyzeHoldings([{symbol:'sol',amount:2,priceUsd:50},{symbol:'usdc',amount:100,priceUsd:1},
  {symbol:'x',mint:'Abcdef123456',amount:5,priceUsd:null}]);
assert.equal(r.totalUsd,200);assert.equal(r.unpricedCount,1);assert.ok(r.memo.includes('$200.00'));
const empty=analyzeHoldings([]);assert.equal(empty.score,100);assert.equal(empty.grade,'E');
const conc=analyzeHoldings([{symbol:'bonk',amount:100,priceUsd:1}]);assert.ok(conc.score>=40);
const v=tokenVerdict({marketCap:100000000,volume24h:10000000,change24h:2});assert.equal(v.grade,'A');
const v2=tokenVerdict({marketCap:500000,volume24h:1000,change24h:40});assert.ok(v2.score>=60);
console.log('ALL TESTS PASSED');

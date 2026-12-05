// LongTail Guard — deterministic risk engine. No invented numbers:
// every figure is computed from holdings priced by CoinGecko + Solana RPC.
export const STABLES = new Set(['usdc','usdt','usds','usde','dai','pyusd','fdusd']);
export function isSolanaAddress(s){return typeof s==='string'&&/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);}
export function grade(score){return score<20?'A':score<40?'B':score<60?'C':score<80?'D':'E';}
export function analyzeHoldings(holdings){
  // holdings: [{symbol,name,mint,amount,priceUsd|null,source}]
  const priced=holdings.filter(h=>h.priceUsd!=null&&h.amount>0)
    .map(h=>({...h,valueUsd:h.amount*h.priceUsd})).sort((a,b)=>b.valueUsd-a.valueUsd);
  const unpriced=holdings.filter(h=>h.priceUsd==null&&h.amount>0);
  const total=priced.reduce((s,h)=>s+h.valueUsd,0);
  const flags=[];let score=0;
  const top=priced[0];
  const conc=total&&top?top.valueUsd/total*100:0;
  if(conc>=80){score+=40;flags.push({level:'high',text:`Concentration: ${top.symbol.toUpperCase()} is ${conc.toFixed(1)}% of priced value ($${top.valueUsd.toFixed(2)} of $${total.toFixed(2)}). Source: CoinGecko prices x Solana RPC balances.`});}
  else if(conc>=50){score+=25;flags.push({level:'medium',text:`Concentration: ${top.symbol.toUpperCase()} is ${conc.toFixed(1)}% of priced value. Source: CoinGecko prices x Solana RPC balances.`});}
  else if(conc>=30){score+=10;flags.push({level:'low',text:`Largest position ${top.symbol.toUpperCase()} is ${conc.toFixed(1)}% of priced value.`});}
  const stableVal=priced.filter(h=>STABLES.has(h.symbol.toLowerCase())).reduce((s,h)=>s+h.valueUsd,0);
  const stablePct=total?stableVal/total*100:0;
  if(stablePct>=50){score-=10;flags.push({level:'info',text:`Stablecoins are ${stablePct.toFixed(1)}% of priced value — lower market exposure.`});}
  else if(total>0&&stablePct<5){score+=10;flags.push({level:'medium',text:`Stablecoin buffer is only ${stablePct.toFixed(1)}% of priced value.`});}
  const longTail=priced.filter(h=>!STABLES.has(h.symbol.toLowerCase())&&h.symbol.toLowerCase()!=='sol');
  if(longTail.length>=8){score+=15;flags.push({level:'medium',text:`${longTail.length} priced long-tail tokens held — review each thesis.`});}
  else if(longTail.length>=4){score+=7;flags.push({level:'low',text:`${longTail.length} priced long-tail tokens held.`});}
  if(unpriced.length){score+=Math.min(30,unpriced.length*6);
    flags.push({level:unpriced.length>=5?'high':'medium',text:`${unpriced.length} token(s) have no CoinGecko price (untracked/illiquid): ${unpriced.slice(0,6).map(h=>h.mint.slice(0,6)+'…').join(', ')}. Their value is excluded, not estimated.`});}
  if(!priced.length){score=100;flags.push({level:'high',text:'No priced holdings found. Nothing was estimated.'});}
  score=Math.max(0,Math.min(100,Math.round(score)));
  const memo=priced.length
    ?`Wallet holds $${total.toFixed(2)} in priced assets across ${priced.length} position(s). Largest: ${top.symbol.toUpperCase()} at ${conc.toFixed(1)}%. Stablecoins: ${stablePct.toFixed(1)}%. Long-tail tokens: ${longTail.length}. Unpriced tokens: ${unpriced.length} (excluded from totals). Risk grade ${grade(score)} (score ${score}/100). Every figure above is computed from CoinGecko prices and Solana RPC balances — no estimates.`
    :'No priced holdings could be verified from CoinGecko + Solana RPC. No figures were estimated.';
  return {totalUsd:+total.toFixed(2),priced,unpricedCount:unpriced.length,concentrationPct:+conc.toFixed(1),stablePct:+stablePct.toFixed(1),longTailCount:longTail.length,score,grade:grade(score),flags,memo};
}
export function tokenVerdict(m){ // m: {priceUsd,marketCap,volume24h,change24h,change7d}
  const flags=[];let score=0;
  const liq=m.marketCap>0?m.volume24h/m.marketCap:0;
  if(liq<0.01){score+=35;flags.push({level:'high',text:`Thin trading: 24h volume is ${(liq*100).toFixed(2)}% of market cap (CoinGecko).`});}
  else if(liq<0.05){score+=18;flags.push({level:'medium',text:`Modest trading: 24h volume is ${(liq*100).toFixed(2)}% of market cap (CoinGecko).`});}
  else flags.push({level:'info',text:`Active trading: 24h volume is ${(liq*100).toFixed(2)}% of market cap (CoinGecko).`});
  if(Math.abs(m.change24h)>=30){score+=25;flags.push({level:'high',text:`24h move ${m.change24h.toFixed(1)}% (CoinGecko) — high volatility.`});}
  else if(Math.abs(m.change24h)>=15){score+=12;flags.push({level:'medium',text:`24h move ${m.change24h.toFixed(1)}% (CoinGecko).`});}
  if(m.marketCap>0&&m.marketCap<1000000){score+=20;flags.push({level:'medium',text:`Micro-cap: market cap $${Math.round(m.marketCap).toLocaleString('en-US')} (CoinGecko).`});}
  score=Math.max(0,Math.min(100,score));
  return {score,grade:grade(score),liquidityRatio:+liq.toFixed(4),flags};
}

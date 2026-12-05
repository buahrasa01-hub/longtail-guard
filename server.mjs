import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {analyzeHoldings,tokenVerdict,isSolanaAddress} from './lib.mjs';
const PORT=process.env.PORT||3000;
const RPC=process.env.SOLANA_RPC||'https://api.mainnet-beta.solana.com';
const CG=process.env.COINGECKO_API_KEY?'https://pro-api.coingecko.com/api/v3':'https://api.coingecko.com/api/v3';
const cgHeaders=process.env.COINGECKO_API_KEY?{'x-cg-pro-api-key':process.env.COINGECKO_API_KEY}
  :process.env.COINGECKO_DEMO_KEY?{'x-cg-demo-api-key':process.env.COINGECKO_DEMO_KEY}:{};
const KNOWN=new Set(['EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v','Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB','So11111111111111111111111111111111111111112','JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN','DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263','mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So','J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn','7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs']);
const cache=new Map();
async function getJson(url,opts={}){const c=cache.get(url);if(c&&Date.now()-c.t<60000)return c.v;
  const r=await fetch(url,{...opts,signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw new Error('upstream '+r.status);const v=await r.json();cache.set(url,{t:Date.now(),v});return v;}
async function rpc(method,params){const r=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(25000)});
  const j=await r.json();if(j.error)throw new Error('rpc '+j.error.message);return j.result;}
async function cg(path){return getJson(CG+path,{headers:cgHeaders});}
async function walletReport(address){
  const [bal,tokens,solPrice]=await Promise.all([
    rpc('getBalance',[address]),
    rpc('getTokenAccountsByOwner',[address,{programId:'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'},{encoding:'jsonParsed'}]),
    cg('/simple/price?ids=solana&vs_currencies=usd')]);
  const holdings=[{symbol:'sol',name:'Solana',mint:'native',amount:bal.value/1e9,priceUsd:solPrice.solana.usd}];
  const accts=tokens.value.map(a=>a.account.data.parsed.info)
    .filter(i=>i.tokenAmount.uiAmount>0)
    .sort((a,b)=>(KNOWN.has(b.mint)-KNOWN.has(a.mint))||b.tokenAmount.uiAmount-a.tokenAmount.uiAmount).slice(0,25);
  for(let k=0;k<accts.length;k+=5){const batch=await Promise.all(accts.slice(k,k+5).map(async i=>{
    let h={symbol:'unknown',name:'Unknown token',mint:i.mint,amount:i.tokenAmount.uiAmount,priceUsd:null};
    try{const c=await cg('/coins/solana/contract/'+i.mint);
      h={...h,symbol:c.symbol,name:c.name,priceUsd:c.market_data?.current_price?.usd??null};}catch{}
    return h;}));holdings.push(...batch);}
  return {address,solBalance:bal.value/1e9,tokenAccounts:tokens.value.length,
    ...analyzeHoldings(holdings),attribution:'Data by CoinGecko · Balances via Solana RPC',generatedAt:new Date().toISOString()};
}
async function tokenReport(mint){
  const [info,supply]=await Promise.all([rpc('getAccountInfo',[mint,{encoding:'jsonParsed'}]),
    rpc('getTokenSupply',[mint]).catch(()=>null)]);
  let market=null;try{const c=await cg('/coins/solana/contract/'+mint);const md=c.market_data||{};
    market={id:c.id,symbol:c.symbol,name:c.name,priceUsd:md.current_price?.usd??null,
      marketCap:md.market_cap?.usd??0,volume24h:md.total_volume?.usd??0,
      change24h:md.price_change_percentage_24h??0,change7d:md.price_change_percentage_7d??0};}catch{}
  const verdict=market?tokenVerdict(market):null;
  return {mint,onChain:{exists:!!info.value,owner:info.value?.owner??null,
    decimals:supply?.value?.decimals??null,supply:supply?.value?.uiAmountString??null},
    market,verdict,
    memo:market?`${market.name} (${market.symbol.toUpperCase()}) trades at $${market.priceUsd} with market cap $${Math.round(market.marketCap).toLocaleString('en-US')} and 24h volume $${Math.round(market.volume24h).toLocaleString('en-US')} (CoinGecko). Mint account ${info.value?'exists':'not found'} on Solana mainnet. Risk grade ${verdict.grade} (${verdict.score}/100).`
      :'No CoinGecko market data for this mint — treated as untracked, nothing estimated.',
    attribution:'Data by CoinGecko · Mint check via Solana RPC',generatedAt:new Date().toISOString()};
}
const html=fs.readFileSync(path.join(process.cwd(),'public/index.html'));
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x');
  const json=(code,obj)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(obj));};
  try{
    if(u.pathname==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(html);}
    if(u.pathname==='/api/wallet'){const a=u.searchParams.get('address')||'';
      if(!isSolanaAddress(a))return json(400,{error:'Invalid Solana address'});
      return json(200,await walletReport(a));}
    if(u.pathname==='/api/token'){const m=u.searchParams.get('mint')||'';
      if(!isSolanaAddress(m))return json(400,{error:'Invalid Solana mint address'});
      return json(200,await tokenReport(m));}
    if(u.pathname==='/api/health')return json(200,{ok:true,coingecko:process.env.COINGECKO_API_KEY?'pro':process.env.COINGECKO_DEMO_KEY?'demo':'public'});
    json(404,{error:'not found'});
  }catch(e){json(502,{error:String(e.message||e)});}
}).listen(PORT,()=>console.log('LongTail Guard on :'+PORT));

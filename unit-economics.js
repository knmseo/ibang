/* Calculate unit economics from one period of production data. */
'use strict';
function money(value,field){
 if(!/^\d+(?:\.\d{1,6})?$/.test(String(value)))throw Error(field+' must be nonnegative USD with up to six decimal places');
 const micros=Math.round(Number(value)*1e6);
 if(!Number.isSafeInteger(micros))throw Error(field+' is too large');
 return micros;
}
function count(value,field){
 if(!Number.isSafeInteger(value)||value<0)throw Error(field+' must be a nonnegative integer');
 return value;
}
const asDollars=micros=>Number((micros/1e6).toFixed(6));
function report({productionAnalyses,placements,productionAiUsd,otherVariableUsd,plannedAiUsdPerAnalysis}){
 const analyses=count(productionAnalyses,'productionAnalyses');
 if(analyses===0)throw Error('No production analyses in this period');
 if(!Array.isArray(placements))throw Error('placements must be an array');
 let impressions=0,revenue=0;
 for(const placement of placements){
  impressions+=count(placement.paidImpressions,'paidImpressions');
  revenue+=money(placement.publisherNetUsd,'publisherNetUsd');
 }
 const ai=money(productionAiUsd,'productionAiUsd'),other=money(otherVariableUsd,'otherVariableUsd');
 const planned=money(plannedAiUsdPerAnalysis,'plannedAiUsdPerAnalysis');
 return {
  productionAnalyses:analyses,paidImpressions:impressions,publisherNetUsd:asDollars(revenue),
  blendedNetECPM:impressions?asDollars(revenue/impressions*1000):null,
  netAdsPerAnalysisUsd:asDollars(revenue/analyses),
  aiPerAnalysisUsd:asDollars(ai/analyses),
  otherCostPerAnalysisUsd:asDollars(other/analyses),
  actualNetPerAnalysisUsd:asDollars((revenue-ai-other)/analyses),
  breakEvenAiPerAnalysisUsd:asDollars((revenue-other)/analyses),
  projectedNetPerAnalysisUsd:asDollars((revenue-other)/analyses-planned)
 };
}
if(require.main===module){
 try{
  const {readFileSync}=require('node:fs');
  const file=process.argv[2];
  if(!file)throw Error('Usage: node unit-economics.js report.json');
  console.log(JSON.stringify(report(JSON.parse(readFileSync(file,'utf8'))),null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={report};

const fs=require('node:fs'),path=require('node:path');
const {collectNews}=require('../lib/news');
(async()=>{
 const target=path.join(__dirname,'../data/news.json'),previous=JSON.parse(fs.readFileSync(target,'utf8'));
 const manualBBPA=require('../data/bbpa-verified.json');
 const result=await collectNews({previous,manualBBPA:manualBBPA.articles});
 if(!process.argv.includes('--dry-run')){const temporary=target+'.tmp';fs.writeFileSync(temporary,JSON.stringify(result,null,2)+'\n');fs.renameSync(temporary,target);}
 for(const s of result.sourceStatus)console.log(s.name,s.status,s.count,'lastSuccessAt='+s.lastSuccessAt,s.manualVerifiedAt?'manualVerifiedAt='+s.manualVerifiedAt:'',s.error||'');
 if(process.argv.includes('--dry-run'))for(const a of result.articles.filter(a=>a.source==='BBPA'))console.log('BBPA article',a.date,a.url,'live='+a.live);
 const unavailable=result.sourceStatus.filter(s=>s.status!=='ok');
 if(unavailable.length)console.warn('Partial publisher refresh:',unavailable.map(s=>s.name+' ('+s.status+')').join(', '));
 // A temporarily unavailable publisher must not fail the entire refresh when
 // other trusted publishers were updated and the previous snapshot is retained.
 if(result.liveSources.length===0){console.error('No publishers refreshed successfully');process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1;});

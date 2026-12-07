const {collectNews}=require('../lib/news');
const snapshot=require('../data/news.json');
const manualBBPA=require('../data/bbpa-verified.json');
function createHandler(collector=collectNews,previous=snapshot){return async(req,res)=>{
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 try{
  const data=await collector({previous,manualBBPA:manualBBPA.articles});
  res.setHeader('Cache-Control',data.liveSources.length===0?'no-store':data.liveSources.length<data.sources.length?'public, s-maxage=300':'public, s-maxage=3600, stale-while-revalidate=300');
  res.setHeader('X-Content-Type-Options','nosniff');
  return res.status(data.liveSources.length===0&&data.articles.length===0?503:200).json(data);
 }catch(error){console.error('news_collection_failed',error.name);res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Publisher updates temporarily unavailable'});}
};}
module.exports=createHandler();
module.exports.createHandler=createHandler;

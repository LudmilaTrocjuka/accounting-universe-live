'use strict';

// Owner's decisions of 21 and 23 December 2026: the ENTIRE approved AU
// service catalogue is eligible for organic website/LinkedIn/X promotion.
// Do not treat a service term, an informative mention of regulated activity,
// a credential/authorisation, a URL or a hashtag as an out-of-scope offer.
// The gate below detects specific affirmative offers outside the current
// service catalogue or explicit promises of financing/returns. It does not
// re-open confirmed credentials, determine permissions, or approve paid ads.
const auSubject=String.raw`\b(?:we|au(?:\s+finance\s+(?:and|&)\s+advisory)?|our\s+team)\s+(?:(?:can|will)\s+)?`;
const offeredService=String.raw`(?:(?:personalised|personalized|regulated|personal)\s+)?(?:investment\s+(?:advice|brokerage|recommendations?)|portfolio\s+management|(?:credit|loan|mortgage)\s+brok\w*|mortgage\s+advice|debt\s+counselling|(?:business|commercial|consumer|personal)\s+loans?)`;
// Match an offer of the service itself, not a phrase followed by any
// analytical/documentation purpose (including new wording of approved services).
const offerEnd=String.raw`(?:\s+services)?(?=\s*(?:$|[.!?;,:])|\s+(?:for\s+(?:you|clients|businesses|companies|customers)|to\s+(?:you|clients|businesses|companies|customers)|on\s+your\s+behalf|alongside|and\s+guarantee)\b)`;
const explicitOutsideCatalogueOffers=[
 new RegExp(auSubject+String.raw`(?:provide|offer|deliver|give|sell|specialise\s+in)\s+`+offeredService+String.raw`\b`+offerEnd,'i'),
 new RegExp(auSubject+String.raw`(?:arrange|broker)\s+(?:(?:business|commercial|consumer|personal|secured|unsecured)\s+)?(?:investments?|loans?|credit|mortgages?|financ(?:e|ing)|refinancing|funding)\b`+offerEnd,'i'),
 new RegExp(auSubject+String.raw`introduce\s+(?:you|clients|businesses|companies)\s+to\s+(?:specific\s+)?(?:lenders?|investors?)\b`,'i'),
 new RegExp(auSubject+String.raw`negotiat\w*\s+(?:\w+\s+){0,5}(?:lenders?|investors?)\s+on\s+your\s+behalf\b`,'i'),
 new RegExp(auSubject+String.raw`(?:recommend|advise)\s+(?:(?:you\s+to\s+)?(?:buy|sell|invest\s+in|buying|selling|investing\s+in)\s+(?:(?:specific|particular|these|those|the)\s+)?|(?:specific|particular)\s+)(?:shares?|stocks?|securities|funds?|bonds?|investment\s+products?)\b(?:\s+to\s+(?:buy|sell))?`+offerEnd,'i'),
 new RegExp(auSubject+String.raw`guarantee\s+(?:\w+\s+){0,3}(?:returns?|approval|funding|financing|finance|loans?|investment)\b`,'i'),
 /^(?:(?:get|receive|enjoy)\s+)?guaranteed\s+(?:(?:loan|funding|finance|financing)\s+approval|(?:funding|financing|investment)\s+returns?|funding|financing|returns?)\b/i
];

function someText(value, predicate) {
 if (Array.isArray(value)) return value.some(v=>someText(v,predicate));
 if (value && typeof value === 'object') return Object.values(value).some(v=>someText(v,predicate));
 return typeof value === 'string' && predicate(value);
}

function normalise(value) {
 let decoded=value;
 try { decoded=decodeURIComponent(value); } catch { /* preserve invalid encodings */ }
 return decoded.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[’‘]/g,"'").replace(/[\s_\-‐‑–—/]+/g,' ');
}

function hasExplicitOutsideCatalogueOffer(value) {
 return someText(value,text=>{
  const copy=normalise(text);
  // A URL or a hashtag describes a subject, not a commercial offer.
  if (/^(?:https?:\/\/\S+|#\S+)$/i.test(text.trim())) return false;
  return explicitOutsideCatalogueOffers.some(pattern=>pattern.test(copy));
 });
}

// The owner expressly authorised restoration of previously withdrawn AU
// business publications on 23 December. No historical financial-topic
// matcher, date cut-off or removed-topic/URL blacklist remains.
function isEligibleOrganicNews(article, extraText=[]) {
 return !hasExplicitOutsideCatalogueOffer([article.title,article.url,article.summary,extraText]);
}

function isEligibleKnowledgeEntry(entry,excludedPostIds) {
 // Only explicitly still-excluded records (e.g. personal/profile activity)
 // are blocked by identity. The independently withdrawn guide is separate.
 if (entry.posts.some(p=>excludedPostIds.has(p.id))) return false;
 if (typeof entry.guideUrl==='string'&&/\/christmas-cash-flow\.html(?:[?#]|$)/i.test(entry.guideUrl)) return false;
 return !hasExplicitOutsideCatalogueOffer(entry);
}

module.exports={hasExplicitOutsideCatalogueOffer,isEligibleOrganicNews,isEligibleKnowledgeEntry};

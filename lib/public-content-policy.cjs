'use strict';

// The website's editorial scope excludes these services and topics following
// the owner's instruction of 14 December 2026. Apply this to imported material
// as well as current service copy so a later sync does not restore it.
const withdrawnTopics = /\b(?:(?:re)?invest(?:ment|ments|or|ors|ing)|refinanc(?:e|es|ed|ing)|lenders?|lending|funding|financing|borrow(?:ing|ings|ed|er|ers)?|loans?|mortgages?)\b|\b(?:credit[\s-]+brok\w*|credit[\s-]+facilit(?:y|ies)|capital[\s-]+raising|raising[\s-]+capital|financial[\s_-]*planning|(?:access\s+to|affordable|raising|securing)\s+finance|finance[\s-]+providers?|individual[\s-]+savings[\s-]+accounts?|(?:lifetime\s+)?isas?)\b/i;

function hasWithdrawnPublicTopic(value) {
 if (Array.isArray(value)) return value.some(hasWithdrawnPublicTopic);
 if (value && typeof value === 'object') return Object.values(value).some(hasWithdrawnPublicTopic);
 if (typeof value !== 'string') return false;
 // Recording a director's loan account is an accounting service, not an offer
 // to obtain or arrange credit. The surrounding copy is still checked.
 const text = value.replace(/\bdirectors?(?:['’]s|['’])?[\s-]+loan[\s-]+accounts?\b/gi, 'accounting records');
 return withdrawnTopics.test(text);
}

module.exports = { hasWithdrawnPublicTopic };

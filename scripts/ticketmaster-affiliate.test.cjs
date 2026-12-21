const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const sandbox = {window:{}, URL, document:{createElement:()=>({innerHTML:''})}};
for (const p of ['data/ticketmaster-links.js','event-card.js','data/events.js']) vm.runInNewContext(fs.readFileSync(p,'utf8'),sandbox);
const {affiliateUrl,ticketUrl} = sandbox.window.SBFFEventCard;
const events = sandbox.window.SOUTH_BAY_EVENTS;
const example = 'https://www.ticketmaster.com/disney-on-ice-presents-magic-in-tickets/artist/2963989';
assert.equal(affiliateUrl(example),'https://ticketmaster.evyy.net/c/7721109/264167/4272?u=https%3A%2F%2Fwww.ticketmaster.com%2Fdisney-on-ice-presents-magic-in-tickets%2Fartist%2F2963989&partnerpropertyid=8807268');
for (const invalid of ['https://ticketmaster.com.evil.test/event/123','https://www.ticketmaster.com@evil.test/event/123','https://www.ticketmaster.com/','http://ticketmaster.com/event/123','https://ticketmaster.evyy.net/c/7721109/264167/4272','https://www.eventbrite.com/event/123']) assert.equal(affiliateUrl(invalid),'');
const direct = 'https://www.ticketmaster.com/event/1C006531CBD95E7B?x=1&y=2';
assert.equal(new URL(affiliateUrl(direct)).searchParams.get('u'),direct);
const records = sandbox.window.SBFF_TICKETMASTER_LINKS;
assert.equal(new Set(records.map(r=>r.eventId+'|'+r.date)).size,records.length);
assert.equal(new Set(records.map(r=>r.ticket)).size,records.length);
for (const r of records) {
  const event = events.find(e=>e.id===r.eventId);
  // The feed is refreshed and expired events may no longer exist.
  const session = event?.sessions?.find(s=>s.dateValue.slice(0,16)===r.date) || (event?.dateValue.slice(0,16)===r.date ? event : null);
  if (event && session && event.title===r.title && event.url===r.source) {
    assert.equal(ticketUrl(event,session),'https://www.ticketmaster.com/event/'+r.ticket);
    assert.equal(ticketUrl({...event,title:'Other show'},session),'');
  }
}
const wild=events.find(e=>e.id==='editorial-wild-kratts-live-san-jose-2027');
if (wild) {
  assert.notEqual(ticketUrl(wild,wild.sessions[0]),ticketUrl(wild,wild.sessions[1]));
  assert.equal(ticketUrl(wild,{dateValue:'2027-01-24T18:00'}),'');
}
const disney=events.find(e=>e.title==='Disney On Ice presents Jump In!');
if(disney) {
  const unverified=disney.sessions.find(s=>s.dateValue.startsWith('2027-02-28T19:00'));
  if(unverified) assert.equal(ticketUrl(disney,unverified),'');
}
assert.equal(ticketUrl({id:'new',url:direct}),direct);
assert.equal(ticketUrl({id:'new',url:'https://example.com',registrationSource:direct}),direct);
for (const p of ['app.js','collections.js','weekend-picks.js']) assert.match(fs.readFileSync(p,'utf8'),/configureTicketLink\(/);
console.log('Ticketmaster affiliate mapping, URL safety and session tests passed');

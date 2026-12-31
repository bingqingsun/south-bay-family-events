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

/* Exercise disclosure behavior in a minimal DOM, independently of the event feed. */
for (const native of [true, false]) {
  class Element {
    constructor(tag) { this.tag=tag; this.children=[]; this.attributes={}; this.listeners={}; this.style={}; this.hidden=false; this.open=false; }
    append(...items) { for (const item of items) { if (item.parent) item.parent.children.splice(item.parent.children.indexOf(item),1); item.parent=this; this.children.push(item); } }
    before(item) { item.parent=this.parent; this.parent.children.splice(this.parent.children.indexOf(this),0,item); }
    after(item) { item.parent=this.parent; this.parent.children.splice(this.parent.children.indexOf(this)+1,0,item); }
    setAttribute(key,value) {this.attributes[key]=value;}
    getAttribute(key) {return this.attributes[key] || null;}
    addEventListener(name,fn) {this.listeners[name]=fn;}
    matches(selector) {return selector===':popover-open' ? this.open : selector===':focus-visible';}
    getBoundingClientRect() {return {right:300,top:200,bottom:230,width:220,height:60};}
    fire(name,event={}) {this.listeners[name]?.(event);}
  }
  if(native) {
    Element.prototype.showPopover=function(){this.open=true;this.fire('toggle');};
    Element.prototype.hidePopover=function(){this.open=false;this.fire('toggle');};
  }
  let scheduled;
  const context={URL,document:{createElement:tag=>new Element(tag)},window:{
    innerWidth:390,innerHeight:844,clearTimeout:()=>{scheduled=null;},setTimeout:fn=>{scheduled=fn;return 1;}
  }};
  vm.runInNewContext(fs.readFileSync('event-card.js','utf8'),context);
  for(const locale of ['en','zh']) {
    const parent=new Element('div'), source=new Element('a');
    source.setAttribute('href',direct); parent.append(source);
    const root={querySelector:()=>source};
    const api=context.window.SBFFEventCard;
    const event={id:'test',url:direct};
    api.configureTicketLink(root,{event,locale});
    const row=parent.children[0], wrapper=row.children[1], button=wrapper.children[0], panel=wrapper.children[1];
    assert.equal(row.className,'affiliate-ticket-row affiliate-primary');
    assert.equal(source.rel,'noopener sponsored');
    assert.equal(source.href,affiliateUrl(direct));
    assert.match(button.innerHTML,locale==='zh'?/佣金链接.*ⓘ/:/Paid link.*ⓘ/);
    assert.match(panel.textContent,locale==='zh'?/可能获得佣金/:/may earn a commission/);
    assert.equal(button.attributes['aria-expanded'],'false');
    button.fire('pointerenter',{pointerType:'mouse'});
    assert.equal(button.attributes['aria-expanded'],'true');
    button.fire('pointerleave',{pointerType:'mouse'});
    panel.fire('pointerenter');
    assert.equal(scheduled,null);
    panel.fire('pointerleave',{pointerType:'mouse'});
    scheduled();
    assert.equal(button.attributes['aria-expanded'],'false');
    button.fire('click',{preventDefault(){}});
    assert.equal(button.attributes['aria-expanded'],'true');
    button.fire('click',{preventDefault(){}});
    assert.equal(button.attributes['aria-expanded'],'false');
    button.fire('focus');
    assert.equal(button.attributes['aria-expanded'],'true');
    button.fire('keydown',{key:'Escape',stopPropagation(){}});
    assert.equal(button.attributes['aria-expanded'],'false');

    const sessionRow=new Element('li'), sessionLink=new Element('a');
    sessionLink.setAttribute('href',direct);sessionLink.textContent='1 pm';sessionRow.append(sessionLink);
    api.configureSessionTicket(root,sessionRow,sessionLink,{event,session:event,locale});
    assert.equal(sessionRow.children[1].className,'affiliate-disclosure');
    assert.equal(sessionLink.rel,'noopener sponsored');
  }
}
assert.match(fs.readFileSync('about.html','utf8'),/id="affiliate-disclosure"/);
console.log('Affiliate disclosure interaction and About page tests passed');

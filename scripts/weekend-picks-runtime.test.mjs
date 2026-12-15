import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context = vm.createContext({
  window: {},
  URL,
  Intl,
  Date,
  console
});

vm.runInContext(fs.readFileSync(new URL('../data/weekend-picks.js', import.meta.url), 'utf8'), context);
vm.runInContext(fs.readFileSync(new URL('../weekend-picks-runtime.js', import.meta.url), 'utf8'), context);
vm.runInContext(fs.readFileSync(new URL('../data/collections.js', import.meta.url), 'utf8'), context);

const runtime = context.window.SBFFWeekendPicksRuntime;
const config = context.window.SBFF_WEEKEND_PICKS;
const events = JSON.parse(fs.readFileSync(new URL('../data/events.json', import.meta.url), 'utf8'));
const weekendCollection = context.window.SBFF_COLLECTIONS.find(item => item.slug === 'weekend-picks');
assert.ok(weekendCollection, 'Homepage Weekend Picks collection entry should exist');
assert.deepEqual(
  Array.from(weekendCollection.selectedEventRefs, ref => ref.id),
  Array.from(config.picks, pick => pick.eventRef.id),
  'Homepage collection must use exactly the same ordered canonical event IDs as Weekend Picks'
);

assert.ok(runtime, 'Weekend Picks runtime should load');
assert.ok(config.picks.length > 0, 'Published Weekend Picks should contain at least one editor-selected activity');

// Resolver contracts are tested against stable fixtures instead of today's
// active event database. The production database intentionally drops expired
// one-off events, so an archived Weekend Picks edition must not become a CI
// failure merely because its historical activities have aged out.
assert.equal(
  runtime.urlsMatch('https://www.example.com/event/?id=123&utm_source=test', 'https://example.com/event?id=123'),
  true
);
assert.equal(runtime.normalizeTitle('13th Annual Fall Bike Fest'), 'fall bike fest');
assert.equal(runtime.normalizeTitle('Great Glass Pumpkin Patch 2026'), 'great glass pumpkin patch');

const resolverFixtures = [
  {
    id: 'new-bike-fest-id',
    legacyIds: ['curated-b7185603c68c065f'],
    title: '13th Annual Fall Bike Fest',
    url: 'https://www.cupertino.gov/bikefest',
    dateValue: `${config.weekendStart}T10:00`,
    endDateValue: `${config.weekendStart}T14:00`
  },
  {
    id: 'url-fallback-id',
    title: 'Black Holes — The Other Side of Infinity',
    url: 'https://daweb2.deanza.edu/events/event.html?id=191545133&utm_source=calendar',
    dateValue: `${config.weekendStart}T19:00`
  },
  {
    id: 'title-fallback-id',
    title: 'Great Glass Pumpkin Patch',
    dateValue: `${config.weekendEnd}T10:00`
  }
];

assert.equal(
  runtime.resolveEvent({ id: 'curated-b7185603c68c065f', title: 'Fall Bike Fest', url: 'https://www.cupertino.gov/bikefest' }, resolverFixtures)?.id,
  'new-bike-fest-id',
  'legacy id should resolve after canonical id changes'
);
assert.equal(
  runtime.resolveEvent({ title: 'Black Holes: The Other Side of Infinity', url: 'https://daweb2.deanza.edu/events/event.html?id=191545133' }, resolverFixtures)?.id,
  'url-fallback-id',
  'official URL should resolve across benign URL differences'
);
assert.equal(
  runtime.resolveEvent({ title: 'Great Glass Pumpkin Patch 2026', aliases: ['Great Glass Pumpkin Patch'] }, resolverFixtures)?.id,
  'title-fallback-id',
  'normalized editorial title should resolve when id and URL are unavailable'
);

for (const fixture of resolverFixtures) {
  assert.equal(
    runtime.eventOverlapsWeekend(fixture, config.weekendStart, config.weekendEnd),
    true,
    `${fixture.title} fixture should overlap ${config.weekendStart}–${config.weekendEnd}`
  );
}

const model = runtime.getWeekendPicksViewModel(events);
const today = runtime.currentPacificDate();
if (config.status !== 'published') {
  assert.equal(model.state, config.status === 'ended' ? 'ended' : 'draft',
    'Retired edition must not display as live on Sunday night');
  assert.equal(model.homepageVisible, false, 'Retired edition must disappear from the homepage');
} else if (today <= config.weekendEnd) {
  // During a live weekend, an already-ended one-off pick may have been pruned
  // from the active canonical database. Current/future picks must still resolve.
  const unresolvedCurrentOrFuture = model.unresolvedPicks.filter(item => {
    const refDate = String(item.eventRef?.dateValue || '').slice(0, 10);
    return !refDate || refDate >= today;
  });
  assert.equal(
    unresolvedCurrentOrFuture.length,
    0,
    `Live current/future Weekend Picks must resolve; unresolved: ${unresolvedCurrentOrFuture.map(item => item.eventRef.title).join(', ')}`
  );
  assert.equal(model.expiredPicks.length, 0, 'Resolved live Weekend Picks must all overlap the configured weekend');
  const expectedCurrentOrFuture = config.picks.filter(pick => String(pick.eventRef?.dateValue || '').slice(0, 10) >= today);
  const resolvedCurrentOrFuture = model.validPicks.filter(pick => String(pick.eventRef?.dateValue || '').slice(0, 10) >= today);
  assert.equal(resolvedCurrentOrFuture.length, expectedCurrentOrFuture.length, 'Every current or future published pick must resolve and overlap the weekend');
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const collectionRuntime = require('../collection-runtime.js');
  const collectionModel = collectionRuntime.buildCollectionViewModel(weekendCollection, events, { now: new Date() });
  assert.deepEqual(
    Array.from(collectionModel.resolvedEvents, event => event.id).sort(),
    Array.from(model.resolvedPicks, pick => pick.event.id).sort(),
    'Homepage collection and Weekend Picks must resolve the same canonical events'
  );
  assert.ok(model.validPicks.length > 0, 'Live Weekend Picks should expose at least one current activity');
  assert.equal(model.state, 'live');
} else {
  // Once the edition is over, current events.json may legitimately prune its
  // expired one-off activities. The archive state must remain deterministic
  // and must not require historical events to stay in the live event database.
  assert.equal(model.state, 'ended');
  assert.equal(model.homepageVisible, false);
  assert.ok(model.resolvedPicks.length <= config.picks.length);
}

console.log(`weekend-picks-runtime tests passed: state=${model.state}, resolved=${model.resolvedPicks.length}/${config.picks.length}`);

// Reproduce a mobile browser retaining an earlier same-week edition. The
// active page must bypass the cache and synchronize homepage + landing data.
const latest = JSON.parse(JSON.stringify(config));
const stale = { ...latest, updatedAt:'2026-12-13T00:00:00Z', picks:latest.picks.slice(0, 2) };
context.window.SBFF_WEEKEND_PICKS = stale;
runtime.syncHomepageCollection(stale);
context.window.location = { href:'https://southbayfamilyfinds.com/zh/weekend-picks/' };
const requests = [];
const fetchFresh = async (url, options) => {
  requests.push({url,options});
  return {ok:true,text:async () => 'window.SBFF_WEEKEND_PICKS = ' + JSON.stringify(latest) + ';\n'};
};
assert.equal(await runtime.refreshEdition('../..',{fetcher:fetchFresh,timestamp:12345}),true);
assert.equal(requests[0].url,'https://southbayfamilyfinds.com/data/weekend-picks.js?_sbff_refresh=12345');
assert.equal(requests[0].options.cache,'no-store');
assert.equal(context.window.SBFF_WEEKEND_PICKS.picks.length,latest.picks.length);
assert.deepEqual(Array.from(context.window.SBFF_COLLECTIONS.find(c=>c.slug==='weekend-picks').selectedEventRefs, ref=>ref.id),latest.picks.map(p=>p.eventRef.id));
assert.equal(await runtime.refreshEdition('../..',{fetcher:fetchFresh,timestamp:12346}),false,'Unchanged editions must not trigger a rerender');
const oldResponse = async () => ({ok:true,text:async ()=>'window.SBFF_WEEKEND_PICKS = '+JSON.stringify(stale)+';'});
assert.equal(await runtime.refreshEdition('../..',{fetcher:oldResponse,timestamp:12347}),false,'Reject older intermediary response');
assert.equal(context.window.SBFF_WEEKEND_PICKS.updatedAt,latest.updatedAt);
await assert.rejects(()=>runtime.refreshEdition('../..',{fetcher:async()=>({ok:true,text:async()=>'<html>error</html>'}),timestamp:12348}),/Invalid Weekend Picks/);
assert.equal(context.window.SBFF_WEEKEND_PICKS.picks.length,latest.picks.length,'Preserve last known good data on invalid response');
assert.throws(()=>runtime.parseEditionScript('window.SBFF_WEEKEND_PICKS = '+JSON.stringify({...latest,picks:[latest.picks[0],latest.picks[0]]})+';'),/Duplicate Weekend Picks/);
console.log('Weekend Picks cache refresh and same-week consistency tests passed');

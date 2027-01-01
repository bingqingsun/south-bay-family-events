import assert from 'node:assert/strict';
import {parseEbparksCalendar} from './lib/ebparks-calendar.mjs';
const body='<a href="https://apm.activecommunities.com/ebparks/Activity_Search/61199"><span>Drop-in Program</span><strong>Poppy Seed Balls</strong><span>Saturday, Jan. 2, 2027, 11:00 AM , Fremont</span></a>'+
'<a href="https://apm.activecommunities.com/ebparks/Activity_Search/61258">Drop-in Program Old Fashioned Butter Makin&#39; Saturday, Jan. 2, 2027, 11:30 AM , Fremont</a>'+
'<a href="https://apm.activecommunities.com/ebparks/Activity_Search/61450">Drop-in Program Corn Mosaics Saturday, Jan. 2, 2027, 1:30 PM , Fremont</a>'+
'<a href="https://bad.example/events/1">Drop-in Program Bad Saturday, Jan. 2, 2027, 11:00 AM , Fremont</a>'+
'<a href="https://apm.activecommunities.com/ebparks/Activity_Search/7">Drop-in Program Wrong park Saturday, Jan. 2, 2027, 11:00 AM , Oakland</a>';
const rows=parseEbparksCalendar(body,'https://www.ebparks.org/calendar?park=499');
assert.equal(rows.length,3);
assert.equal(rows[0].title,'Poppy Seed Balls');
assert.equal(rows[1].title,"Old Fashioned Butter Makin'");
assert.equal(rows[2].dateValue,'2027-01-02T13:30');
assert.equal(rows[0].registrationStatus,'not-required');
console.log('EB Parks calendar fixtures passed');

import test from 'node:test';
import assert from 'node:assert/strict';
import {staffAuthorizePacket,staffDateMatchesYear} from '../shared/staff-workflow.mjs';
const input={payer:'HMSA',planId:'hmsa-select-choice',year:2026,serviceId:'total-knee',benefit:'Medical',setting:'ASC'};
test('authorization packet labels default context and uses entered planned date',()=>{
 assert.equal(staffDateMatchesYear('2026-02-30',2026),false);
 assert.equal(staffDateMatchesYear('2027-01-01',2026),false);
 assert.match(staffAuthorizePacket({...input,serviceDate:'2026-12-01',serviceDateSource:'entered'}),/PLANNED SERVICE DATE: 2026-12-01/);
 assert.ok(staffAuthorizePacket({...input,serviceDate:'2026-12-01',serviceDateSource:'default'}).includes('[DATE NOT SELECTED — policy context used 2026-12-01]'));
 assert.throws(()=>staffAuthorizePacket({...input,serviceDate:'2027-01-01',serviceDateSource:'entered'}),/chosen coverage year/);
 assert.throws(()=>staffAuthorizePacket({...input,serviceDate:'2026-02-30'}),/valid planned service date/);
});

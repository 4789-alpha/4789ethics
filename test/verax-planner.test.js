const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../verax/planner-core.js');
test('planner preserves editable tasks and environment through JSON round trip',()=>{
 const s=C.empty();s.track=[{lat:46.8,lng:7.5},{lat:46.801,lng:7.5}];s.waypoints=[{...C.templates[0],lat:46.8,lng:7.5,title:'Eigener Titel',solution:'Eigene Lösung'}];s.conditions.weather='Regen';
 const result=C.normalize(JSON.parse(JSON.stringify(s)));
 assert.equal(result.waypoints[0].title,'Eigener Titel');assert.equal(result.waypoints[0].solution,'Eigene Lösung');assert.equal(result.conditions.weather,'Regen');assert.ok(C.distance(result.track)>110&&C.distance(result.track)<112);
});
test('old Limen files remain readable and unsafe coordinates are rejected',()=>{
 const s=C.normalize({track:[{lat:46,lng:7}],waypoints:[{lat:46,lon:7,story:'Frühere Aufgabe'}]});assert.equal(s.waypoints[0].task,'Frühere Aufgabe');
 assert.throws(()=>C.normalize({track:[{lat:91,lng:7}],waypoints:[]}));assert.throws(()=>C.normalize({track:[{lat:'abc',lng:7}],waypoints:[]}));
});
test('GPX escapes user text and separates task positions from route track',()=>{
 const s=C.empty();s.name='A & B';s.track=[{lat:46,lng:7}];s.waypoints=[{lat:46.1,lng:7.1,title:'<Aufgabe>',task:'"x" & y'}];const g=C.gpx(s);assert.match(g,/A &amp; B/);assert.match(g,/&lt;Aufgabe&gt;/);assert.match(g,/<wpt lat="46.1"/);assert.match(g,/<trkpt lat="46"/);
});

test('three named examples export and round-trip as clearly schematic drafts',()=>{
 const metadata=C.exampleMetadata();
 assert.deepEqual(metadata.map(e=>e.name),['Waldspuren','Team-Parcours','Der Plan ändert sich']);
 assert.deepEqual(metadata.map(e=>e.minutes),[9,10,15]);
 for(const meta of metadata){
  const route=C.exampleRoute(meta.id);
  assert.notStrictEqual(route.track,C.exampleRoute(meta.id).track);
  assert.ok(route.track.length>=4);
  assert.deepEqual(route.waypoints.map(w=>w.title),meta.titles);
  assert.ok(route.waypoints.every(w=>w.task&&w.solution&&C.categories.includes(w.category)));
  assert.equal(new Set(route.waypoints.map(w=>w.id)).size,meta.titles.length);
  assert.equal(C.normalize(JSON.parse(JSON.stringify(route))).schematic,true);
  assert.equal(C.gpx(route).match(/<wpt /g).length,meta.titles.length);
 }
 assert.equal(C.normalize({track:[],waypoints:[]}).schematic,false);
});

test('example placement follows segments, skips duplicate vertices, and preserves the source route',()=>{
 const track=[{lat:46.81,lng:7.50},{lat:46.81,lng:7.50},{lat:46.81,lng:7.51},{lat:46.83,lng:7.51}];
 const before=JSON.stringify(track);
 const points=C.exampleWaypoints('team',track);
 assert.equal(JSON.stringify(track),before);
 assert.equal(points.length,4);
 assert.ok(points.every(w=>Number.isFinite(w.lat)&&Number.isFinite(w.lng)));
 assert.ok(points.every(w=>Math.abs(w.lat-46.81)<1e-9 || Math.abs(w.lng-7.51)<1e-9));
 assert.ok(points[0].lng>7.50&&points[0].lng<7.51);
 assert.ok(points[3].lat>46.81&&points[3].lat<46.83);
 assert.throws(()=>C.exampleWaypoints('team',track.slice(0,2)),/unterschiedliche/);
 assert.throws(()=>C.exampleRoute('unbekannt'),/gibt es nicht/);
});

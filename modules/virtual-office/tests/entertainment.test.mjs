import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveDownload, archivePlayable, archiveSearchUrl, radioStations, safeHttps, youtubeEmbed, youtubeId } from '../src/keloEntertainment/media.js';

test('only https links without secrets are accepted', () => {
  assert.equal(safeHttps('http://example.com/a.mp4'), null);
  assert.equal(safeHttps('https://user:pass@archive.org/a.mp4'), null);
  assert.equal(safeHttps('https://archive.org/download/lost_world/lost_world_512kb.mp4'), 'https://archive.org/download/lost_world/lost_world_512kb.mp4');
});

test('youtube accepts an official link and nothing else', () => {
  assert.equal(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://evil.example/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(youtubeEmbed('dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1');
  assert.equal(youtubeEmbed('../etc'), null);
});

test('archive playback prefers the smaller public mp4 and stays on archive.org', () => {
  const file = archivePlayable([
    { name: 'lost_world.mp4', size: '424986300', format: 'h.264' },
    { name: 'lost_world_512kb.mp4', size: '296892995', format: '512Kb MPEG4' },
    { name: 'notes.txt', size: '10', format: 'text' },
  ]);
  assert.equal(file.name, 'lost_world_512kb.mp4');
  assert.equal(archiveDownload('lost_world', file.name), 'https://archive.org/download/lost_world/lost_world_512kb.mp4');
  assert.equal(archiveDownload('../lost_world', 'a.mp4'), null);
  assert.match(decodeURIComponent(archiveSearchUrl('lost "world')), /year:\[1915 TO 1930\]/);
});

test('radio keeps only https stations', () => {
  const stations = radioStations([
    { stationuuid: 'a', name: 'HTTPS FM', url_resolved: 'https://ice.example/stream', country: 'Spain', codec: 'MP3' },
    { stationuuid: 'b', name: 'Clear FM', url_resolved: 'http://example.com/stream', country: 'Spain', codec: 'MP3' },
  ]);
  assert.deepEqual(stations.map(station => station.name), ['HTTPS FM']);
});

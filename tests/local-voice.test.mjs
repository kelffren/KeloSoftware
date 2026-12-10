
import test from 'node:test'; import assert from 'node:assert/strict';
import {shouldSegmentPure,EnergyVAD} from '../site/shared/engines/local-voice/providers/vad-energy.mjs';
import {classifyDevice,configForTier} from '../site/shared/engines/local-voice/device/device-intelligence.mjs';
import {needsTranslation,dedupeKey} from '../site/shared/engines/local-voice/providers/translation.mjs';
import {InterventionSequencer} from '../site/shared/engines/local-voice/pipeline.mjs';
import {CircularBuffer} from '../site/shared/engines/local-voice/providers/capture.mjs';
import fs from 'node:fs';
test('VAD segmenta tras pausa 300-700ms con habla suficiente',()=>{assert.equal(shouldSegmentPure({inSpeech:true,silenceMs:500,speechMs:800,pauseMs:500,minSpeechMs:300}),true); assert.equal(shouldSegmentPure({inSpeech:true,silenceMs:100,speechMs:800,pauseMs:500,minSpeechMs:300}),false); assert.equal(shouldSegmentPure({inSpeech:false,silenceMs:900,speechMs:800,pauseMs:500,minSpeechMs:300}),false)});
test('VAD silencio no es palabra',()=>{const v=new EnergyVAD({}); const r=v.push(new Float32Array(1600)); assert.equal(r.isSpeech,false); assert.equal(r.shouldSegment,false)});
test('device classification',()=>{assert.equal(classifyDevice({webgpu:true,cores:8,simd:true,storageMB:2000}),'PERFORMANCE'); assert.equal(classifyDevice({webgpu:false,cores:2,simd:false,storageMB:10}),'ECO'); assert.equal(classifyDevice({companionAvailable:true}),'COMPANION'); assert.ok(configForTier('ECO'))});
test('no traducir si origen==destino + dedupe',()=>{assert.equal(needsTranslation('es','es'),false); assert.equal(needsTranslation('es','en'),true); assert.equal(dedupeKey(' Hola ','es','en'),dedupeKey('hola','es','en'))});
test('secuencia y cancelación de obsoletos',()=>{const s=new InterventionSequencer(); const a=s.issue(); const b=s.issue(); assert.equal(s.isCurrent(b),true); assert.equal(s.cancelObsolete(a),true); assert.equal(s.cancelObsolete(b),false)});
test('buffer circular limitado con backpressure',()=>{const c=new CircularBuffer(2); c.push(1);c.push(2);c.push(3); assert.equal(c.size,2); assert.equal(c.dropped,1)});
test('manifest schema + licencias',()=>{const m=JSON.parse(fs.readFileSync(new URL('../site/shared/engines/local-voice/models/manifest.json',import.meta.url))); assert.ok(m.models.length>=5); for(const x of m.models){ for(const k of ['id','url','licenseCode','licenseWeights','languages','runtime','validationStatus']) assert.ok(x[k],x.id+' missing '+k); assert.equal(x.validationStatus,'unverified')}});

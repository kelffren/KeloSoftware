// Ejecutar desde la raíz después de añadir una ficha al catálogo.
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {lessons} from '../site/aprende/kelo-lecciones/catalogo.mjs';
const base='site/aprende';
const original=await readFile(base+'/in-vs-on-en-ingles/index.html','utf8');
const entry=original.match(/<!-- Kelo Lecciones -->([\s\S]*?)<!-- Fin Kelo Lecciones -->/)[1];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const seen=new Set(['kelo-lecciones','mezcla','muted','constructor']);
for(const item of lessons){
 const {slug,lines,options,art}=item;
 if(!/^[a-z0-9-]+$/.test(slug)||seen.has(slug)||lines.length<6||options.length<2)throw Error(slug);
 seen.add(slug);
 await access(base+'/kelo-lecciones/'+art);
 if(!item.intro)throw Error('Explicación pendiente '+slug);
 await access(base+'/kelo-lecciones/audio/'+slug+'-intro.mp3');
 for(const [i,[en,es,word,why]] of lines.entries()){
   if(!options.includes(word)||!en.toLowerCase().split(' ').includes(word)||!es||!why)throw Error(slug+' '+i);
   await access(base+'/kelo-lecciones/audio/'+slug+'-'+i+'.mp3');
 }
}
for(const lesson of [{slug:'kelo-lecciones',title:'Kelo Lecciones',topic:'Practica inglés con escenas y retos cortos.'},...lessons.slice(1)]){
 const dir=base+'/'+lesson.slug, file=dir+'/index.html';
 await mkdir(dir,{recursive:true});
 const old=await readFile(file,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e});
 if(old&&!old.includes('<!-- Generado por scripts/kelo-lecciones.mjs -->'))throw Error('Página existente '+file);
 const title=escape(lesson.title), desc=escape(lesson.tip||lesson.topic);
 const url='https://keloacademy.com/aprende/'+lesson.slug+'/';
 const fallback=lesson.lines?lesson.lines.map(([en,es])=>'<p><strong lang="en">'+escape(en)+'</strong><br>'+escape(es)+'</p>').join('\n'):
 lessons.map(l=>'<p><a href="../'+l.slug+'/">'+escape(l.title)+'</a></p>').join('\n');
 await writeFile(file,`<!doctype html>
<!-- Generado por scripts/kelo-lecciones.mjs -->
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="icon" href="../img/kelffren-avatar.webp">
<title>${title} | KELO Academy</title>
<link rel="canonical" href="${url}">
<meta name="description" content="${desc}">
<meta property="og:title" content="${title} | KELO Academy">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://keloacademy.com/aprende/img/kelffren-imagen-marca-oficial.jpg">
</head><body>${entry.trimEnd().replace('in-vs-on-en-ingles',lesson.slug)}
<article><h1>${title}</h1><p>${desc}</p>${fallback}</article></body></html>
`);
}

// Empaqueta solo las muestras del juego. El reproductor de Academy sigue
// controlando el formato, la mezcla y la respuesta al primer toque de iOS.
const {SFX_FILES}=await import('../site/lingo/sounds.mjs');
const fx={};
for(const cue of ['tap','correct','wrong','finish','select','pop','modalOpen','modalClose','press','release','tokenPlace','tokenRemove']){
  for(const file of SFX_FILES[cue]){
    for(const ext of ['ogg','m4a']){
      const name=file+'.'+ext;
      fx[name]=(await readFile('site/lingo/assets/sfx/'+name)).toString('base64');
    }
  }
}
await writeFile(base+'/kelo-lecciones/madera.mjs','// Generado por scripts/kelo-lecciones.mjs desde el paquete Madera.\nexport default '+JSON.stringify(fx,null,2)+';\n');

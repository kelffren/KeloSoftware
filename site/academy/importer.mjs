// Import only reviewed snapshots supplied by a trusted operator, never execute source code.
// Source identity and exact license notice are retained; unsupported permissions fail closed.
export function adaptMarkdown(markdown, sections) {
  if(typeof markdown!=='string'||markdown.length>250000||!Array.isArray(sections)||!sections.length)throw Error('Importación inválida');
  const wanted=new Set(sections), used=new Set(), blocks=[];
  let selected=false, fenced=false, mermaid=false;
  for(const line of markdown.replace(/\r/g,'').split('\n')){
    if(/^## /.test(line)&&!fenced){
      const title=line.slice(3).trim();selected=wanted.has(title);
      if(selected){used.add(title);blocks.push(line)}continue;
    }
    if(!selected)continue;
    if(/^\s*```/.test(line)){
      if(!fenced){mermaid=/^\s*```mermaid/.test(line);fenced=true;if(!mermaid)blocks.push(line)}
      else{if(!mermaid)blocks.push(line);fenced=false;mermaid=false}
      continue;
    }
    if(mermaid)continue;
    if(fenced){blocks.push(line);continue}
    // Preserve text including attribution; omit external media and navigation.
    if(/^\s*<\/?(?:img|iframe|video|audio|script)\b/i.test(line)||/^\s*!\[/.test(line))continue;
    const safe=line.replace(/!\[[^\n]*?\]\([^\n]*?\)/g,'').replace(/\[([^\]\n]+)\]\([^\)\n]+\)/g,'$1').replace(/https?:\/\/[^\s)>\]]+/g,'[referencia externa omitida]');
    blocks.push(safe);
  }
  if(used.size!==wanted.size||fenced)throw Error('Sección ausente o bloque incompleto; revisar manualmente');
  return blocks.join('\n').trim();
}
export function importReviewedLesson({markdown,sections,meta,source}){
  if(source?.license!=='MIT'||!source.licenseNotice?.includes('Permission is hereby granted')||!source.reviewed||!source.blob)throw Error('Revisión/licencia necesaria');
  return {...meta,body:adaptMarkdown(markdown,sections),source:{...source}};
}

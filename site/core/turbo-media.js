// Opt-in utility: compress ordinary photos only, preserve original on failure.
function photoBudget() {
  const connection = globalThis.navigator?.connection;
  return connection?.saveData || ['slow-2g','2g','3g'].includes(connection?.effectiveType)
    ? {maxEdge:1024,quality:.72} : {maxEdge:1600,quality:.82};
}
export async function preparePhoto(file,{maxEdge,quality} = photoBudget()){if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<150000)return file;let bitmap;try{bitmap=await createImageBitmap(file);const scale=Math.min(1,(maxEdge??1600)/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');if(!ctx)return file;ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality??.82));if(!blob||blob.size>=file.size||blob.type!=='image/webp')return file;return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:blob.type,lastModified:file.lastModified})}catch{return file}finally{bitmap?.close()}}

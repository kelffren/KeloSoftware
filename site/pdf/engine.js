// Lazy, reusable local PDF operations. No file bytes sent to a server here.
let dependency;
async function lib(){return dependency??=import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm').catch(e=>{dependency=null;throw e})}
export async function openPdf(bytes){const {PDFDocument}=await lib();return PDFDocument.load(bytes)}
export async function createPdf(){const {PDFDocument}=await lib();const d=await PDFDocument.create();d.addPage();return d}
export async function addText(d,index,text,x,y,size=18){const {StandardFonts,rgb}=await lib();const p=d.getPage(index);const font=await d.embedFont(StandardFonts.Helvetica);p.drawText(text,{x,y,size,font,color:rgb(0.1,0.1,0.1)})}
export async function insertImage(d,index,file,x,y,width=150){const image=await(file.type==='image/png'?d.embedPng(await file.arrayBuffer()):d.embedJpg(await file.arrayBuffer()));d.getPage(index).drawImage(image,{x,y,width,height:width*image.height/image.width})}
export async function rotatePage(d,index){const {degrees}=await lib();const p=d.getPage(index);p.setRotation(degrees((p.getRotation().angle+90)%360))}
export async function mergePdf(d,bytes){const other=await openPdf(bytes);for(const p of await d.copyPages(other,other.getPageIndices()))d.addPage(p)}
export function removePage(d,index){if(d.getPageCount()<2)throw Error('Debe quedar una página');d.removePage(index)}
export async function movePage(d,index,direction){const next=index+direction;if(next<0||next>=d.getPageCount())return index;const page=d.getPage(index);d.removePage(index);d.insertPage(next,page);return next}
export async function exportPdf(d){return d.save()}

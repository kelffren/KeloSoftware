// Caller supplies authorized HTML; no arbitrary URL fetching.
export async function extractData({html,selector}){if(typeof html!=='string'||html.length>2000000||typeof selector!=='string'||selector.length>500)throw new Error('Invalid input');const {load}=await import('cheerio');const $=load(html);return $(selector).slice(0,1000).map((_,el)=>$(el).text().trim()).get();}

export function createDirectory({loadMembers}){
 let revision=0,members=[];
 return {async refresh(){const current=++revision;const rows=await loadMembers();if(current!==revision)return [];members=rows.filter(row=>row.active===true).map(row=>({id:row.user_id,name:row.display_name}));return members.map(row=>({...row}))},list(){return members.map(row=>({...row}))},reset(){revision++;members=[]}};
}

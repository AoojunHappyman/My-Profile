// Only keep portfolio identifiers in this tab. No search strings or tracking requests.
const portfolioVisit = (() => {
  const key = 'ps-explore-v1';
  let recent = [], path = [], visited = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved?.recent)) recent = saved.recent.slice(0,6);
    if (Array.isArray(saved?.path)) path = saved.path.filter(id=>typeof id==='string').slice(-8);
    if (Array.isArray(saved?.visited)) visited = new Set(saved.visited);
  } catch { /* Use memory if browser storage is unavailable. */ }
  function record(id) {
    recent = [id,...recent.filter(item=>item!==id)].slice(0,6);
    try { sessionStorage.setItem(key,JSON.stringify({recent,path,visited:[...visited]})); } catch {}
  }
  function visit(id) {
    if (path.at(-1)!==id) {
      visited.add(id);
      path.push(id);
      if (path.length>8) path.shift();
    }
    record('page:'+id);
  }
  return {visit,record,visited,get recent(){return recent;},get path(){return path;}};
})();

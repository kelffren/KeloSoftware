export function guardedGraph(graph) {
  return (path, token, body) => {
    const target = String(path || '');
    if (/(^|\/)(register|deregister)(\?|$|\/)/.test(target)) throw Error('Operación prohibida sobre el número');
    return graph(target, token, body);
  };
}

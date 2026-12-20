// One local, in-memory database per playground. No user input is sent to a server.
importScripts('vendor/sql.js/sql-wasm.js');
let db;
async function load(rows) {
  const SQL = await initSqlJs({locateFile: path => 'vendor/sql.js/' + path});
  db = new SQL.Database();
  db.run('CREATE TABLE projects (project_name TEXT, category TEXT, team TEXT, tech_stack TEXT)');
  for (const row of rows) db.run('INSERT INTO projects VALUES (?, ?, ?, ?)', row);
  db.run('PRAGMA query_only = ON');
}
self.onmessage = async ({data:{sql, rows}}) => {
  try {
    if (!db) await load(rows);
    const query = sql.trim().replace(/;$/, '');
    if (!/^select\b/i.test(query) || query.includes(';')) throw Error('Run one SELECT statement at a time.');
    const stmt = db.prepare(query);
    try {
      const columns = stmt.getColumnNames();
      const values = [];
      while (stmt.step() && values.length < 100) {
        values.push(stmt.get().map(v => String(v ?? 'NULL').slice(0,500)));
      }
      postMessage({columns, values});
    } finally {
      stmt.free();
    }
  } catch (err) {
    postMessage({error: err.message});
  }
};

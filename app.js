const field = document.querySelector('#question');
const status = document.querySelector('#status');
const ask = document.querySelector('#ask');
let database, generator;
const stop = new Set('a an the is was were do did does of for in to at what who how many and with me tell'.split(' '));

async function retrieve(question) {
  if (!database) {
    const SQL = await initSqlJs({locateFile: file => 'https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/' + file});
    const response = await fetch('./demo.sqlite');
    if (!response.ok) throw Error('Could not open the demo database.');
    database = new SQL.Database(new Uint8Array(await response.arrayBuffer()));
  }
  const words = [...new Set(question.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])]
    .filter(word => word.length > 1 && !stop.has(word))
    .map(word => ({leads:'lead', attended:'students', challenges:'challenge'}[word] || word));
  if (!words.length) return [];
  const scores = words.map(() => 'CASE WHEN instr(lower(passage), ?) > 0 THEN 1 ELSE 0 END');
  const stmt = database.prepare('SELECT source, passage, (' + scores.join(' + ') + ') AS score FROM evidence WHERE score > 0 ORDER BY score DESC, length(passage) ASC LIMIT 4');
  try {
    stmt.bind(words);
    const hits = [];
    while (stmt.step()) hits.push(stmt.getAsObject());
    return hits;
  } finally { stmt.free(); }
}

function addText(parent, tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
  return element;
}
document.querySelectorAll('nav button').forEach(button => button.onclick = () => {
  field.value = button.textContent;
  field.focus();
});
document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const question = field.value.trim();
  if (!question || ask.disabled) return;
  ask.disabled = true;
  status.textContent = 'Searching SQLite…';
  const article = document.createElement('article');
  document.querySelector('#history').prepend(article);
  addText(article, 'strong', question);
  try {
    const hits = await retrieve(question);
    if (!hits.length) {
      addText(article, 'p', 'No matching evidence found. Try a project name or session topic.');
      return;
    }
    const details = document.createElement('details');
    article.append(details);
    addText(details, 'summary', 'Retrieved evidence · ' + hits.length + ' passages');
    const list = addText(details, 'ul', '');
    hits.forEach(hit => addText(list, 'li', hit.source + ' · ' + hit.passage));
    status.textContent = 'Loading the language model in your browser. The first visit downloads the model.';
    const {pipeline, env} = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
    env.allowLocalModels = false;
    env.backends.onnx.wasm.numThreads = 1;
    generator ??= await pipeline('text2text-generation', 'Xenova/flan-t5-small');
    status.textContent = 'Generating an answer from the retrieved evidence…';
    const context = hits.map(hit => hit.passage).join('\n').slice(0, 1700);
    const result = await generator('Answer the question using the context. Context: '+context+'\nQuestion: '+question, {max_new_tokens:64, do_sample:false});
    article.insertBefore(addText(article, 'p', result[0].generated_text), details);
  } catch (error) {
    const details = article.querySelector('details');
    if (details) details.open = true;
    addText(article, 'p', 'Request failed: ' + error.message);
  } finally {
    status.textContent = '';
    ask.disabled = false;
  }
};

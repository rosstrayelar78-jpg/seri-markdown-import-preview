// Standalone extraction of the four-section Markdown parsing workflow.
// No database, seed data, network access, or project deployment configuration.
const sections = ['政策','案例','专题','报告'];
const ordinals = ['一','二','三','四'];
const patterns = [
  /^(?:#{3,6}\s+)?\*\*(\d+)\.\s*([^*]+?)\*\*\s*$/,
  /^(?:#{3,6}\s+)?\*\*案例\s*(\d+)\s*[:：]\s*([^*]+?)\*\*\s*$/,
  /^#{3,6}\s+专题\s*([一二三四五六七八九十零百\d]+)\s*[:：]\s*(.+?)\s*$/,
  /^#{3,6}\s+报告\s*([一二三四五六七八九十零百\d]+)\s*[:：]\s*(.+?)\s*$/,
];
export function parseMarkdown(markdown) {
  const lines = markdown.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const records = [], seen = new Set(), warnings = [];
  let section = -1, current = null, fence = null;
  const flush = () => {
    if (!current) return;
    records.push({...current, body: current.body.join('\n').trim()});
    current = null;
  };
  for (const [i,line] of lines.entries()) {
    const mark = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (mark) {
      if (!fence) fence = mark[1];
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = null;
      if (current) current.body.push(line);
      continue;
    }
    if (fence) { if (current) current.body.push(line); continue; }
    const head = line.match(/^##\s+第([一二三四])部分(?:\s|[:：、：-]|$)/);
    if (head) {
      flush(); section = ordinals.indexOf(head[1]);
      if (seen.has(section)) warnings.push(`第 ${i+1} 行：重复章节 ${sections[section]}`);
      seen.add(section); continue;
    }
    if (/^##\s+/.test(line)) { flush(); section = -1; continue; }
    const entry = patterns[section]?.exec(line);
    if (entry) {
      flush();
      const title = entry[2].replace(/★+/g, '').trim();
      if (!title) { warnings.push(`第 ${i+1} 行：条目标题为空`); continue; }
      current = {type: sections[section], number: entry[1], title, line: i+1, body: []};
    } else if (current) current.body.push(line);
  }
  flush();
  if (fence) warnings.push('文件末尾存在未闭合的代码围栏');
  if (!records.length) throw new Error('未找到有效条目。请检查章节标题和条目格式。');
  const keys = new Set();
  for (const item of records) {
    const k = `${item.type}:${/^\d+$/.test(item.number) ? item.number.replace(/^0+(?=\d)/,'') : item.number}`;
    if (keys.has(k)) warnings.push(`第 ${item.line} 行：重复编号 ${item.type} ${item.number}`);
    keys.add(k);
  }
  return {records, warnings};
}

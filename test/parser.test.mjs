import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseMarkdown } from '../parser.mjs';
const sample = readFileSync(new URL('../examples/synthetic.md',import.meta.url),'utf8');
test('四类条目、中文字段与原文', () => {
  const r=parseMarkdown(sample);
  assert.deepEqual(r.records.map(x=>x.type),['政策','案例','专题','报告']);
  assert.match(r.records[0].body,/example\.com\/policy/);
  assert.equal(r.warnings.length,0);
});
test('支持 BOM、Windows 换行和半角冒号', () => {
  assert.equal(parseMarkdown('\uFEFF'+sample.replaceAll('：',':').replaceAll('\n','\r\n')).records.length,4);
});
test('围栏内伪标题不作为条目', () => {
  const r=parseMarkdown(sample+'\n~~~md\n### 报告二：伪标题\n~~~\n');
  assert.equal(r.records.length,4);
  assert.match(r.records.at(-1).body,/伪标题/);
});
test('其他二级标题结束章节', () => {
  const r=parseMarkdown(sample+'\n## 附记\n不应混入报告正文\n');
  assert.doesNotMatch(r.records.at(-1).body,/不应混入/);
});
test('重复编号保留并告警', () => {
  const r=parseMarkdown('## 第一部分：测试\n**1. A**\n**01. B**\n');
  assert.equal(r.records.length,2);
  assert.match(r.warnings[0],/重复编号/);
});
test('无有效条目不生成空 JSON', () => assert.throws(()=>parseMarkdown('# 空白'),/未找到/));
test('命令行正常输出四条；缺文件返回非零',()=>{
  const run=(...args)=>spawnSync(process.execPath,['cli.mjs',...args],{encoding:'utf8'});
  const ok=run('examples/synthetic.md','--strict');
  assert.equal(ok.status,0,ok.stderr);
  assert.equal(JSON.parse(ok.stdout).records.length,4);
  const bad=run('not-present.md');
  assert.equal(bad.status,1);
  assert.equal(bad.stdout,'');
});

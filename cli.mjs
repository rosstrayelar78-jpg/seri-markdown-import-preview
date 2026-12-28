import { readFile } from 'node:fs/promises';
import { parseMarkdown } from './parser.mjs';
const args = process.argv.slice(2);
const usage = '用法：node cli.mjs <输入.md> [--strict]';
try {
  if (args.length === 1 && ['--help','-h'].includes(args[0])) console.log(usage);
  else {
    const paths = args.filter(a => !a.startsWith('-'));
    const flags = args.filter(a => a.startsWith('-'));
    if (paths.length !== 1 || flags.length > 1 || flags.some(f => f !== '--strict')) throw new Error(usage);
    const result = parseMarkdown(await readFile(paths[0], 'utf8'));
    if (flags.includes('--strict') && result.warnings.length) throw new Error(result.warnings.join('\n'));
    console.log(JSON.stringify(result, null, 2));
  }
} catch(e) {
  console.error(e.message);
  process.exitCode = 1;
}

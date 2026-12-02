#!/usr/bin/env node
// Урок 96: заводит в твоём репозитории пачку сырых issue с меткой inbox из triage/issues.json.
// Нужен gh, вошедший в твой аккаунт (gh auth status). Повторный запуск не создаёт дублей.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const issues = JSON.parse(readFileSync(new URL('../triage/issues.json', import.meta.url), 'utf8'));

gh('label', 'create', 'inbox', '--color', 'ededed', '--description', 'Новый issue, разведка ещё не смотрела', '--force');
const existing = new Set(
  JSON.parse(gh('issue', 'list', '--state', 'all', '--limit', '200', '--json', 'title')).map((issue) => issue.title),
);

for (const { title, body } of issues) {
  if (existing.has(title)) {
    console.log(`уже есть: ${title}`);
    continue;
  }
  const url = gh('issue', 'create', '--title', title, '--body', body, '--label', 'inbox').trim();
  console.log(`${url}  ${title}`);
}

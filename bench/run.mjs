#!/usr/bin/env node
// Микробенчмарк урока 27: каждая модель решает задачи из bench/tasks в отдельной копии
// репозитория, потом скрытая проверка check.ts говорит, решена ли задача.
//   node bench/run.mjs opencode-go/deepseek-v4.1-flash opencode-go/glm-5.3 --reps 2 --tasks 01,02
//   node bench/run.mjs --report
import { spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const TASKS = join(ROOT, 'bench', 'tasks');
const RESULTS = join(ROOT, 'bench', 'results.jsonl');
const TIMEOUT_MS = 15 * 60 * 1000;

const run = (command, args, cwd, input = 'ignore') =>
  spawnSync(command, args, { cwd, encoding: 'utf8', timeout: TIMEOUT_MS, stdio: [input, 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

/** Токены и цена из событий `opencode run --format json`: по строке JSON на событие. */
export const usage = (jsonLines) => {
  const total = { steps: 0, cost: 0, input: 0, output: 0, cache: 0 };
  for (const line of jsonLines.split('\n')) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event.type !== 'step_finish') continue;
    const tokens = event.part?.tokens ?? {};
    total.steps += 1;
    total.cost += event.part?.cost ?? 0;
    total.input += tokens.input ?? 0;
    total.output += (tokens.output ?? 0) + (tokens.reasoning ?? 0);
    total.cache += tokens.cache?.read ?? 0;
  }
  return total;
};

const once = (model, task) => {
  const work = mkdtempSync(join(tmpdir(), 'bench-'));
  rmSync(work, { recursive: true });
  run('git', ['worktree', 'add', '--detach', '--quiet', work, 'HEAD'], ROOT);
  try {
    // Скрытые проверки лежат в bench/: агент не должен их найти, иначе он решает тест, а не задачу.
    rmSync(join(work, 'bench'), { recursive: true, force: true });
    // Копия, а не ссылка: путь за пределами копии opencode считает чужим и в run отклоняет доступ.
    cpSync(join(ROOT, 'node_modules'), join(work, 'node_modules'), { recursive: true, verbatimSymlinks: true });
    const prompt = readFileSync(join(TASKS, task, 'prompt.md'), 'utf8');
    const started = Date.now();
    const agent = run('opencode', ['run', '-m', model, '--format', 'json', prompt], work);
    const seconds = Math.round((Date.now() - started) / 1000);
    copyFileSync(join(TASKS, task, 'check.ts'), join(work, 'tests', 'zz-bench.test.ts'));
    const check = run('npx', ['vitest', 'run', 'tests/zz-bench.test.ts'], work);
    return { model, task, passed: check.status === 0, seconds, exit: agent.status, ...usage(agent.stdout ?? '') };
  } finally {
    run('git', ['worktree', 'remove', '--force', work], ROOT);
  }
};

const money = (value) => `$${value.toFixed(4)}`;

const report = () => {
  if (!existsSync(RESULTS)) return console.log('Прогонов пока нет.');
  const rows = readFileSync(RESULTS, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  const models = [...new Set(rows.map((row) => row.model))];
  console.table(
    models.map((model) => {
      const own = rows.filter((row) => row.model === model);
      const solved = own.filter((row) => row.passed).length;
      const cost = own.reduce((sum, row) => sum + row.cost, 0);
      return {
        модель: model,
        решено: `${solved} / ${own.length}`,
        'вся цена': money(cost),
        'цена решённой': solved === 0 ? 'нет решённых' : money(cost / solved),
        'секунд на прогон': Math.round(own.reduce((sum, row) => sum + row.seconds, 0) / own.length),
      };
    }),
  );
};

const args = process.argv.slice(2);
if (args.includes('--report')) {
  report();
} else {
  const option = (name, fallback) => {
    const at = args.indexOf(name);
    return at === -1 ? fallback : args[at + 1];
  };
  const reps = Number(option('--reps', '1'));
  const only = option('--tasks', '')?.split(',').filter(Boolean) ?? [];
  const models = args.filter((arg, at) => !arg.startsWith('--') && !['--reps', '--tasks'].includes(args[at - 1] ?? ''));
  const tasks = readdirSync(TASKS).filter((task) => only.length === 0 || only.some((prefix) => task.startsWith(prefix)));
  if (models.length === 0 || tasks.length === 0 || !(reps >= 1)) {
    console.error('Укажи модели: node bench/run.mjs opencode-go/deepseek-v4.1-flash [--reps 2] [--tasks 01,02]');
    process.exit(1);
  }
  for (let rep = 1; rep <= reps; rep += 1) {
    for (const model of models) {
      for (const task of tasks) {
        const result = once(model, task);
        appendFileSync(RESULTS, `${JSON.stringify({ ...result, rep })}\n`);
        console.log(`${model} ${task} #${rep}: ${result.passed ? 'решена' : 'не решена'}, ${result.seconds} с, ${money(result.cost)}`);
      }
    }
  }
  report();
}

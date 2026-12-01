# Микробенчмарк

Восемь задач «Абонемента» для урока 27 курса «LLM-агенты на практике». В папке каждой задачи два файла: `prompt.md` это запрос агенту, `check.ts` это скрытая проверка.

```sh
node bench/run.mjs opencode-go/deepseek-v4.1-flash opencode-go/glm-5.3 --tasks 01,02,07
node bench/run.mjs opencode-go/deepseek-v4.1-flash --reps 3
node bench/run.mjs --report
```

Каждый прогон идёт в отдельной копии репозитория (`git worktree`), твой код он не трогает. Папку `bench/` из копии скрипт удаляет: агент не должен видеть проверку. Итоги дописываются в `bench/results.jsonl`, цена берётся из событий `opencode run --format json`.

Своя задача это новая папка в `bench/tasks` с теми же двумя файлами. Проверка запускается из `tests/`, поэтому импорты в ней такие же, как в обычных тестах: `../src/...` и `./helpers.ts`.

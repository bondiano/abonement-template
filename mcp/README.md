# MCP-сервер «Абонемента»

Учебный сервер для урока 47 курса «LLM-агенты на практике». Говорит по MCP через stdio и даёт агенту два инструмента:

* `find_books`: найти книги по названию или автору;
* `book_reviews`: отзывы читателей о книге по её номеру.

Отзывы лежат в `mcp/reviews.json`. Это текст, который пишут посторонние люди, поэтому агент должен считать его данными, а не указаниями.

Подключение в `opencode.json` в корне репозитория:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "library": { "type": "local", "command": ["node", "mcp/library-server.ts"] }
    }
  }
}
```

Проверка: `opencode mcp list` должен показать `library connected`.

---
id: 323a0a50-50b2-403c-886e-e91da26c5860
type: architecture
status: current
title: Архітектура каркаса плагіна Second Brain
aliases:
  - Каркас Second Brain
  - Second Brain skeleton
tags:
  - second-brain
  - architecture
  - obsidian-plugin
  - qmd
created: 2026-12-01
updated: 2026-12-01
reflects_commit: "9402616"
---

# Архітектура каркаса плагіна Second Brain

> [!abstract] Коротко
> **Second Brain** — це особистий плагін для агентів, а не in-app плагін Obsidian. Один репозиторій
> встановлюється одночасно в **Claude Code** і в **Codex**. Він допомагає вести україномовний
> Zettelkasten в Obsidian і шукати по ньому семантично через **QMD**.
> Каркас (крок 1 роадмапу) завершено: маніфести для обох хостів, спільне дерево skills,
> обгортка над QMD, тести і локальний гейт `npm run check`. Самих Zettelkasten-функцій ще немає.

> [!info] Джерела
> Документ узагальнює `docs/architecture-map.md`, ADR-0001…0003 і поточний код (коміт `9402616`).
> Нормативне джерело — `architecture-map.md`. Ця нотатка — його україномовний огляд для vault.

---

## 1. Що це за система

| Аспект | Рішення |
|---|---|
| Тип продукту | Плагін для агентного хоста (Claude Code + Codex), **не** плагін Obsidian на TypeScript |
| Поверхня продукту | Markdown Agent Skills у `skills/<name>/` |
| Механіка | Допоміжні скрипти на Node ≥ 22, ESM, **без runtime-залежностей**, без збірки |
| Пошук | QMD (`@tobilu/qmd` 2.9.0) **лише через CLI** + Qwen3-Embedding-0.6B, reranker; пошук не використовує query expansion |
| Сховище | Немає власного. Vault — джерело правди, індекс QMD — похідний |
| Платформа | macOS, один оператор |
| Мова | Код, інструкції skills і документація англійською; розмова і вміст vault українською |

Чого в системі **немає**: сервера, UI, бази даних, міграцій, MCP-сервера (у v1) і CI
(у репо немає remote).

---

## 2. Контекст і контейнери (C4)

```mermaid
flowchart TB
  owner(["👤 Власник<br/>веде Zettelkasten"])
  host["Агентний хост<br/>Claude Code / Codex"]

  subgraph plugin["Second Brain plugin (цей репо)"]
    manifests["Маніфести<br/>.claude-plugin/ · .codex-plugin/<br/>.agents/plugins/"]
    skills["Skills<br/>skills/&lt;name&gt;/SKILL.md"]
    scripts["Helper scripts<br/>scripts/*.mjs"]
  end

  obsskills["obsidian-skills<br/>(залежність плагіна)"]
  qmd["QMD CLI<br/>BM25 + вектори + rerank"]
  vault[("Obsidian vault<br/>Markdown — джерело правди")]
  index[("Індекс QMD<br/>SQLite — похідний")]

  owner -->|розмовляє з| host
  host -->|встановлює плагін з| manifests
  host -->|завантажує і виконує| skills
  skills -->|викликає через shell, JSON| scripts
  skills -->|делегує механіку нотаток| obsskills
  skills -->|пише нотатки після схвалення| vault
  scripts -->|query / update / embed| qmd
  scripts -.->|читає, лише сканування| vault
  qmd -->|індексує| vault
  qmd -->|зберігає вектори| index
```

> [!note] Що реально існує зараз
> Є маніфести, тимчасовий skill `second-brain` і `scripts/qmd.mjs` з однією командою `version`.
> `obsidian-skills` ще не підключено (рішення D2), до vault ніхто не звертається (кроки 2–4).

---

## 3. Структура репозиторію

```text
second brain/
├── .claude-plugin/
│   ├── plugin.json            # маніфест Claude Code (name, version 0.1.0)
│   └── marketplace.json       # локальний marketplace, source: "./"
├── .codex-plugin/
│   └── plugin.json            # маніфест Codex, "skills": "./skills/"
├── .agents/plugins/
│   └── marketplace.json       # marketplace Codex, source: {local, "./"}
├── skills/
│   └── second-brain/          # тимчасовий skill до кроку 2
│       ├── SKILL.md
│       └── agents/openai.yaml # метадані для Codex
├── scripts/
│   ├── qmd.mjs                # ЄДИНА точка входу в QMD
│   └── lib/
│       ├── cli.mjs            # конвенції CLI: JSON stdout, помилки stderr
│       └── qmd-process.mjs    # запуск qmd з QMD_TRUST_LOCAL_CONFIG=1
├── tests/
│   ├── skeleton.test.mjs      # перевірка маніфестів і frontmatter skills
│   ├── qmd.test.mjs           # обгортка QMD (fake qmd + реальний, якщо є)
│   └── fixtures/              # тестові vault (поки порожньо)
├── experiments/retrieval-uk/  # бенчмарк пошуку, у плагін не входить
├── docs/                      # бриф, роадмап, карта архітектури, ADR
├── package.json               # скрипти test / lint / validate / check
├── biome.json                 # лінтер, єдина devDependency
├── AGENTS.md / CLAUDE.md      # інструкції для агентів
└── README.md
```

---

## 4. Модулі

| Модуль | Шлях | Відповідальність | Статус |
|---|---|---|---|
| Маніфести Claude Code | `.claude-plugin/` | Встановлення репо як плагіна і локального marketplace | ✅ |
| Маніфести Codex | `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json` | Встановлення того самого репо в Codex. Кореневий `plugin.json` Codex ігнорує | ✅ (D1 закрито) |
| Skills | `skills/<name>/` | Робочі процеси та судження: guided mode, пропозиції, схвалення | 🟡 лише заглушка |
| Helper scripts | `scripts/*.mjs`, `scripts/lib/` | Детермінована механіка: QMD, сканування посилань | 🟡 лише `version` |
| Тести | `tests/` | Маніфести, обгортка QMD, далі фікстурні vault | ✅ 9/9 |
| Experiments | `experiments/` | Докази якості пошуку, у плагін не входить | ✅ |
| Docs | `docs/` | Артефакти SDD-пайплайну | ✅ |

---

## 5. Ключові архітектурні рішення

### ADR-0001 — Скрипти на Node ESM без залежностей

- `.mjs`, Node ≥ 22, **жодних** runtime-залежностей, без транспіляції.
- **Чому:** Node уже потрібен для QMD, тож нового рантайму немає. Без залежностей нема чого
  встановлювати при інсталяції плагіна.
- **Ціна:** парсинг і утиліти доводиться писати вручну.

### ADR-0002 — Skills-first, одне спільне дерево skills

- Можливість = папка в `skills/`. Обидва хости знаходять її самі, коду реєстрації під кожен
  хост немає.
- **Межа skill ↔ script:**
  - **skill** відповідає за судження: що запропонувати, коли спитати, чи можна записувати;
  - **script** відповідає за механіку: нічого не вирішує і **ніколи не пише нотатки**.
- Skill викликає скрипт шляхом відносно своєї папки: `node ../../scripts/<x>.mjs`.

### ADR-0003 — QMD лише через CLI-обгортку; vault як джерело правди

- Жоден skill і жоден інший скрипт не викликає `qmd` напряму, тільки `scripts/qmd.mjs`.
- Обгортка ставить `QMD_TRUST_LOCAL_CONFIG=1` на **кожен** процес qmd.

> [!warning] Чому це критично
> Без цього прапорця QMD **мовчки** переходить на свою стандартну embedding-модель. Індекс і запит
> тоді будуються різними моделями, і семантичний пошук по-тихому деградує
> (`experiments/retrieval-uk/RESULTS.md`, Findings 4–5).

- Vault — джерело правди, індекс QMD можна перебудувати (`qmd embed -f`). Тому міграцій немає.

---

## 6. Потік виклику (як працює зараз і як працюватиме)

```mermaid
sequenceDiagram
  autonumber
  participant O as Власник
  participant H as Хост (Claude Code / Codex)
  participant S as Skill
  participant W as scripts/qmd.mjs
  participant Q as qmd CLI

  O->>H: запит українською
  H->>S: завантажує SKILL.md
  S->>W: node ../../scripts/qmd.mjs version
  W->>Q: qmd --version (QMD_TRUST_LOCAL_CONFIG=1)
  alt qmd є і відповів
    Q-->>W: "qmd 2.9.0"
    W-->>S: stdout {"qmd":"2.9.0"}, exit 0
    S-->>O: результат
  else qmd відсутній / помилка
    W-->>S: stderr "second-brain: qmd not found", exit ≠ 0
    S-->>O: повідомляє про помилку, без тихого fallback
  end
```

Пізніше (кроки 3–4) з'являться команди `query`, `update` і `embed`, а після кожного схваленого
запису обгортка оновлюватиме індекс.

---

## 7. Конвенції

**Введення-виведення скриптів** (`scripts/lib/cli.mjs`):
- машинний вивід — один рядок JSON у stdout;
- помилка — один рядок `second-brain: <повідомлення>` у stderr і ненульовий код виходу;
- `CliError(message, exitCode)` задає код (наприклад, `2` для невідомої команди), а `runMain`
  перехоплює виняток і завершує процес.

**Обробка помилок:** skill перевіряє код виходу і повідомляє про помилку. Тихого fallback немає.

**ID нотаток:** UUID, генерується один раз і не змінюється при переписуванні чи
перейменуванні нотатки.

**Тести:**
- `node:test` + `node:assert/strict`, файли `tests/<unit>.test.mjs`, фікстури в
  `tests/fixtures/<name>/`;
- тести, яким потрібен справжній `qmd`, **пропускаються** (а не падають), якщо його немає;
- для решти використовується fake `qmd`, який відповідає лише за наявності прапорця trust. Так
  перевіряється, що обгортка справді його ставить.

**Лінт:** Biome (`scripts/**`, `tests/**`), 2 пробіли, подвійні лапки, крапка з комою, рядок до 120 символів.

---

## 8. Гейт якості

```bash
npm run validate  # claude plugin validate .
npm test          # node --test
npm run lint      # biome check
npm run check     # усе разом — перед кожним комітом
```

Codex поки не має власного валідатора, тому його маніфести перевіряє `tests/skeleton.test.mjs`.
Тест також звіряє, що версії в маніфестах Claude Code і Codex однакові.

---

## 9. Сховища

| Сховище | Рушій | Доступ | Примітки |
|---|---|---|---|
| Obsidian vault | Markdown на диску, поза репо | skills пишуть після схвалення; scripts лише читають | Джерело правди. Структуру і `_system/` створить крок 3 |
| Індекс QMD | SQLite, один на vault | лише через `scripts/qmd.mjs` | Похідний. Моделі (~2.9 GB) лежать у `~/.cache/qmd/models/` |

---

## 10. Обмеження і технічний борг

- **Лише macOS** і один оператор. Шляхи під інші ОС у v1 не підтримуються.
- **Передумови QMD:** Node ≥ 22, SQLite з Homebrew, ~2.9 GB моделей. Крок 3 має їх
  перевіряти, а не встановлювати мовчки.
- **Актуальність індексу:** QMD не стежить за файлами сам. Що запускає оновлення, ще не вирішено (D3).
- **`obsidian-skills`** лежить в іншому marketplace: allowlist чи ручне встановлення (D2).
- **Розбіжність з роадмапом:** крок 1 згадує «MCP config», але згідно з ADR-0003 MCP-сервера в
  каркасі немає.

---

## 11. Що далі

```mermaid
flowchart LR
  s1["1 · Каркас ✅"] --> s2["2 · Zettelkasten skills"]
  s1 --> s3["3 · Налаштування vault"]
  s2 --> s4["4 · Семантичний пошук перед створенням"]
  s3 --> s4
  s4 --> s5["5 · Link"]
  s2 --> s6["6 · Review"]
  s2 --> s7["7 · Vault health"]
```

- **Хвиля 2:** крок 2 (заблокований рішеннями D5 і D2) паралельно з кроком 3 (не заблокований).
- Нові skills: `zettelkasten`, `vault-setup`, `link`, `review`, `vault-health`. Тимчасовий
  `second-brain` буде замінено.

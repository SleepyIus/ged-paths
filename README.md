# GED Pathway

A minimalist GED study app designed for phone use and learning from the basics. It is self-paced and has no required study schedule or notes sections.

Choose Math, Language Arts, Science or Social Studies on the Learn screen. Each subject remembers its own lesson position. Subjects can be studied in any order, and completing one subject's starter lessons does not automatically switch to another. Science and Social Studies currently offer their mapped topics and free classes while their in-app lessons are being authored.

## Use the app

Download `index.html` and open it in a browser, or serve this folder with a static web server. The file contains the app, styles, curriculum and illustrations. External classes and videos need an internet connection.

The first version includes:

- Eight starter lessons covering counting, place value, comparison, the four operations and main ideas.
- 24 practice questions with feedback and 11 original teaching illustrations.
- Highlighting, a draggable reading bar and adjustable lesson text.
- Browser-local progress with backup export/import controls.
- A 41-unit pathway with prerequisites, book references and matched free resources.

Later units are clearly labeled as planned content. The full GED course is not yet authored. Lesson checks do not predict a GED passing score.

## Edit and rebuild

Node.js is required to rebuild; there are no package dependencies to install.

```sh
node --check source/app.js
node --check source/lessons.js
node --check source/subjects.js
node build.mjs
node checks.mjs
node subject-checks.mjs
```

The build writes identical standalone files to `index.html` and `dist/index.html`.

- `source/index.html`: app shell and reading tools.
- `source/styles.css`: responsive layout.
- `source/app.js`: lesson flow, practice, progress and annotations.
- `source/lessons.js`: authored starter lessons.
- `source/subjects.js`: subject choice, independent bookmarks and legacy-progress migration.
- `data/curriculum.json`: portable curriculum and resource map.
- `validation.json`: completed browser checks and verification limits.

To preview through a local server:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Content and resources

Book alignment uses *Kaplan GED Test Prep 2022–2023* by Caren Van Slyke. References use PDF viewer pages. The book itself is not included. Starter teaching, examples and illustrations are original.

Resources include official GED guidance, USAHello, Light & Salt Learning, Essential Education and labvfff’s community index. Video candidates include The Organic Chemistry Tutor, Get Sum Math and Test Prep Champions. Candidate titles and creators were verified; full instructional review remains pending.

## Progress and privacy

Progress and highlights stay in the current browser. They do not automatically synchronize across devices. Download a backup before moving browsers or clearing site data. The app has no analytics or server-side learner database.

Responsive browser checks covered 390px and 430px layouts and a desktop viewport. This is not a live iPhone Safari verification. Backup import/export controls still need a file-picker round-trip check.

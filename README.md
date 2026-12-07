# GED Pathway

A minimalist, self-paced GED study app for phone use and learning from the basics. Choose any of the four subjects; each remembers its own position. There is no required schedule or notes section.

## Integrated learning paths

Every one of the 41 curriculum units now has a guided entry session. The sequence introduces a key idea, assigns a matched video or free-course activity, brings the learner back to an example, and checks understanding in the app. Activities include a specific task and stopping point, rather than sending learners to a generic resource directory.

- Eight original starter lessons plus 41 guided sessions.
- 63 integrated activities, including 16 click-to-load YouTube videos.
- 65 original practice questions with feedback and 15 original teaching illustrations.
- Direct USAHello topic links, Light & Salt lessons and practice, and videos from Get Sum Math, The Organic Chemistry Tutor and Test Prep Champions.
- A reading activity informed by labvfff’s community advice, and Essential Education subject guides at review points.
- Activity completion and “Skip for now,” with unfinished activities available to revisit.
- Highlighting, a movable reading bar, adjustable text, separate subject bookmarks and progress backup controls.

These are focused entry sessions, **not a fully authored GED course**. Each session introduces one skill; the broader 41-unit plan and book references remain available for the rest of the coverage. Studied sessions and short quizzes do not establish mastery or predict a GED score. External activity completion is self-reported; opening a link or loading a video does not mark it finished.

## Use the app

Download `index.html` and open it in a browser, or serve this folder with a static web server. App code, curriculum, practice and illustrations are in the file. Videos and external classes require internet access. YouTube loads only after the learner requests a video, with an ordinary watch link available as a fallback. Free classes open in a separate tab so the pathway keeps its place. USAHello can ask for a language on the first visit and offers a separate free account to save course progress.

## Edit and rebuild

Node.js is required; there are no package dependencies to install.

```sh
node --check source/app.js
node --check source/lessons.js
node --check source/activities.js
node --check source/subjects.js
node build.mjs
node checks.mjs
node subject-checks.mjs
node activity-checks.mjs
```

The build writes identical standalone files to `index.html` and `dist/index.html`.

- `source/app.js`: screens, activities, questions, progress and reading tools.
- `source/lessons.js`: original starter lessons; IDs and step indices remain unchanged for saved answers and highlights.
- `source/activities.js`: inserts guided sessions in curriculum order after each unit’s starter lessons.
- `source/subjects.js`: subject choice and bookmark migration.
- `data/guided-lessons.json`: teaching, source assignments and practice checks.
- `data/curriculum.json`: broader unit plan, book alignment and additional resources.
- `data/resource-review.json`: source URLs, video metadata and review limits.
- `validation.json`: browser verification and known limits.

For a local preview, run `python3 -m http.server 8000` and open `http://localhost:8000`.

## Sources and review

Book alignment uses *Kaplan GED Test Prep 2022–2023* by Caren Van Slyke. References use PDF viewer pages. The book itself is not included. In-app teaching, examples, questions and illustrations are original.

Public course outlines and selected topic pages were reviewed to place activities. Light & Salt lesson pages supplied paired video links; video titles and creators were checked through YouTube’s oEmbed metadata. Videos have not been reviewed end to end, and the app does not claim timestamp-level assignments or exhaustive source coverage. Broader course pages and a reference shelf remain available for additional practice. Community advice is distinguished from official scoring guidance.

## Progress and privacy

Progress and highlights stay in the current browser and do not automatically synchronize across devices. Export a backup before moving browsers or clearing site data. Existing starter progress is preserved; new activity statuses are included in backups. The app has no analytics or server-side learner database. Loading a video or visiting a linked course connects to that provider.

Browser checks covered 390px, 430px and desktop layouts, including enlarged activity text, embedded player loading, external-course handoff, resumed progress, skipped-activity review, subject switching, highlighting and reading-bar visibility. This is not a live iPhone Safari test. Full video playback and a browser file-picker backup round trip remain unverified; production backup sanitization and JSON round trips are checked programmatically.

# GED Pathway

Pick Math, Language Arts, Science or Social Studies and tap **Start learning**. The app opens one lesson and saves your place independently in each subject. **Continue to next lesson** names the next lesson and stays in the same subject. To choose a different lesson, expand the subject’s lesson list.

## What’s included

| Subject | Kaplan lessons | Practice questions in those lessons |
|---|---:|---:|
| Math | 62 | 148 |
| Language Arts | 47 | 100 |
| Science | 25 | 55 |
| Social Studies | 26 | 77 |
| **Total** | **160** | **380** |

The [lesson index](COVERAGE.md) matches all numbered lessons in Caren Van Slyke’s *Kaplan GED Test Prep 2022–2023*. It lists PDF viewer pages, chapter numbers, app units and practice counts. The app groups related skills together. Each book lesson has an original explanation, a worked example, at least two questions, an answer key with reasoning after the questions, and a follow-up task. Book pages and selected sources are available in a collapsed section.

Eight foundations and 41 introductions add 65 questions. Previously studied introductions still count as studied. The progress meter counts only the 160 book lessons so learners can see what remains. The book, its full exercise sets and its exams are separate. Completing these lessons records study progress and cannot predict an exam score.

## Classes, videos and reading tools

The paths include 100 optional activities, including 17 videos. USAHello topics, Light & Salt Learning, Get Sum Math, The Organic Chemistry Tutor, Test Prep Champions, Essential Education and labvfff’s community advice appear where the learner can apply them. Each activity has a task and a stopping point. Skip it and continue, or reopen it from **Saved for later** on the completion screen.

Videos load on request and also have a YouTube link. Classes open separately. External resources require internet access and can have account, language or playback requirements. Activity completion is self-reported. Topic links and video metadata are in [the resource review](data/resource-review.json). Videos were checked by title and creator. Full playback was outside this review.

Use **Reading tools** to highlight a passage, move the reading bar or change text size. The app stores progress in the current browser. Export a backup from Reading tools to move to another device or browser. Switching hosts also requires a backup. There is no server-side learner database or analytics. Visiting an external resource connects to that provider.

## Run and maintain

Open `index.html` in a browser or serve the folder with a static web server. All local teaching, practice, tables and illustrations are in the file. To rebuild, use Node.js with no package installation.

```sh
node build.mjs
node checks.mjs
node subject-checks.mjs
node activity-checks.mjs
node course-checks.mjs
```

The build generates identical standalone copies at `index.html` and `dist/index.html`. Edit the source files, then rebuild.

- `data/curriculum.json` holds the unit plan and independent list of book references.
- `data/kaplan-lessons.json` holds the 160 original lessons and practice sets.
- `source/lessons.js` and `data/guided-lessons.json` keep the original foundations and introductions. Preserve IDs and step indices for saved progress.
- `source/activities.js` assembles the lesson sequence. `source/subjects.js` handles bookmarks and same-subject navigation.
- `source/app.js` renders screens and handles interactions. `source/diagrams.js` draws the new examples.
- `course-checks.mjs` walks the built app in memory. [Validation](validation.json) describes the checks and their limits.

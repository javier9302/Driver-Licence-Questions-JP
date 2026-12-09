# JP Driver's Licence Study

A small, dependency-free web app for studying the True/False questions of the Japanese
driver's licence written tests, in two sections:

- **Learner's Permit** (仮免許 学科試験) – 5 sets of 50 True/False questions
- **Driver's License** (本免許 学科試験) – 4 sets of 90 True/False questions (1 point each)
  + 5 danger prediction problems (危険予測, 2 points each; all three statements must be right). Pass: 90/100.

## Features
- **Practice in order** / **Random practice** – instant feedback with the official explanation
- **Mock exam** – random order, score at the end (pass mark 90%)
- **Danger prediction only** (Driver's License) – just the illustrated 3-statement problems
- **Review mistakes** – repeats only the questions you got wrong last time
- **Browse answers** – every question with answer and explanation
- Progress is saved in your browser; works on phone and desktop, light and dark mode
- Keyboard: `T`/`1` = True, `F`/`2` = False, `Enter`/`→` = next, `←` = back

## Run
Open `index.html` in a browser – no build step needed.
To use it on your phone, enable **GitHub Pages** (Settings → Pages → deploy from branch).

## Driver's License data
The Driver's License sets are transcribed in `data_src/` (`dlN_q.txt`, `dlN_a.txt`, `dpN.txt`) and
compiled into `questions_dl.js` with `python3 data_src/build.py` (it checks counts, answers and that
every question mentioning a figure has an image).

## Adding more question sets
Add another object to `QUESTION_SETS` in `questions.js` (`id`, `title`, `questions`).
Each question is `{ n, q, a, e, img? }` where `a` is `true` (True) or `false` (False).
Figures live in `img/`. A set selector appears automatically when there is more than one set.

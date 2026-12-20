# StudyMate - clickable prototype

A static, no-build prototype of the StudyMate student app. Five finished screens
(home, timetable, tasks, study planner, progress) in a phone frame; the bottom
navigation switches between them with a short cross-fade.

## Files

    index.html
    styles.css
    app.js
    images/01-home.png ... 05-progress.png   (780 x 1688 each)
    .nojekyll

## Publishing on GitHub Pages

1. Create a repository and upload everything in this folder to the root of the
   default branch (or drag the folder contents into the web uploader).
2. Settings -> Pages -> Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://<user>.github.io/<repo>/` after a minute or two.

All paths are relative, so the page also works when opened straight from disk
(double-click `index.html`). No build step, no server, no external dependencies.

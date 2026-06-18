# AGENTS.md

## Cursor Cloud specific instructions

This repo is the classic **2048** game: a fully client-side static web app (vanilla
HTML/JS/CSS). There is no backend, database, JS package manager, or automated test
suite. Game state (best score) is persisted in the browser via `localStorage`.

### Running the app (dev)
The committed `style/main.css` is already generated, so no build step is needed to
run the game. Serve the repo root and open the page:

```bash
python3 -m http.server 8000
# open http://localhost:8000/index.html
```

Opening `index.html` directly via `file://` also works, but a static server is
preferred for testing.

### Lint
`jshint` is the lint tool (config in `.jshintrc`). The update script installs it
globally, so just run:

```bash
jshint js/
```

Note: the upstream source has 2 pre-existing JSHint findings
(`js/bind_polyfill.js` native-prototype extension and a deep-nesting warning in
`js/game_manager.js`). These are expected and not introduced by env setup.

### Tests
There are no automated tests. Per `CONTRIBUTING.md`, changes are verified manually
by playing the game in a browser.

### CSS / SCSS build (rarely needed)
Edit SCSS in `style/` (not `main.css`) and recompile with the Ruby `sass` gem:
`sass --unix-newlines --watch style/main.scss`. Ruby is **not** installed in this
environment; install it only if you need to edit styles, since `main.css` is
already committed.

### Gotchas
- The npm prefix is `/`, so global npm installs require `sudo` (handled by the
  update script). `jshint` lands at `/usr/bin/jshint`.
- `Rakefile`'s `appcache:update` task targets `cache.appcache`, which only exists on
  the `gh-pages` branch — not relevant on `master`.

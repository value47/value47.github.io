# value47.github.io

Research notes per asset, served by GitHub Pages at https://value47.github.io from the repository root.
Plain HTML and one stylesheet; no external fonts, scripts or trackers.

## Add or change an asset

1. Edit `content/assets.json`. Each asset has an `id` (lowercase, used in the URL `/<id>/`), `name`, `symbol`,
   `intro` and `sections.technical` / `sections.analytical`, each with a `short` and a `long` summary.
   Update the `updated` date at the top.
2. Build the pages (Python 3, standard library only):

   ```sh
   python3 build.py
   ```

   This rewrites `index.html`, `<id>/index.html` for every asset and `404.html`. Do not edit those files by hand.
3. Commit the JSON and the generated pages, then push to `main`. GitHub Pages publishes within a minute or two.

## Preview locally

```sh
python3 -m http.server 8000
```

Run it in this folder and open http://localhost:8000.

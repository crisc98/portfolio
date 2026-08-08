# Cristiano Chelotti Gameplay Portfolio

Static GitHub Pages portfolio for Cristiano Chelotti, focused on shipped AAA gameplay systems, Warframe feature implementation, Watch Dogs: Legion online programming work, and personal Unreal gameplay prototypes.

## Project Structure

```text
/
|-- index.html
|-- styles.css
|-- projects.js
|-- script.js
|-- assets/
|   |-- documents/
|   `-- favicon.svg
```

## Editing Content

- Update professional work, personal projects, summaries, tags, bullets, video embeds, poster URLs, Warframe ownership data, and display order in `projects.js`.
- The hero trailer, about copy, impact metrics, contact links, footer disclaimer, and top-level sections live in `index.html`.
- Core layout and responsive styling live in `styles.css`.
- Interaction behavior, YouTube embeds, thumbnail fallback handling, and the Warframe ownership explorer live in `script.js`.

## Local Preview

Any static server works. From this folder:

```powershell
python -m http.server 4173
```

Then open `http://127.0.0.1:4173/`.

## GitHub Pages Notes

The site uses relative local asset paths and externally hosted media where appropriate, so it can run from a repository subpath. Add the final canonical URL once the GitHub Pages repository URL is known.

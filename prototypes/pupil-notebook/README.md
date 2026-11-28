# Pupil notebook prototype

The first working version of Pupilo's character: a 3D notebook with a face, driven by events.

| File | What it is |
| --- | --- |
| `pupil-notebook.js` | The character. One function, `PupilNotebook.create`. Needs a global `THREE` (three.js r128). |
| `demo.html` | A playground with a control for every event, expression, activity, section and cover colour. |

To try it, serve this folder with any static server and open `demo.html`.

```html
<div id="stage" style="height: 420px"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="pupil-notebook.js"></script>
<script>
  const pupil = PupilNotebook.create(document.getElementById('stage'), { color: '#ff6a4d' })
  pupil.setSections({ facts: 14, guesses: 3, doubts: 0, exam: null })
  pupil.react('fact.added')
</script>
```

What each part means, the list of events and how the app connects to it are in [docs/pupil-character.md](../../docs/pupil-character.md).

This is a prototype. It is one long function, it loads three.js from a CDN, and it has no tests. The app will use a component built from it.

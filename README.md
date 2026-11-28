# Casper Lab

Playground for Casper, the portfolio mascot: the **Cloudee** shape from
[bible-strong-avatar-lab](https://github.com/smontlouis/bible-strong-avatar-lab) (MIT), body `#4ab5b5`, eyes `#0e2a2a`.

```bash
npm install
npm run dev      # http://localhost:5180  (add ?fast for 10x shorter idle timers)
npm run build
```

## The module: `src/casper/` (copy this folder into the portfolio)

| File | What it is |
| --- | --- |
| `casper.avatar.json` | The character: Cloudee's body, recoloured. |
| `casper-library.json` | Casper's own drawn faces (`wink`, `star`, `heart`, `dizzy`). **Add new faces here.** |
| `Casper.tsx` | `<Casper mode="floating" />` — the interactive mascot. `CasperAvatar` is the bare avatar. |
| `CasperProvider.tsx` | Wrap the page once: `<CasperProvider greeting="Hi!">`. |
| `context.ts` | `useCasper()` — drive Casper from any component. |
| `useCasperBrain.ts` | All behaviour: reactions, speech, idle → sleep, guide. |
| `SpeechBubble.tsx` | Typed-out speech bubble. |

### Adding a face

Draw it in the Studio's Faces tab (or write the JSON / an SVG of one eye, see
[face-authoring.md](https://avatars.bible-strong.app/face-authoring.md)) and add it to `faces` in
`casper-library.json`. It shows up in the Lab and works with `holdFace`, `say(…, { face })` and
`data-casper-face` at once. Names must not be a built-in face's (`neutral`, `happy`, …).

### Explaining a part of the page

```tsx
<section data-casper="This is the Projects section." data-casper-face="star">…</section>
```

Optional: `data-casper-state` (state while talking), `data-casper-after` (state after).

### From code

```ts
const casper = useCasper()
casper.say('Welcome!', { face: 'wink' })
casper.react('celebrate', 2000, 'star')
casper.poke('spin')
casper.lookAtElement(document.querySelector('#contact'))
```

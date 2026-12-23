# Card

A framed surface, with three show variants: episode, monolith and chamber. Package: `eva-daisyui`.

## When to use it

Use a card to group one subject: a unit, a report.

The variants are show pieces. In Original they have Eva's own fixed colours, and Modern and Mono redraw them. Use the plain card for app content.

## Install and setup

CSS only, from the `eva-daisyui` package. Needs Tailwind CSS v4 and daisyUI v5. In your app's CSS:

```
@import "tailwindcss";

@plugin "daisyui";

@import "eva-daisyui";
```

Set the theme on `<html>` or any container. Without it the Eva colours are not defined:

```
<html data-theme="eva-original">
```

## Examples

### Card with an action



```gts
<template>
  <div class="card md:max-w-sm">
    <div class="card-body">
      <h3 class="card-title">Unit-01</h3>
      <p>Synchronisation 41.3%. Pilot: Ikari.</p>
      <div class="card-actions justify-end">
        <button type="button" class="btn btn-primary btn-sm">Deploy</button>
      </div>
    </div>
  </div>
</template>
```

### Episode, monolith and chamber

The chamber card is a button; `data-vote` picks its colour.

```gts
<template>
  <div class="grid max-w-3xl gap-3.5 md:grid-cols-3">
    <article class="card eva-card-episode">
      <div class="eva-ep-kicker">EPISODE: 01</div>
      <div class="eva-ep-jp" lang="ja"><span>使</span><span
        >徒、襲来</span></div>
      <div class="eva-ep-sub">ANGEL ATTACK</div>
    </article>
    <article class="card eva-card-monolith">
      <div class="eva-mono-top">COUNCIL // 01</div>
      <div class="eva-mono-num">01</div>
      <div class="eva-mono-label">SOUND ONLY</div>
    </article>
    <button type="button" class="card eva-card-chamber" data-vote="rejected">
      <span class="eva-chamber-code">NODE-02</span>
      <span class="eva-chamber-name">CORTEX·2</span>
      <span class="eva-chamber-verdict">REJECTED // 否決</span>
    </button>
  </div>
</template>
```

## API

### Classes

- `card`: Required.
- `card-body`: The padded content.
- `card-title`: The heading.
- `card-actions`: The action row.
- `eva-card-episode`: Episode title card.
- `eva-ep-kicker`: The episode number.
- `eva-ep-jp`: Stacked kanji, one `span` per line.
- `eva-ep-sub`: The rule-topped subtitle.
- `eva-card-monolith`: Council monolith card.
- `eva-mono-top`: The monolith’s top line.
- `eva-mono-num`: Its outlined numeral.
- `eva-mono-label`: Its red-ruled label.
- `eva-card-chamber`: Clipped vote card.
- `eva-chamber-code`: The vote card’s code line.
- `eva-chamber-name`: Its name line.
- `eva-chamber-verdict`: Its verdict line.

### Data and ARIA attributes

- `data-vote`: On a chamber card: `approved` (the default), `rejected` or `deliberating`.

## Accessibility and keyboard

- A card has no role of its own; put a heading inside it.
- A chamber card that does something must be a `<button>`; its text is its name and it shows a focus ring inside the clip.
- The vote is also written out in the verdict line, so it does not depend on colour.

## Themes

- Original: a 2px frame on the card surface. The variants have fixed colours: an ivory-framed black episode card, a near-black monolith with a red rule, and a chamber filled solid mint, red or blue by vote.
- Modern: a flat surface with no frame or shadow. Episode and monolith become ink cards with a 1px line. The chamber becomes dark tinted glass with its type in the vote colour: accent for approved, red for rejected, blue for deliberating.
- Mono: as Modern in greys, with rejected in white. The votes differ only in brightness, so keep the verdict in words.

## Related

- [Stat](stat.md): Numbers in a card-like surface.
- [Button](button.md): Card actions.

# Slide Deck Quality Playbook

> A reusable standard for building narrated, animated, evidence-based slide decks with an AI coding assistant.
> Save it in any repo (for example `docs/deck-playbook.md`) and tell your assistant: **"Follow docs/deck-playbook.md for all deck work."**
> To use it as a Claude Code skill instead, save it as `.claude/skills/deck-playbook/SKILL.md` with the front matter at the end of this file.

---

## 0. Start with a brief

Fill this in before any slide is made. Anything missing is written down as an **ASSUMPTION**, and the work continues.

| Field | What to capture |
|---|---|
| Goal / single ask | The one thing the audience should do or decide |
| Audience | Who, what they already know, what they care about |
| Delivery | Live talk, narrated video, or read-alone PDF |
| Length | Slide count and runtime (narrated decks: about 25 slides ≈ 10–12 minutes) |
| Brand tokens | Dark, light, accent and alert colors (hex); heading and body fonts |
| Sources | Reports, datasets, laws, internal data (links) |
| Sensitive topics | Children, health, legal, trauma: calm treatment and review flags |
| Review required | Legal, clinical or compliance sign-off, and who gives it |

## 1. Story before slides

1. Write the section outline first (4–6 sections). A dependable arc: **Problem → How it works → Solution → Benefits → Impact → Ask → Sources**.
2. Write every slide title as a **takeaway sentence** ("A record cuts job callbacks nearly in half"), not a topic ("Hiring"). Use one grammar for all titles.
3. Read only the titles, in order. If they don't tell the story, fix the outline before designing anything.
4. One idea per slide. A slide that needs two headlines is two slides.
5. Put an agenda slide after the cover and a sources section at the end.

**Slide types to mix** (don't use one layout more than 3 times in a row):
cover · agenda · hero statistic · comparison or data · flow diagram · process steps · feature grid · product tour · impact chain · map or region · call to action · sources

## 2. Evidence rules (non-negotiable)

- Every number on a slide has a **source and year** in that slide's source line. Prefer primary sources.
- Date anything that changes ("3.6% in October 2026").
- Say **"linked to" or "associated with"** unless a randomized trial supports cause. Show credible counter-evidence where it exists.
- Never invent a statistic, quote, statute or case. Mark anything unverified `[CONFIRM]`, and legal or medical claims `[FOR COUNSEL]` or `[FOR CLINICAL REVIEW]`.
- No real personal data anywhere: slides, notes, tests or sample files.
- For legal, medical or financial topics, put an "educational information, not advice" line on the cover and the closing slide.

## 3. Visual system

**Canvas:** 1920×1080 px, 128 px margins. One footer row (source line and page number) at `bottom: 64px`; nothing else below y = 920.

**Color tokens** (define once as CSS variables):

| Token | Role |
|---|---|
| `--dark` | Hero and closing backgrounds; main text on light slides |
| `--light` | Default slide background |
| `--accent` | Brand color: key numbers, links, the one statement slide |
| `--alert` | Negative comparisons only, used sparingly |
| `--ink2` | Secondary text |
| `--line` | Hairlines and card borders |
| `--sky` / `--tint` | Accents on dark slides / soft fills on light slides |

**Type:** two families (display and text) and one size scale, such as 112 / 88 / 64 / 40 / 30 / 24 px. **Nothing under 24 px.** Emphasize with weight or color, not a new size.

**Contrast:** at least 4.5:1 for body text, 3:1 only for display text 44 px and larger and for graphics. That is stricter than the web standard because slides are read from across a room. Colors that must be told apart also differ in **lightness**, not just hue. Measure contrast; don't eyeball it.

**Background rhythm:**
- Light slides carry most of the content.
- Dark or accent **hero slides** mark big numbers and section turns, about every 2–3 minutes of runtime (every 4–7 slides).
- Never put two color slides in a row, except in the closing sequence.
- Use at most one gradient slide, for a deliberate turn such as problem to promise.
- Sensitive slides (children, health, trauma) stay calm, with no flashy motion.

**Layout:** headings sit in the same place on every content slide. Fill about 70% of the space. Cards share one style. Labels are real text, never text baked into an image or an SVG.

## 4. Motion system

**Principles**
- Motion explains: it reveals, connects or counts. Purely decorative motion belongs only on hero slides.
- The plain CSS rule is the **finished look**, which is what stills, editors and exports show. Put the starting state in `from {}`.
- Everything on a slide arrives within about 1 second, staged with `animation-delay: calc(var(--i) * 110ms)`.
- Animate only `opacity`, `transform`, `color`, `background-color`, `border-color`, `box-shadow` and `filter` (inside an SVG, also `stroke-dashoffset`).
- At most two animations per element. Never flash more than 3 times a second. No endless loops beside text.
- Use count-ups only for whole numbers.

**Signature effects (reuse them across hero slides)**

| Effect | Use it for | Recipe |
|---|---|---|
| Clearing sweep | Hero backgrounds | Skewed strips of faint "record lines" fade one by one as a soft light band crosses (Appendix A) |
| Draw-on | Maps, outlines, connectors, icons | `pathLength="1000"` and `stroke-dasharray="1000"`, animating `stroke-dashoffset` from 1000 to 0 |
| Wave or ripple | "Spreads across the state", "ripples out" | Circles scale from 1 to 12–30 while fading; `vector-effect="non-scaling-stroke"` keeps the rings thin |
| Dot pictogram | Rates ("28 of 100 applicants") | A 10×10 grid whose lit dots fill bottom-up, 25 ms apart (Appendix B) |
| Fill wave | "N people across the region" | Dots grouped into rings by distance from an origin; each ring fades in 55 ms after the last |
| Flow dots | Data moving through a system | `<animateMotion>` dots travelling along the connector paths |
| Light-up | Word-timed emphasis | A number goes from dim to full color, or a card gets a `box-shadow` ring, at its narration cue (Appendix C) |
| Magic move | Continuity between two slides | Same `id` on the matching element of both slides, plus `data-transition="magic"` |

**Word-timed slides:** on story slides (flows, steps, chains), set each beat's `animation-delay` to the moment the narrator says that phrase (see Section 6).

**Watch for this:** animations *inside* an SVG can replay from the start every time an editor or exporter draws the slide. An effect with a long delay can then look unfinished in a quick export. Either wait for the last animation to finish before capturing (Section 8), or put long-delay effects on HTML elements instead.

## 5. SVG craft

- Inline SVG only, 52 KB or less each. Set `width` and `height` equal to the `viewBox`. No `<text>`, no scripts, no external URLs.
- **Prefix every id, keyframe name and class with the slide's prefix** (`gpDraw`, `msWave`). Styles inside an inline SVG apply to the whole document, so unprefixed names collide.
- Put full-bleed backdrops first in the slide's markup so content paints over them.
- Labels are positioned HTML on top of the drawing. After rendering, check that no label sits on a line, river or connector.
- Generate repetitive art (maps, grids, routes, sweeps) with small scripts kept in `tools/`. Never hand-type hundreds of shapes.
- Give a meaningful SVG an `aria-label`. Leave a purely decorative one unlabeled.

## 6. Narration, sound and sync (narrated video)

**Script**
- One clip per slide. Plain language, about 150 words a minute, short sentences, numbers in their normal written form.
- Delivery tags for expressive text-to-speech voices (such as ElevenLabs v4): `[calm]`, `[warmly]`, `[softly]`. Set pacing with `[short pause]`, `[pause]` and ellipses (…); there is no speed control.
- Fix a misread word only where needed (ElevenLabs v4 accepts IPA between slashes).
- Put beat markers such as `{b1}` and `{b2}` in the source script before each phrase an animation should land on. Strip them before pasting into the voice tool.

**Timing model** (accurate to about ±10% before recording):

```text
narration_s = words / 2.5
            + pauses (short 0.35, pause 0.7, long 1.4, ellipsis 0.45)
            + 0.25 per number + 0.2 per sentence end + 0.08 per comma
slide_s     = max(0.8 lead + narration_s + 1.1 tail, minimum hold)
beat_s      = 0.8 + narration time elapsed at the marker
```

**Sound**
- Sound effects are short, quiet and one sound per prompt, placed at the animation's offset: a whoosh for a sweep, soft ticks or blips for steps, a lock click, a chime on completion.
- Music: one instrumental cue per section. The prompt describes only the sound (genre, mood, instruments, tempo, how the energy changes). Generate it once the narration is final, and crossfade cues over 2 seconds.
- Mix: voice at about −14 LUFS integrated with true peak at −1 dBTP or lower; music 18–20 dB under the voice; effects 10–14 dB under; ambience about 20 dB under.

**Deliverables**
- `narration-script.md`: voice settings, a paste-ready block per slide, sync tables, sound and music prompts, mixing guide and review checklist.
- `cue-sheet.csv` with columns `cue_id, type, slide_no, slide_id, start_tc, start_s, end_tc, end_s, length_s, offset_in_slide_s, file_name, model_or_source, text_or_prompt, level, notes`. Save it as UTF-8 with a BOM so Excel reads curly quotes and dashes.
- Speaker notes on every slide: the plain narration, "starts at m:ss, on screen n s", and the word cues.
- Credit the AI voice, and confirm your voice and music license covers how you'll use the video.

## 7. Quality check (after every batch of changes)

1. **Check the markup:** every SVG parses as XML, `viewBox` matches its size, size limits hold, no `<text>` or URLs, every slide has a transition.
2. **Render every slide in its finished state** and review a contact sheet. Look for content past y = 920, overlaps, labels on lines, cut-off text, single words alone on a line, and slides that look empty.
3. **Capture frames during the animation** just before, at and just after each word cue, to confirm every beat lands on time.
4. **Check in the real viewer:** fonts, uploaded images and built-in components render, with no console errors.
5. **Spot-check contrast and text size** on every color slide.
6. **Fact pass:** match every number to its source line, confirm the hedges are there, and update the `[CONFIRM]` list.
7. Publish once per verified batch, not after every small edit.

## 8. Export

- **PDF of the finished look:** on each slide, wait until its last animation ends before capturing. Compute the wait as `max(delay + duration × repeats) + 0.8 s`, at least 3 s. Use 16:9 pages.
- **Presenter notes PDF:** one slide per page with its narration, timing and word cues, plus a cover page with the running order.
- **Video:** record each slide as its own clip, starting when it appears and running its slide length plus 1 second. Assemble the clips on a timeline from the cue sheet, and make captions from the plain narration, not the tagged text.
- A PDF assembled from screenshots can't be searched. Use the deck tool's own export when you need selectable text.

## 9. Copy-paste prompts

```text
BUILD
Build a {N}-slide deck on {topic} for {audience}. The goal is {ask}. Follow docs/deck-playbook.md.
First show the brief (with ASSUMPTIONS) and a titles-only outline, then build the deck.
```

```text
IMPROVE
Audit this deck against docs/deck-playbook.md, Sections 1–5 and 7. Give me the top 10 fixes ranked by
impact (slide, problem, fix). Then apply them, run the Section 7 quality check and show me a contact sheet.
```

```text
HERO BACKGROUNDS
Find the slides that suit a hero background (a big number or a section turn), following the background
rhythm rules. Propose a table (slide, background, effect, word cue), then build the ones I approve with
word-timed motion.
```

```text
NARRATION
Write narration for every slide following Section 6: one clip per slide, delivery tags, beat markers on
story slides, sound and music prompts, a timing table, the cue sheet CSV and speaker notes.
Don't generate audio.
```

```text
SYNC
Retime the story-slide animations to the narration beats, then capture frames at each word cue to prove
the sync.
```

```text
QUALITY CHECK
Run the Section 7 quality check on every slide and report each issue with its slide number and fix.
Don't publish until it's clean.
```

```text
EXPORT
Export a finished-look PDF and a presenter notes PDF following Section 8.
```

## 10. Definition of done

- [ ] Brief and assumptions written down
- [ ] Titles alone tell the story; one idea per slide
- [ ] Every number has a source and year; hedges where the evidence is correlational
- [ ] `[CONFIRM]` and review flags listed, each with an owner
- [ ] No text under 24 px; contrast passes on every slide
- [ ] Hero slides follow the rhythm rules; sensitive slides stay calm
- [ ] Motion: the plain rule is the finished look; no flashing; everything arrives within about 1 s
- [ ] Story slides land on the narration (frames checked)
- [ ] Speaker notes on every slide
- [ ] Contact sheet reviewed; real-viewer check passed
- [ ] PDF and presenter notes exported

---

## Appendix A. Clearing sweep backdrop (Python)

For dark or brand-color backgrounds. Put the SVG first in the slide's markup.

```python
def sweep(prefix, line_opacity=0.08, band_opacity=0.16):
    """Full-bleed 1920x1080 SVG: faint 'record lines' in skewed strips fade as a light band crosses."""
    strips = []
    for i in range(10):
        x = 240 * i
        t = 0.2 + 2.4 * (x + 440) / 2900          # when the band reaches this strip
        strips.append(f'<rect x="{x}" y="0" width="240" height="1080" fill="url(#{prefix}P)" '
                      f'opacity="0" style="animation:{prefix}Gone .5s ease-out {t:.2f}s both"/>')
    return (f'<svg style="position:absolute;left:0;top:0" width="1920" height="1080" viewBox="0 0 1920 1080">'
            f'<style>@keyframes {prefix}Gone{{0%{{opacity:1}}100%{{opacity:0}}}}'
            f'@keyframes {prefix}Move{{to{{transform:translateX(2900px)}}}}</style>'
            f'<defs><pattern id="{prefix}P" width="600" height="96" patternUnits="userSpaceOnUse">'
            f'<g fill="#FFFFFF" fill-opacity="{line_opacity}">'
            f'<rect x="0" y="22" width="250" height="12" rx="6"/><rect x="290" y="22" width="170" height="12" rx="6"/>'
            f'<rect x="0" y="58" width="390" height="12" rx="6"/><rect x="430" y="58" width="120" height="12" rx="6"/>'
            f'</g></pattern><linearGradient id="{prefix}G"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/>'
            f'<stop offset=".5" stop-color="#FFFFFF" stop-opacity="{band_opacity}"/>'
            f'<stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs>'
            f'<g transform="skewX(-14)">{"".join(strips)}'
            f'<rect x="-520" y="-40" width="400" height="1160" fill="url(#{prefix}G)" '
            f'style="animation:{prefix}Move 2.4s linear .2s both"/></g></svg>')
```

## Appendix B. Dot pictogram, "N of 100" (Python)

```python
def dot_grid(cls, lit, color, start_s, pitch=28, r=10, n=10, label=""):
    """10x10 grid; `lit` dots light up bottom-up from `start_s` (seconds), 25 ms apart."""
    W = pitch * n
    c = lambda i: pitch / 2 + pitch * i
    base = "".join(f'<circle cx="{c(x):g}" cy="{c(y):g}" r="{r}"/>' for y in range(n) for x in range(n))
    cells = [(y, x) for y in range(n - 1, -1, -1) for x in range(n)][:lit]
    on = "".join(f'<circle class="{cls}" cx="{c(x):g}" cy="{c(y):g}" r="{r}" '
                 f'style="animation-delay:{start_s + i * 0.025:.2f}s"/>' for i, (y, x) in enumerate(cells))
    return (f'<svg width="{W}" height="{W}" viewBox="0 0 {W} {W}" aria-label="{label}">'
            f'<style>@keyframes {cls}On{{from{{opacity:0;transform:scale(.3)}}}}'
            f'.{cls}{{transform-box:fill-box;transform-origin:center;animation:{cls}On .35s ease-out both}}</style>'
            f'<g fill="#FFFFFF" fill-opacity=".14">{base}</g><g fill="{color}">{on}</g></svg>')
```

## Appendix C. Word-timed highlights and count-ups (CSS)

```css
/* The plain rule is the finished look; "from" is the dim state before the narrator reaches it. */
@keyframes dimText { from { color: #3E5373; } }
@keyframes litTop  { from { border-color: #24395A; } }
/* <p class="stat" style="animation: dimText .6s ease-out 16.13s both">69%</p> */

/* Count-up for whole numbers, plain HTML: <p class="count" style="--n: 518"></p> */
@property --n { syntax: '<integer>'; inherits: false; initial-value: 0; }
@keyframes count { from { --n: 0; } }
.count { animation: count 1.2s ease-out both; counter-reset: n var(--n); }
.count::after { content: counter(n); }
/* Claude Slides decks use their own pattern instead: <p class="n">93%</p> with the same @property and
   @keyframes, plus .n { animation: count 1.2s ease-out both } */
```

## Optional: front matter for a Claude Code skill

```yaml
---
name: deck-playbook
description: Standards and workflow for building, improving, narrating, syncing, checking and exporting high-quality slide decks. Use for any slide deck, presentation, narrated video deck or slide quality check.
---
```

# rubrica

A catalog of the components of a [Blood Native](https://github.com/erkamyaman/blood-native) app. You write each state of a component as a small function in Blood. `rubrica` shows them in the browser and on the phone, lets you change them, and tests every one. [Português](LEIAME.md)

> [!WARNING]
> This is a first version. It reads parts of Blood Native that are not promised to stay, so a new version of Blood Native can break it. It was tried with the code of 0.2.2 and of 0.2.3, which is not on npm yet.

## Start

In the folder of your app:

```sh
npm install --save-dev rubrica
npx rubrica new . button
npx rubrica dev
```

`new` writes `stories/button.blood`, which already works. Put your component in its `draw`, and the catalog follows every save. There is nothing to configure.

You need Node 22.13, and what Blood Native needs to compile. `test` also needs Chrome.

On Windows, Blood Native 0.2.2 from npm does not find Blood. Until its next version, install it from its repository.

## A story

```blood
namespace stories.button

/// Each `pub` field is a control.
pub struct State {
    pub label: str = "Save"
    pub kind: app.ButtonKind = .Primary
}

/// The main action of a screen.
pub fn primary() -> State { State {} }

pub fn danger() -> State { State { label: "Delete", kind: .Danger } }

pub fn draw(s: State, mut v: native.View<kit.Event>) {
    kit.page(mut v) { v => app.button(mut v, "button", s.label, s.kind, .Did("press")) }
}
```

- A `pub fn` that takes nothing and gives back a `State` is a story. The text above it is shown with it.
- A field that is a `str`, a `bool`, a number or an `enum` without data can be changed in the catalog.
- `kit.Event` is for a component that only has to show what it sends. For one that remembers something, write your own `Msg` and `on`, the same as in an app.
- `kit.page` gives a component room. Leave it out for one that is a whole screen.

## Commands

| Command | What it does |
| --- | --- |
| `rubrica new [folder] component` | Begins the stories of a component |
| `rubrica dev [folder] [component...]` | Shows the catalog, again after every save |
| `rubrica phone [folder] [component...]` | Shows the stories in Expo Go, with a list and a search |
| `rubrica test [folder] [component...]` | Opens every story, light and dark, and looks for problems |
| `rubrica test --update` | Takes new pictures to compare with |
| `rubrica build [folder] --out site` | Writes the catalog as files for any web server |
| `rubrica index [folder]` | Finds the stories and compiles them once |

With the names of components, only those are compiled, which is faster: `rubrica dev . button`.

## In the browser

- The address holds the story, the settings and the changed values, so a link opens exactly what you see.
- The name of a component opens all of its stories side by side.
- What you change with the controls can be copied as a new story, in Blood.
- A story that never ends or stops does not take the page with it. One that does not compile shows the message of the compiler, and the others go on.

The browser shows Blood Native's preview, not a phone.

## On the phone

```sh
npx rubrica phone . button sheet
```

What comes after `--` goes to `expo start`. By cable: `npx rubrica phone . -- --localhost`.

A story has a link of its own: the address that Expo shows, then `/--/` and its name, and values if you like: `exp://192.168.0.5:8081/--/button/primary?label=Hi`. A story that does not compile leaves the last version on the phone. A save opens the same story again, from its beginning.

## Tests

`rubrica test` fails when a story does not answer, when [axe-core](https://github.com/dequelabs/axe-core) finds a problem of accessibility, or when it no longer looks like its picture. Pictures are optional. They are kept in `stories/pictures`, one folder for each system, as text is drawn differently on each.

What someone does with a component is tested in Blood, in a file beside the stories, and `rubrica test` runs it too:

```blood
namespace stories.field

test "an email that is not one is refused" {
    let t = native.Test.open_in<State, Msg>(empty(), native.Env {}, draw, on)
    t.type_text("page/email/input", "ana")
    t.tap("page/check")
    assert t.app.state.wrong
}
```

A problem that you accept goes into `stories/accepted.json`, as the story and the rules: `{ "item/switch": ["nested-interactive"] }`. Axe finds only a part of what can be wrong, and nothing of this replaces TalkBack or VoiceOver.

## What it does not do

- Only Blood Native. Components of blood-web are not shown.
- No plugins and no pages of text.
- A picture of a story is one of the browser, not of iOS or Android.
- `rubrica phone` does not build an app that uses more packages of Blood than Blood Native.

## Working on it

`kit` is in Blood and goes into the app that is shown. `page` is the page of the catalog, in Blood with blood-web, and needs Blood 0.0.28: `npm run page` compiles it. `lib` finds the stories, writes the app that shows them, and runs the tools.

```sh
npm test               # finding, writing, the page in Chrome, and the commands
npm run test:blood     # the app that shows the stories
npm run test:page      # the page, in Blood
npm run test:package   # packs it and uses it in a new app, needs the network
```

Set `BLOOD_NATIVE` to the folder of blood-native for these, or have its repository beside this one.

In old books, rubrics were the titles in red ink. A rubric is also what something is judged by.

MIT. The page contains parts of blood-web, see [page/NOTICE](page/NOTICE).

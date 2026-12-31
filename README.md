<h1 align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://rubrica-ui.pages.dev/brand/wordmark-dark.svg"><img src="https://rubrica-ui.pages.dev/brand/wordmark-light.svg" alt="Rubrica" width="280"></picture></h1>

<p align="center">A component catalog for <a href="https://github.com/erkamyaman/blood-native">Blood Native</a>.<br>Write each state of a component as a small function in Blood, and see it, change it and test it in the browser and on the phone.</p>

<p align="center">
<a href="https://github.com/caionunespn/rubrica/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/caionunespn/rubrica/test.yml?branch=main&label=tests" alt="Tests"></a>
<a href="https://github.com/erkamyaman/blood-native"><img src="https://img.shields.io/badge/Blood%20Native-0.2.2%2B-c4122f" alt="Blood Native 0.2.2+"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-555" alt="License: MIT"></a>
</p>

<p align="center"><a href="https://rubrica-ui.pages.dev/"><b>Documentation</b></a> · <a href="https://rubrica-ui.pages.dev/demo/">Demo</a> · <a href="https://rubro-ui.pages.dev/stories/">The catalog of Rubro</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="CONTRIBUTING.md">Contributing</a> · <a href="LEIAME.md">Português</a></p>

<p align="center"><a href="https://rubrica-ui.pages.dev/demo/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://rubrica-ui.pages.dev/shots/catalog-light.png"><img src="https://rubrica-ui.pages.dev/shots/demo.webp" alt="The catalog of a record shop: a story is chosen in the list, its title and stock are changed in the controls, and the mode goes from light to dark" width="100%"></picture></a></p>

## Start

In the folder of a Blood Native app:

```sh
npm install --save-dev rubrica
npx rubrica new . button
npx rubrica dev
```

`new` writes `stories/button.blood`, which already works. Put your own component in its `draw`, and the catalog follows every save. There is nothing to configure.

> [!WARNING]
> Rubrica is not on npm yet, and this is its first version. It reads parts of Blood Native that are not promised to stay, so a new version of Blood Native can break it. The [changelog](CHANGELOG.md) lists every change.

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

Every `pub fn` that gives back a `State` is a story. [Writing stories](https://rubrica-ui.pages.dev/stories/) has the rest: the types that get a control, components that remember something, and folders.

## What you get from it

- **A catalog in the browser.** Search, a control for each value, and what the component sent. Light and dark mode, text from right to left, large letters, and three widths. The address holds all of it, so a link opens exactly what you see.
- **The same stories on the phone.** `rubrica phone` shows them in Expo Go, with a list and a search. Each story has a link of its own.
- **A test of every story.** `rubrica test` looks for problems of accessibility with [axe-core](https://github.com/dequelabs/axe-core), and compares each story with its picture if you took one. Your own tests in Blood run with it.
- **A site.** `rubrica build` writes the catalog as files for any web server.
- **Mistakes that stay where they are.** A component that does not compile shows the message of the compiler, and the others go on working.

## Made with Rubrica

[Rubro](https://github.com/caionunespn/rubro), a library of UI components, has all of its Blood Native components in [a catalog](https://rubro-ui.pages.dev/stories/): 36 components and their colors, in 120 stories. [How it was made](https://rubrica-ui.pages.dev/rubro/).

<a href="https://rubro-ui.pages.dev/stories/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://rubrica-ui.pages.dev/shots/rubro-dark.png"><img src="https://rubrica-ui.pages.dev/shots/rubro-light.png" alt="The catalog of Rubro, with a calendar" width="100%"></picture></a>

## Commands

| Command | What it does |
| --- | --- |
| `rubrica new [folder] component` | Begins the stories of a component |
| `rubrica dev [folder] [component...]` | Shows the catalog, again after every save |
| `rubrica phone [folder] [component...]` | Shows the stories in Expo Go |
| `rubrica test [folder] [component...]` | Opens every story, light and dark, and looks for problems. `--update` takes new pictures |
| `rubrica build [folder] --out site` | Writes the catalog as a site |
| `rubrica index [folder]` | Finds the stories and compiles them once |

With the names of components, only those are compiled, which is faster: `rubrica dev . button`.

## Requirements

| | |
| --- | --- |
| Blood Native | 0.2.2 or later |
| Node | 22.13 or later |
| Chrome | Only for `rubrica test` |
| Expo Go | Only for `rubrica phone` |
| Tested on | Linux and macOS at every change, Windows with the next version of Blood Native, and a Galaxy A07 with Android |
| Not tested on | iPhone |

On Windows, Blood Native 0.2.2 from npm does not find Blood. Until its next version, install it from its repository, or use WSL.

## What it does not do

- It shows only components of Blood Native, not those of blood-web.
- It has no plugins, and no pages of text.
- The browser shows the preview of Blood Native, not a phone, and a picture of a story is one of the browser.
- `rubrica phone` does not build an app that uses more packages of Blood than Blood Native.
- Axe finds only a part of what can be wrong. It does not replace TalkBack or VoiceOver.

## Contributing

Fixes, ideas and questions are welcome, in English or Portuguese. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps.

## License

[MIT](LICENSE). The page of the catalog contains parts of blood-web, also MIT, listed in [page/NOTICE](page/NOTICE). Rubrica is not part of Blood Native, blood-web or Storybook.

# Contributing

Fixes, ideas and questions are welcome, in English or Portuguese. For something large, open an issue first, so that you don't write something that won't fit.

## Set up

You need Node 22.13 or later, Git, Chrome, clang with lld, and [Blood](https://blood-lang.org) 0.0.28. Put the repository of Blood Native beside this one:

```sh
git clone https://github.com/erkamyaman/blood-native
git clone https://github.com/caionunespn/rubrica
npm ci --prefix blood-native
cd rubrica
npm ci
npm run page
```

`npm run page` compiles the page of the catalog. Run it again after a change in `page/`. Then see the catalog with the example:

```sh
node bin/rubrica.mjs dev example
```

If Blood Native is in another folder, set `BLOOD_NATIVE` to its `packages/blood-native`.

## Where things are

| Folder | What is in it |
| --- | --- |
| `kit/` | Blood that goes into the app with the stories: `kit.page`, the list of the phone, and the reports |
| `page/` | The page of the catalog, in Blood with blood-web |
| `lib/`, `bin/` | The command: it finds the stories, writes the app that shows them, and runs the tools |
| `example/` | The app that the tests use |
| `site/` | The website. `build.mjs` collects texts and demos, `app/` draws the pages with blood-web and Rubro, and `demo/` is the record shop |

## What fits

- What a person decides on the page is decided in Blood. JavaScript only does what blood-web cannot, such as talking to the preview.
- Stories stay plain functions. What needs a setting or a special comment should first have no other way.
- There is no option that nobody asked for.
- The page works with the keyboard and a screen reader, in light and dark mode.

## Before you open a pull request

```sh
npm test                 # finding, writing, the page in Chrome, and the commands
npm run test:blood       # the app that shows the stories
npm run test:page        # the page, in Blood
npm run test:package     # packs it and uses it in a new app, needs the network
```

A test must fail without the change that it covers. Say on which systems you looked at it, and add a picture if the look changed.

## The website

It shows files of Rubro too, so put its repository beside this one, or set `RUBRO` to it.

```sh
npm run site             # writes site/dist
npm run site:open        # shows it at http://localhost:4810
npm run test:site        # its links, and the home page in Chrome
```

The texts are in `site/content`, in English and Portuguese: change both. `node site/shots.mjs` takes the pictures again, with the site open.

## Releases

Every change that people will notice gets a line in `CHANGELOG.md`, and its translation in `site/content/pt.mjs`. Until 1.0, a change in how stories are written raises the minor version.

To release, change the version in `package.json`, push it, and make a release on GitHub with the tag `v` and the version. The workflow `release` then tests and packs it, waits for an approval, and publishes to npm. Run by hand in the Actions tab, it does the same without publishing.

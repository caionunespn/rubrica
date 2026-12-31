// The guides in English. `h` has what they show: commands, code, tables and pictures.
import { output } from './output.mjs'

export const pages = {
  home: (h) => ({
    title: 'Rubrica, a component catalog for Blood Native',
    description: 'Write each state of a Blood Native component as a small function. Rubrica shows it in the browser and on the phone, and tests it.',
    h1: 'A component catalog for Blood Native',
    lead: `Write each state of a component as a small function in Blood. <code>rubrica</code> shows them all in the browser and on the phone, lets you change their values, and tests every one.`,
    first: 'Installation', read: 'Writing stories',
    plate: {
      label: 'A file of stories, and the story it shows',
      controls: 'Each field is a control. Change one.',
      draw: 'Your component, the same as in your app.',
      live: 'The chosen story', sent: 'The component sent:', nothing: 'nothing yet', open: 'Open it in the catalog',
    },
    parts: [
      {
        title: 'The same stories on the phone',
        html: `<p>${h.c('rubrica phone')} puts the catalog in Expo Go, with a list and a search. Save a file, and the story you were looking at opens again.</p><p>The list is written in Blood too. Here it runs in your browser: open a story and go back.</p>`,
        more: 'On the phone', path: 'phone/', phone: true, phoneTitle: 'The catalog of a phone, with its list of stories',
      },
      {
        title: 'Every story is a test',
        html: `<p>${h.c('rubrica test')} opens each story in light and dark mode. It fails when one does not answer, has a problem of accessibility, or no longer looks like its picture.</p><p>There is nothing to write for this: the stories are enough.</p>`,
        more: 'Testing', path: 'testing/', command: 'rubrica test', output: output.contrast, caption: 'A real result: an old price in a gray that is hard to read.',
      },
      {
        title: 'A mistake stays where it is',
        html: `<p>When a component does not compile, its stories show the message of the compiler, with the file and the line. The other components go on working.</p><p>The same is true for a story that stops or never ends.</p>`,
        more: 'In the browser', path: 'catalog/', command: 'rubrica index', output: output.refused, caption: 'A field with a wrong name in one component. The other one is fine.',
      },
    ],
    case: {
      title: 'Rubro, all of it',
      html: `<p>Rubro is a library of UI components for Blood Native. Its catalog is made with Rubrica: 36 components and their colors, in 120 stories.</p>`,
      open: 'Open the catalog of Rubro', read: 'How it was made', alt: 'The catalog of Rubro: a list of components on the left, a calendar in the middle and its controls on the right',
    },
    tried: {
      title: 'What it was tried on',
      html: `<p>This is a first version. It reads parts of Blood Native that are not promised to stay, so a new version of Blood Native can break it.</p>`,
      rows: [
        ['Linux and macOS', 'Everything but the phone, at every change', 'Tested', true],
        ['Windows', 'With the next version of Blood Native', 'Tested', true],
        ['Android', 'Expo Go on a Galaxy A07', 'Tested', true],
        ['iPhone', 'Nobody has tried it yet', 'Not tested', false],
      ],
    },
  }),

  introduction: (h) => ({
    title: 'Introduction',
    description: 'What Rubrica is, when it helps, and what it does not do.',
    lead: 'Rubrica makes a catalog of the components of a Blood Native app, from functions that you write in Blood.',
    html: `
<h2>What it is for</h2>
<p>A button has more states than the one on your screen: busy, disabled, with a text that needs three lines. To see them in the app, you have to bring the app to each one. In a catalog they are all one press away.</p>
<p>Each state is a <strong>story</strong>: a function with a name, which gives back the values of the component. From the same stories you get:</p>
<ul>
<li>${h.link('catalog/', 'a page in the browser')} that follows every save, with controls for the values</li>
<li>${h.link('phone/', 'the same list on your phone')}, in Expo Go</li>
<li>${h.link('testing/', 'a test of each story')}, for accessibility and for how it looks</li>
<li>${h.link('publishing/', 'a site')} to show the components to others</li>
</ul>
<h2>If you know Storybook</h2>
<p>This is that idea for Blood, and the words mean the same: a story, controls, actions. Stories are plain functions, and there is no configuration. Rubrica is a separate project, not made or approved by the people of Storybook.</p>
<h2>How it works</h2>
<p>${h.c('rubrica')} asks the compiler of Blood which functions in ${h.c('stories/')} are stories, writes a small app that shows them, and compiles it with the tools of Blood Native. The page of the catalog is written in Blood with ${h.web}. What it writes is in ${h.c('.rubrica/')}, which Git does not see.</p>
<h2>What it does not do</h2>
<ul>
<li>It shows only components of Blood Native, not those of blood-web.</li>
<li>It has no plugins, and no pages of text.</li>
<li>The browser shows the preview of Blood Native, not a phone. Look at what matters on a phone too.</li>
<li>${h.c('rubrica phone')} does not build an app that uses more packages of Blood than Blood Native.</li>
</ul>
<h2>The name</h2>
<p>In old books, a rubric was a title in red ink, which told the reader where something begins. Rubro is a red in Portuguese, and both words come from the same one in Latin.</p>`,
  }),

  installation: (h) => ({
    title: 'Installation',
    description: 'Add Rubrica to a Blood Native app, write the first story and open the catalog.',
    lead: 'Add the catalog to a Blood Native app that you already have.',
    html: `
${h.soon}
<h2>Requirements</h2>
<ul>
<li>${h.native} 0.2.2 or later, in an app that already compiles</li>
<li><a href="https://nodejs.org">Node</a> 22.13 or later</li>
<li>Chrome, only for ${h.c('rubrica test')}</li>
<li>Expo Go on your phone, only for ${h.c('rubrica phone')}</li>
</ul>
${h.note('Windows', `<p>Blood Native 0.2.2 from npm does not find Blood on Windows. Until its next version, install it from ${h.a('https://github.com/erkamyaman/blood-native', 'its repository')}, or use WSL.</p>`)}
<h2>First story</h2>
<p>In the folder of your app, install the package:</p>
${h.cmd('npm install --save-dev rubrica')}
<p>Then begin the stories of a component:</p>
${h.cmd('npx rubrica new . button')}
<p>This writes ${h.c('stories/button.blood')}, which already works. Open the catalog:</p>
${h.cmd('npx rubrica dev')}
<p>It is at ${h.c('http://localhost:4871')}. Put your own component in ${h.c('draw')} and save. The page changes by itself.</p>
<h2>What it adds</h2>
${h.tree(['stories/', ['button.blood', 'package.blood'], '.rubrica/'])}
<p>${h.c('stories/')} is yours, and goes into Git. ${h.c('.rubrica/')} is made again when it is needed, and keeps itself out of Git. Your app does not change: no file in ${h.c('src/')} knows about the catalog.</p>
<h2>Problems</h2>
<h3>The compiler is not found</h3>
<p>Rubrica uses the Blood that Blood Native uses. Ask it what is missing:</p>
${h.cmd('npx blood-native doctor')}
<h3>Chrome is not found</h3>
<p>Set ${h.c('CHROME_PATH')} to where it is, and run ${h.c('rubrica test')} again.</p>`,
  }),

  stories: (h) => ({
    title: 'Writing stories',
    description: 'State, stories, draw and messages: how a file of stories is written in Blood.',
    lead: 'A file in <code>stories/</code> has the stories of one component. This is a whole one.',
    html: `
${h.file('record')}
<h2>State</h2>
<p>${h.c('State')} is what the component is given. Each field with ${h.c('pub')} becomes a control in the catalog when its type is one of these:</p>
${h.table(['Type', 'Control'], [['<code>str</code>', 'A text'], ['<code>bool</code>', 'A switch'], ['Whole and decimal numbers', 'A number. One that does not fit the type is refused, and says why'], ['An <code>enum</code> whose cases hold nothing', 'A list to choose from']])}
<p>A field of another type is fine. The catalog says that it cannot be changed there.</p>
<h2>Stories</h2>
<p>Every ${h.c('pub fn')} that takes nothing and gives back a ${h.c('State')} is a story. Its name becomes the title: ${h.c('sold_out')} is shown as “Sold out”. The text above it, with ${h.c('///')}, is shown with it.</p>
<p>Write the states that are easy to forget: empty, busy, refused, a very long text.</p>
<h2>Draw</h2>
<p>${h.c('draw')} is the same as in an app. It calls your component with what is in the state.</p>
<p>${h.c('kit.page')} gives the component room and scrolls when letters are large. Leave it out for a component that is a whole screen.</p>
<h2>Components that remember</h2>
<p>With ${h.c('kit.Event')}, the catalog only lists what the component sends: ${h.c('.Did("add")')} is shown as “add”. When a component needs an answer, write your own ${h.c('Msg')} and ${h.c('on')}, as in an app:</p>
${h.code(`@derive(Eq)
pub enum Msg { Email(str), Check }

pub fn on(mut s: State, move msg: Msg, mut cmds: native.Cmds<Msg>) {
    match move msg {
        .Email(text) => { s.email = move text }
        .Check => { s.wrong = !s.email.contains("@") }
    }
}`, 'stories/field.blood')}
<p>The controls follow the state: what someone types in the story also changes in the panel.</p>
<h2>Folders</h2>
<p>${h.c('stories/forms/field.blood')} has the namespace ${h.c('stories.forms.field')}, and its stories are at ${h.c('forms/field/empty')}. What several files share can be a file of its own: one without stories is not shown.</p>`,
  }),

  catalog: (h) => ({
    title: 'In the browser',
    description: 'The catalog in the browser: search, controls, actions, links and errors.',
    lead: '<code>rubrica dev</code> opens the catalog and compiles again after every save.',
    html: `
${h.shot('catalog', 'The catalog with the stories of a record shop. A record is shown in the middle, and its controls are on the right', `This is the catalog of the shop on the home page. ${h.root('demo/', 'Open it')} and try it.`)}
<h2>Finding a story</h2>
<p>${h.k('Ctrl')} ${h.k('K')}, or ${h.k('⌘')} ${h.k('K')} on a Mac, goes to the search. The arrow keys go through the list, and ${h.k('Enter')} opens a story. The name of a component opens all of its stories side by side.</p>
<h2>Trying the limits</h2>
<p>The bar above the story changes what is around the component:</p>
<ul>
<li>light and dark mode</li>
<li>the direction of the text, for languages that are read from right to left</li>
<li>letters of 150% and 200%, as some people set on their phone</li>
<li>the width of the screen: 320, 393 and 768 points</li>
</ul>
<h2>Controls and actions</h2>
<p>Under Controls is every value of the story. Under Actions is what the component sent, the newest first. ${h.c('Reset')} brings back the values of the story, and ${h.c('Restart')} begins it again.</p>
<p>When you have found a state worth keeping, copy it: the panel writes it as a new story, in Blood.</p>
<h2>Links</h2>
<p>The address has the story, the settings and the values you changed. Send it, and someone else sees exactly the same:</p>
${h.plain('http://localhost:4871/?story=record/last_one&theme=dark&text=150&c.title=Wave')}
<h2>When something is wrong</h2>
${h.run('rubrica index', output.refused)}
<p>A component that does not compile shows the message of the compiler. The others go on working. If your app itself does not compile, the page keeps the last version that did, and says so.</p>
<p>A story runs apart from the page, so one that never ends does not take the page with it.</p>`,
  }),

  phone: (h) => ({
    title: 'On the phone',
    description: 'Open the stories of a Blood Native app in Expo Go, with a list, a search and links.',
    lead: '<code>rubrica phone</code> shows the same stories in Expo Go, with the real views of the system.',
    html: `
<h2>Open it</h2>
${h.cmd('npx rubrica phone')}
<p>Scan the code with Expo Go, as for any app with Expo. The phone shows the list of stories with a search. A save opens the same story again, from its beginning.</p>
<p>The names of components make it faster, as only those are compiled:</p>
${h.cmd('npx rubrica phone . button sheet')}
<h2>With a cable</h2>
<p>What comes after ${h.c('--')} goes to ${h.c('expo start')}:</p>
${h.cmd('npx rubrica phone . -- --localhost')}
<h2>A link to a story</h2>
<p>Every story has an address: the one that Expo shows, then ${h.c('/--/')} and the name of the story. Values can follow:</p>
${h.plain('exp://192.168.0.5:8081/--/record/last_one?title=Wave')}
<p>With Android and a cable, this opens it from the computer:</p>
${h.cmd('adb shell am start -d "exp://127.0.0.1:8081/--/record/last_one"')}
<h2>When a story does not compile</h2>
<p>The phone keeps the last version that worked, and the terminal shows the message of the compiler.</p>
<h2>Limits</h2>
<ul>
<li>It was tried with Android on a Galaxy A07, and not yet on an iPhone.</li>
<li>An app that uses more packages of Blood than Blood Native cannot be shown on the phone yet. In the browser it can.</li>
</ul>`,
  }),

  testing: (h) => ({
    title: 'Testing',
    description: 'Test every story for accessibility and for how it looks, and test what people do in Blood.',
    lead: '<code>rubrica test</code> opens every story in Chrome, in light and in dark mode, and looks for problems.',
    html: `
${h.cmd('npx rubrica test')}
<h2>What it checks</h2>
<ul>
<li>The story opens and answers.</li>
<li>${h.a('https://github.com/dequelabs/axe-core', 'axe-core')} finds no problem of accessibility.</li>
<li>It still looks like its picture, if you took one.</li>
<li>Your own tests in ${h.c('stories/')} pass.</li>
</ul>
${h.run('rubrica test', output.contrast)}
<p>Axe finds only a part of what can be wrong. It does not replace TalkBack or VoiceOver.</p>
<h2>Pictures</h2>
<p>Take a picture of every story:</p>
${h.cmd('npx rubrica test --update')}
<p>From then on, the test fails when a story looks different, and says where both pictures are:</p>
${h.run('rubrica test', output.looks)}
<p>The pictures are in ${h.c('stories/pictures')}, in one folder for each system, because each draws text in its own way. If the change is what you wanted, run ${h.c('--update')} again.</p>
<h2>What people do</h2>
<p>A press or a text is tested in Blood, in a file beside the stories. Its name ends in ${h.c('_tests.blood')}, and ${h.c('rubrica test')} runs it too:</p>
${h.code(`namespace stories.field

test "an email that is not one is refused" {
    let t = native.Test.open_in<State, Msg>(empty(), native.Env {}, draw, on)
    t.type_text("page/email/input", "ana")
    t.tap("page/check")
    assert t.app.state.wrong
}`, 'stories/field_tests.blood')}
<h2>A problem you accept</h2>
<p>Write the story and the rules in ${h.c('stories/accepted.json')}. This is the file of Rubro:</p>
${h.code(h.accepted, 'stories/accepted.json')}
<h2>In GitHub Actions</h2>
<p>The command ends with an error when something is wrong, so a step with ${h.c('npx rubrica test')} is enough. The runners with Ubuntu and macOS already have Chrome. Install Blood before it, as for your app.</p>`,
  }),

  publishing: (h) => ({
    title: 'Publishing',
    description: 'Write the catalog as files, and put it on Cloudflare Pages, GitHub Pages or another host.',
    lead: '<code>rubrica build</code> writes the catalog as files that any web server can show.',
    html: `
${h.cmd('npx rubrica build . --out site')}
<p>The catalog works in a folder of another site too, as its links are relative. It needs no server of its own.</p>
<h2>Cloudflare Pages</h2>
${h.cmd('npx wrangler pages deploy site --project-name my-catalog')}
<h2>GitHub Pages</h2>
<p>These are the steps of a workflow. ${h.a('https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages', 'GitHub explains')} the permissions around them:</p>
${h.code(`- run: npx rubrica build . --out site
- uses: actions/upload-pages-artifact@v3
  with: { path: site }
- uses: actions/deploy-pages@v4`, '.github/workflows/catalog.yml')}
<h2>What is in it</h2>
<p>Everyone with the address can see the stories, their names and their texts. The source code of your components is not there, but they are compiled into it. The catalog of Rubro has 2.5 MB before compression.</p>
${h.note('It is not built with mistakes', `<p>If a component does not compile, ${h.c('rubrica build')} says why and writes nothing. A page that was published before stays as it is.</p>`)}`,
  }),

  commands: (h) => ({
    title: 'Commands',
    description: 'Every command of rubrica and its options.',
    lead: 'The folder is the one with the <code>package.json</code> of your app. Without one, it is where you are.',
    html: `
<h2>All commands</h2>
${h.table(['Command', 'What it does'], [
  ['<code>rubrica new [folder] component</code>', 'Begins the stories of a component'],
  ['<code>rubrica dev [folder] [component...]</code>', 'Shows the catalog, again after every save'],
  ['<code>rubrica phone [folder] [component...]</code>', 'Shows the stories in Expo Go'],
  ['<code>rubrica test [folder] [component...]</code>', 'Opens every story and looks for problems'],
  ['<code>rubrica build [folder] [component...]</code>', 'Writes the catalog as a site'],
  ['<code>rubrica index [folder] [component...]</code>', 'Finds the stories and compiles them once'],
])}
<h2>Options</h2>
${h.table(['Option', 'For', 'What it does'], [
  ['<code>--port 4871</code>', '<code>dev</code>', 'The port of the page'],
  ['<code>--update</code>', '<code>test</code>', 'Takes new pictures to compare with'],
  ['<code>--out .rubrica/site</code>', '<code>build</code>', 'Where the files go'],
  ['<code>-- …</code>', '<code>phone</code>', 'What follows goes to <code>expo start</code>'],
])}
<h2>Only some components</h2>
<p>With names, only those components are compiled, which is faster in a large app. The folder has to come first:</p>
${h.cmd('npx rubrica dev . button field')}
<h2>Variables</h2>
${h.table(['Variable', 'What it does'], [
  ['<code>CHROME_PATH</code>', 'Where Chrome is, if it is not in a usual place'],
  ['<code>BLOOD_NATIVE</code>', 'A folder of Blood Native to use instead of the one of the app, to try a change in it'],
])}`,
  }),

  rubro: (h) => ({
    title: 'Case: Rubro',
    description: 'How the 36 components of Rubro became a catalog of 120 stories with Rubrica.',
    lead: `${h.a(h.site.rubro, 'Rubro')} is a library of UI components for Blood. Its native components are all in a catalog made with Rubrica.`,
    html: `
${h.shot('rubro', 'The catalog of Rubro with a calendar', `${h.a(h.site.rubroCatalog, 'Open the catalog')}, on the site of Rubro.`)}
<h2>What is there</h2>
<p>38 files with 120 stories: one for each of the 36 components, and two for their colors. They are ${h.a(h.site.rubroStories, 'in the repository of Rubro')}, and are good to copy from.</p>
<p>The simple ones are short. This is the whole file of the badge:</p>
${h.code(h.badge, 'stories/badge.blood')}
<h2>What they share</h2>
<p>All stories of Rubro stand on the same ground, in the color of its theme. That is one function in ${h.c('stories/look.blood')}, a file without stories, which the others call instead of ${h.c('kit.page')}:</p>
${h.code(h.look, 'stories/look.blood')}
<h2>What the test found</h2>
${h.run('rubrica test', output.rubro)}
<p>Rubro accepts two findings, one for the row with a switch and one for the open modal. They are written down in ${h.c('accepted.json')}, so a new one does not hide among them.</p>
<h2>What the phone showed</h2>
<p>On a Galaxy A07, a sheet that is already open when its screen appears stayed at the bottom edge. A sheet usually opens later, after a press, so this is easy to miss in an app. A story that begins with it open showed it at once. The catalog now waits a moment before it opens such a sheet.</p>
<h2>Do the same</h2>
<p>Begin with the component that you change most, and write one story for each state you had to look for by hand. ${h.link('stories/', 'Writing stories')} has the rest.</p>`,
  }),

  contributing: (h) => ({
    title: 'Contributing',
    description: 'How to run, test and change Rubrica.',
    lead: 'Fixes, ideas and questions are welcome, in English or Portuguese.',
    html: `
<h2>Set up</h2>
<p>You need Node 22.13 or later, Chrome, clang with lld, and ${h.a('https://blood-lang.org', 'Blood')} 0.0.28. Put the repository of Blood Native beside this one:</p>
${h.plain(`git clone ${h.site.bloodNative}
git clone ${h.site.repo}
npm ci --prefix blood-native
cd rubrica
npm ci
npm run page`)}
<p>${h.c('npm run page')} compiles the page of the catalog. Then try it with the example:</p>
${h.cmd('node bin/rubrica.mjs dev example')}
<h2>Where things are</h2>
${h.table(['Folder', 'What is in it'], [
  ['<code>kit/</code>', 'Blood that goes into the app with the stories: <code>kit.page</code>, the list of the phone, the reports'],
  ['<code>page/</code>', 'The page of the catalog, in Blood with blood-web'],
  ['<code>lib/</code>, <code>bin/</code>', 'The command: finds the stories, writes the app that shows them and runs the tools'],
  ['<code>example/</code>', 'The app that the tests use'],
  ['<code>site/</code>', 'This website. <code>site/demo</code> is the record shop'],
])}
<h2>Tests</h2>
${h.table(['Command', 'What it tests'], [
  ['<code>npm test</code>', 'Finding and writing, the page in Chrome, and the commands'],
  ['<code>npm run test:blood</code>', 'The app that shows the stories'],
  ['<code>npm run test:page</code>', 'The page, in Blood'],
  ['<code>npm run test:package</code>', 'Packs it and uses it in a new app. Needs the network'],
])}
<h2>What fits</h2>
<p>What a person decides on the page is written in Blood, not in JavaScript. There is no setting that nobody asked for. For something large, open an issue first, so that you do not write what will not fit.</p>
<h2>License</h2>
<p>MIT. The page contains parts of blood-web, also MIT.</p>`,
  }),

  changelog: () => ({ title: 'Changelog', description: 'Every version of Rubrica and what changed.', lead: 'Until 1.0, a minor version can change how stories are written.' }),

  missing: { title: 'Page not found', lead: 'There is nothing at this address.', home: 'Go to the home page', docs: 'Installation' },
}

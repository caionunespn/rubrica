// Os guias em português. `h` tem o que eles mostram: comandos, código, tabelas e imagens.
import { output } from './output.mjs'

export const pages = {
  home: (h) => ({
    title: 'Rubrica, um catálogo de componentes para Blood Native',
    description: 'Escreva cada estado de um componente do Blood Native como uma função pequena. O Rubrica mostra no navegador e no celular, e testa.',
    h1: 'Um catálogo de componentes para Blood Native',
    lead: `Escreva cada estado de um componente como uma função pequena em Blood. O <code>rubrica</code> mostra todos no navegador e no celular, deixa mudar os valores e testa um por um.`,
    first: 'Instalação', read: 'Escrever histórias',
    plate: {
      label: 'Um arquivo de histórias, e a história que ele mostra',
      controls: 'Cada campo é um controle. Mude um.',
      draw: 'O seu componente, igual ao do app.',
      live: 'A história escolhida', sent: 'O componente enviou:', nothing: 'nada ainda', open: 'Abrir no catálogo',
    },
    parts: [
      {
        title: 'As mesmas histórias no celular',
        html: `<p>O ${h.c('rubrica phone')} põe o catálogo no Expo Go, com lista e busca. Salve um arquivo, e a história que estava aberta abre de novo.</p><p>A lista também é escrita em Blood. Aqui ela roda no seu navegador: abra uma história e volte.</p>`,
        more: 'No celular', path: 'phone/', phone: true, phoneTitle: 'O catálogo do celular, com a lista de histórias',
      },
      {
        title: 'Toda história é um teste',
        html: `<p>O ${h.c('rubrica test')} abre cada história no modo claro e no escuro. Ele falha quando uma não responde, tem um problema de acessibilidade ou ficou diferente da foto.</p><p>Você não escreve nada para isso: as histórias bastam.</p>`,
        more: 'Testes', path: 'testing/', command: 'rubrica test', output: output.contrast, caption: 'Um resultado real: um preço antigo em um cinza difícil de ler.',
      },
      {
        title: 'Um erro fica onde está',
        html: `<p>Quando um componente não compila, as histórias dele mostram a mensagem do compilador, com o arquivo e a linha. Os outros componentes continuam funcionando.</p><p>O mesmo vale para uma história que para ou nunca termina.</p>`,
        more: 'No navegador', path: 'catalog/', command: 'rubrica index', output: output.refused, caption: 'Um campo com o nome errado em um componente. O outro continua bem.',
      },
    ],
    case: {
      title: 'O Rubro inteiro',
      html: `<p>O Rubro é uma biblioteca de componentes de interface para Blood Native. O catálogo dele é feito com o Rubrica: 36 componentes e as cores deles, em 120 histórias.</p>`,
      open: 'Abrir o catálogo do Rubro', read: 'Como foi feito', alt: 'O catálogo do Rubro: a lista de componentes à esquerda, um calendário no meio e os controles dele à direita',
    },
    tried: {
      title: 'Onde foi testado',
      html: `<p>Esta é uma primeira versão. Ela lê partes do Blood Native que podem mudar, então uma versão nova do Blood Native pode quebrar o Rubrica.</p>`,
      rows: [
        ['Linux e macOS', 'Tudo menos o celular, a cada mudança', 'Testado', true],
        ['Windows', 'Com a próxima versão do Blood Native', 'Testado', true],
        ['Android', 'Expo Go em um Galaxy A07', 'Testado', true],
        ['iPhone', 'Ninguém experimentou ainda', 'Não testado', false],
      ],
    },
  }),

  introduction: (h) => ({
    title: 'Introdução',
    description: 'O que é o Rubrica, quando ele ajuda e o que ele não faz.',
    lead: 'O Rubrica monta um catálogo dos componentes de um app em Blood Native, a partir de funções que você escreve em Blood.',
    html: `
<h2>Para que serve</h2>
<p>Um botão tem mais estados do que o que está na sua tela: ocupado, desabilitado, com um texto que precisa de três linhas. Para ver cada um no app, é preciso levar o app até lá. No catálogo, todos estão a um clique.</p>
<p>Cada estado é uma <strong>história</strong>: uma função com nome, que devolve os valores do componente. Das mesmas histórias saem:</p>
<ul>
<li>${h.link('catalog/', 'uma página no navegador')} que acompanha cada arquivo salvo, com controles para os valores</li>
<li>${h.link('phone/', 'a mesma lista no celular')}, no Expo Go</li>
<li>${h.link('testing/', 'um teste de cada história')}, da acessibilidade e da aparência</li>
<li>${h.link('publishing/', 'um site')} para mostrar os componentes a outras pessoas</li>
</ul>
<h2>Se você conhece o Storybook</h2>
<p>É a mesma ideia para Blood, e as palavras querem dizer o mesmo: história, controles, ações. As histórias são funções comuns, e não há nada para configurar. O Rubrica é um projeto separado, que não foi feito nem aprovado por quem faz o Storybook.</p>
<h2>Como funciona</h2>
<p>O ${h.c('rubrica')} pergunta ao compilador do Blood quais funções em ${h.c('stories/')} são histórias, escreve um app pequeno que mostra todas e compila com as ferramentas do Blood Native. A página do catálogo é escrita em Blood com ${h.web}. O que ele escreve fica em ${h.c('.rubrica/')}, que o Git não vê.</p>
<h2>O que ele não faz</h2>
<ul>
<li>Só mostra componentes do Blood Native, não os do blood-web.</li>
<li>Não tem plugins nem páginas de texto.</li>
<li>O navegador mostra a prévia do Blood Native, não um celular. O que importa no celular, veja também nele.</li>
<li>O ${h.c('rubrica phone')} não monta um app que usa outros pacotes de Blood além do Blood Native.</li>
</ul>
<h2>O nome</h2>
<p>Nos livros antigos, a rubrica era o título em tinta vermelha, que mostrava onde algo começa. Rubro é um vermelho, e as duas palavras vêm da mesma em latim.</p>`,
  }),

  installation: (h) => ({
    title: 'Instalação',
    description: 'Coloque o Rubrica em um app de Blood Native, escreva a primeira história e abra o catálogo.',
    lead: 'Coloque o catálogo em um app de Blood Native que você já tem.',
    html: `
${h.soon}
<h2>Requisitos</h2>
<ul>
<li>${h.native} 0.2.2 ou mais novo, em um app que já compila</li>
<li><a href="https://nodejs.org">Node</a> 22.13 ou mais novo</li>
<li>Chrome, só para o ${h.c('rubrica test')}</li>
<li>Expo Go no celular, só para o ${h.c('rubrica phone')}</li>
</ul>
${h.note('Windows', `<p>O Blood Native 0.2.2 do npm não encontra o Blood no Windows. Até a próxima versão, instale a partir do ${h.a('https://github.com/erkamyaman/blood-native', 'repositório dele')} ou use o WSL.</p>`)}
<h2>Primeira história</h2>
<p>Na pasta do seu app, instale o pacote:</p>
${h.cmd('npm install --save-dev rubrica')}
<p>Depois comece as histórias de um componente:</p>
${h.cmd('npx rubrica new . button')}
<p>Isso escreve ${h.c('stories/button.blood')}, que já funciona. Abra o catálogo:</p>
${h.cmd('npx rubrica dev')}
<p>Ele fica em ${h.c('http://localhost:4871')}. Coloque o seu componente em ${h.c('draw')} e salve. A página muda sozinha.</p>
<h2>O que ele acrescenta</h2>
${h.tree(['stories/', ['button.blood', 'package.blood'], '.rubrica/'])}
<p>A pasta ${h.c('stories/')} é sua e vai para o Git. A ${h.c('.rubrica/')} é refeita quando precisa e fica fora do Git sozinha. O seu app não muda: nenhum arquivo em ${h.c('src/')} sabe do catálogo.</p>
<h2>Problemas</h2>
<h3>O compilador não é encontrado</h3>
<p>O Rubrica usa o mesmo Blood que o Blood Native. Pergunte a ele o que falta:</p>
${h.cmd('npx blood-native doctor')}
<h3>O Chrome não é encontrado</h3>
<p>Diga onde ele está em ${h.c('CHROME_PATH')} e rode o ${h.c('rubrica test')} de novo.</p>`,
  }),

  stories: (h) => ({
    title: 'Escrever histórias',
    description: 'State, histórias, draw e mensagens: como se escreve um arquivo de histórias em Blood.',
    lead: 'Um arquivo em <code>stories/</code> tem as histórias de um componente. Este é um inteiro.',
    html: `
${h.file('record')}
<h2>State</h2>
<p>${h.c('State')} é o que o componente recebe. Cada campo com ${h.c('pub')} vira um controle no catálogo quando o tipo dele é um destes:</p>
${h.table(['Tipo', 'Controle'], [['<code>str</code>', 'Um texto'], ['<code>bool</code>', 'Uma chave de ligar'], ['Números inteiros e decimais', 'Um número. O que não cabe no tipo é recusado, com o motivo'], ['Um <code>enum</code> com casos que não guardam nada', 'Uma lista para escolher']])}
<p>Um campo de outro tipo também pode. O catálogo avisa que ele não muda por ali.</p>
<h2>Histórias</h2>
<p>Toda ${h.c('pub fn')} que não recebe nada e devolve um ${h.c('State')} é uma história. O nome dela vira o título: ${h.c('sold_out')} aparece como “Sold out”. O texto acima dela, com ${h.c('///')}, aparece junto.</p>
<p>Escreva os estados fáceis de esquecer: vazio, ocupado, recusado, um texto muito longo.</p>
<h2>Draw</h2>
<p>${h.c('draw')} é igual ao de um app. Ele chama o seu componente com o que está no estado.</p>
<p>${h.c('kit.page')} dá espaço em volta do componente e rola quando as letras são grandes. Deixe de fora se o componente é uma tela inteira.</p>
<h2>Componentes que lembram</h2>
<p>Com ${h.c('kit.Event')}, o catálogo só lista o que o componente envia: ${h.c('.Did("add")')} aparece como “add”. Quando o componente precisa de uma resposta, escreva o seu ${h.c('Msg')} e o seu ${h.c('on')}, como em um app:</p>
${h.code(`@derive(Eq)
pub enum Msg { Email(str), Check }

pub fn on(mut s: State, move msg: Msg, mut cmds: native.Cmds<Msg>) {
    match move msg {
        .Email(text) => { s.email = move text }
        .Check => { s.wrong = !s.email.contains("@") }
    }
}`, 'stories/field.blood')}
<p>Os controles acompanham o estado: o que alguém digita na história também muda no painel.</p>
<h2>Pastas</h2>
<p>${h.c('stories/forms/field.blood')} tem o namespace ${h.c('stories.forms.field')}, e as histórias dele ficam em ${h.c('forms/field/empty')}. O que vários arquivos usam pode ter um arquivo próprio: um sem histórias não aparece.</p>`,
  }),

  catalog: (h) => ({
    title: 'No navegador',
    description: 'O catálogo no navegador: busca, controles, ações, links e erros.',
    lead: 'O <code>rubrica dev</code> abre o catálogo e compila de novo a cada arquivo salvo.',
    html: `
${h.shot('catalog', 'O catálogo com as histórias de uma loja de discos. Um disco aparece no meio, e os controles dele à direita', `Este é o catálogo da loja da página inicial. ${h.root('demo/', 'Abra')} e experimente.`)}
<h2>Achar uma história</h2>
<p>${h.k('Ctrl')} ${h.k('K')}, ou ${h.k('⌘')} ${h.k('K')} no Mac, vai para a busca. As setas andam pela lista, e ${h.k('Enter')} abre uma história. O nome de um componente abre todas as histórias dele lado a lado.</p>
<h2>Testar os limites</h2>
<p>A barra acima da história muda o que está em volta do componente:</p>
<ul>
<li>modo claro e escuro</li>
<li>a direção do texto, para línguas que se leem da direita para a esquerda</li>
<li>letras de 150% e 200%, como muita gente usa no celular</li>
<li>a largura da tela: 320, 393 e 768 pontos</li>
</ul>
<h2>Controles e ações</h2>
<p>Em Controls ficam todos os valores da história. Em Actions fica o que o componente enviou, do mais novo para o mais antigo. ${h.c('Reset')} traz de volta os valores da história, e ${h.c('Restart')} começa ela de novo.</p>
<p>Quando achar um estado que vale guardar, copie: o painel o escreve como uma história nova, em Blood.</p>
<h2>Links</h2>
<p>O endereço guarda a história, os ajustes e os valores que você mudou. Envie, e a outra pessoa vê exatamente o mesmo:</p>
${h.plain('http://localhost:4871/?story=record/last_one&theme=dark&text=150&c.title=Wave')}
<h2>Quando algo está errado</h2>
${h.run('rubrica index', output.refused)}
<p>Um componente que não compila mostra a mensagem do compilador. Os outros continuam. Se o próprio app não compila, a página fica com a última versão boa e avisa.</p>
<p>A história roda separada da página, então uma que nunca termina não leva a página junto.</p>
<p>A página do catálogo está em inglês, também para quem lê este guia em português.</p>`,
  }),

  phone: (h) => ({
    title: 'No celular',
    description: 'Abra as histórias de um app de Blood Native no Expo Go, com lista, busca e links.',
    lead: 'O <code>rubrica phone</code> mostra as mesmas histórias no Expo Go, com as telas reais do sistema.',
    html: `
<h2>Abrir</h2>
${h.cmd('npx rubrica phone')}
<p>Leia o código com o Expo Go, como em qualquer app com Expo. O celular mostra a lista de histórias com uma busca. Ao salvar, a mesma história abre de novo, do começo.</p>
<p>Com os nomes dos componentes é mais rápido, porque só eles são compilados:</p>
${h.cmd('npx rubrica phone . button sheet')}
<h2>Pelo cabo</h2>
<p>O que vem depois de ${h.c('--')} vai para o ${h.c('expo start')}:</p>
${h.cmd('npx rubrica phone . -- --localhost')}
<h2>Um link para uma história</h2>
<p>Toda história tem um endereço: o que o Expo mostra, depois ${h.c('/--/')} e o nome da história. Os valores podem vir em seguida:</p>
${h.plain('exp://192.168.0.5:8081/--/record/last_one?title=Wave')}
<p>No Android, pelo cabo, isto abre a partir do computador:</p>
${h.cmd('adb shell am start -d "exp://127.0.0.1:8081/--/record/last_one"')}
<h2>Quando uma história não compila</h2>
<p>O celular fica com a última versão que funcionou, e o terminal mostra a mensagem do compilador.</p>
<h2>Limites</h2>
<ul>
<li>Foi testado no Android, em um Galaxy A07, e ainda não em um iPhone.</li>
<li>Um app que usa outros pacotes de Blood além do Blood Native ainda não aparece no celular. No navegador, aparece.</li>
</ul>`,
  }),

  testing: (h) => ({
    title: 'Testes',
    description: 'Teste a acessibilidade e a aparência de cada história, e em Blood o que as pessoas fazem.',
    lead: 'O <code>rubrica test</code> abre cada história no Chrome, no modo claro e no escuro, e procura problemas.',
    html: `
${h.cmd('npx rubrica test')}
<h2>O que ele confere</h2>
<ul>
<li>A história abre e responde.</li>
<li>O ${h.a('https://github.com/dequelabs/axe-core', 'axe-core')} não acha problema de acessibilidade.</li>
<li>Ela continua igual à foto, se você tirou uma.</li>
<li>Os seus próprios testes em ${h.c('stories/')} passam.</li>
</ul>
${h.run('rubrica test', output.contrast)}
<p>O axe acha só uma parte do que pode estar errado. Ele não substitui o TalkBack nem o VoiceOver.</p>
<h2>Fotos</h2>
<p>Tire uma foto de cada história:</p>
${h.cmd('npx rubrica test --update')}
<p>Daí em diante, o teste falha quando uma história muda de aparência e diz onde estão as duas fotos:</p>
${h.run('rubrica test', output.looks)}
<p>As fotos ficam em ${h.c('stories/pictures')}, uma pasta por sistema, porque cada um desenha o texto de um jeito. Se a mudança é a que você queria, rode ${h.c('--update')} de novo.</p>
<h2>O que as pessoas fazem</h2>
<p>Um toque ou um texto é testado em Blood, em um arquivo ao lado das histórias. O nome dele termina em ${h.c('_tests.blood')}, e o ${h.c('rubrica test')} roda também:</p>
${h.code(`namespace stories.field

test "an email that is not one is refused" {
    let t = native.Test.open_in<State, Msg>(empty(), native.Env {}, draw, on)
    t.type_text("page/email/input", "ana")
    t.tap("page/check")
    assert t.app.state.wrong
}`, 'stories/field_tests.blood')}
<h2>Um problema que você aceita</h2>
<p>Escreva a história e as regras em ${h.c('stories/accepted.json')}. Este é o do Rubro:</p>
${h.code(h.accepted, 'stories/accepted.json')}
<h2>No GitHub Actions</h2>
<p>O comando termina com erro quando algo está errado, então basta um passo com ${h.c('npx rubrica test')}. As máquinas com Ubuntu e macOS já têm o Chrome. Instale o Blood antes, como para o seu app.</p>`,
  }),

  publishing: (h) => ({
    title: 'Publicar',
    description: 'Escreva o catálogo como arquivos e coloque no Cloudflare Pages, no GitHub Pages ou em outro lugar.',
    lead: 'O <code>rubrica build</code> escreve o catálogo em arquivos que qualquer servidor de páginas mostra.',
    html: `
${h.cmd('npx rubrica build . --out site')}
<p>O catálogo também funciona em uma pasta de outro site, porque os links são relativos. Ele não precisa de um servidor próprio.</p>
<h2>Cloudflare Pages</h2>
${h.cmd('npx wrangler pages deploy site --project-name my-catalog')}
<h2>GitHub Pages</h2>
<p>Estes são os passos de um workflow. O ${h.a('https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages', 'GitHub explica')} as permissões em volta deles:</p>
${h.code(`- run: npx rubrica build . --out site
- uses: actions/upload-pages-artifact@v3
  with: { path: site }
- uses: actions/deploy-pages@v4`, '.github/workflows/catalog.yml')}
<h2>O que vai junto</h2>
<p>Quem tem o endereço vê as histórias, os nomes e os textos delas. O código dos seus componentes não está lá como texto, só compilado. O catálogo do Rubro tem 2,5 MB antes da compressão.</p>
${h.note('Com erro, nada é escrito', `<p>Se um componente não compila, o ${h.c('rubrica build')} diz o motivo e não escreve nada. A página publicada antes continua como está.</p>`)}`,
  }),

  commands: (h) => ({
    title: 'Comandos',
    description: 'Todos os comandos do rubrica e as opções deles.',
    lead: 'A pasta é a que tem o <code>package.json</code> do seu app. Sem ela, vale a pasta em que você está.',
    html: `
<h2>Todos os comandos</h2>
${h.table(['Comando', 'O que faz'], [
  ['<code>rubrica new [pasta] componente</code>', 'Começa as histórias de um componente'],
  ['<code>rubrica dev [pasta] [componente...]</code>', 'Mostra o catálogo, de novo a cada arquivo salvo'],
  ['<code>rubrica phone [pasta] [componente...]</code>', 'Mostra as histórias no Expo Go'],
  ['<code>rubrica test [pasta] [componente...]</code>', 'Abre cada história e procura problemas'],
  ['<code>rubrica build [pasta] [componente...]</code>', 'Escreve o catálogo como um site'],
  ['<code>rubrica index [pasta] [componente...]</code>', 'Acha as histórias e compila uma vez'],
])}
<h2>Opções</h2>
${h.table(['Opção', 'Para', 'O que faz'], [
  ['<code>--port 4871</code>', '<code>dev</code>', 'A porta da página'],
  ['<code>--update</code>', '<code>test</code>', 'Tira fotos novas para comparar'],
  ['<code>--out .rubrica/site</code>', '<code>build</code>', 'Onde ficam os arquivos'],
  ['<code>-- …</code>', '<code>phone</code>', 'O que vem depois vai para o <code>expo start</code>'],
])}
<h2>Só alguns componentes</h2>
<p>Com nomes, só esses componentes são compilados, o que é mais rápido em um app grande. A pasta vem primeiro:</p>
${h.cmd('npx rubrica dev . button field')}
<h2>Variáveis</h2>
${h.table(['Variável', 'O que faz'], [
  ['<code>CHROME_PATH</code>', 'Onde está o Chrome, se não for um lugar comum'],
  ['<code>BLOOD_NATIVE</code>', 'Uma pasta do Blood Native para usar no lugar da do app, para testar uma mudança nele'],
])}`,
  }),

  rubro: (h) => ({
    title: 'Caso: Rubro',
    description: 'Como os 36 componentes do Rubro viraram um catálogo de 120 histórias com o Rubrica.',
    lead: `O ${h.a(`${h.site.rubro}pt/`, 'Rubro')} é uma biblioteca de componentes de interface para Blood. Os componentes nativos dele estão todos em um catálogo feito com o Rubrica.`,
    html: `
${h.shot('rubro', 'O catálogo do Rubro com um calendário', `${h.a(h.site.rubroCatalog, 'Abra o catálogo')}, no site do Rubro.`)}
<h2>O que tem lá</h2>
<p>38 arquivos com 120 histórias: um para cada um dos 36 componentes e dois para as cores. Eles estão ${h.a(h.site.rubroStories, 'no repositório do Rubro')} e servem de modelo.</p>
<p>Os simples são curtos. Este é o arquivo inteiro do selo:</p>
${h.code(h.badge, 'stories/badge.blood')}
<h2>O que eles dividem</h2>
<p>Todas as histórias do Rubro ficam sobre o mesmo fundo, na cor do tema dele. É uma função em ${h.c('stories/look.blood')}, um arquivo sem histórias, que as outras chamam no lugar de ${h.c('kit.page')}:</p>
${h.code(h.look, 'stories/look.blood')}
<h2>O que o teste achou</h2>
${h.run('rubrica test', output.rubro)}
<p>O Rubro aceita dois achados, um da linha com chave de ligar e um do modal aberto. Eles estão escritos em ${h.c('accepted.json')}, e assim um novo não se esconde entre eles.</p>
<h2>O que o celular mostrou</h2>
<p>Em um Galaxy A07, uma janela que já nasce aberta junto com a tela ficava presa na beirada de baixo. Ela costuma abrir depois, com um toque, então é fácil não perceber em um app. Uma história que começa com ela aberta mostrou na hora. Agora o catálogo espera um instante antes de abrir uma janela assim.</p>
<h2>Faça o mesmo</h2>
<p>Comece pelo componente que você mais muda e escreva uma história para cada estado que você já teve de procurar à mão. ${h.link('stories/', 'Escrever histórias')} tem o resto.</p>`,
  }),

  contributing: (h) => ({
    title: 'Contribuir',
    description: 'Como rodar, testar e mudar o Rubrica.',
    lead: 'Correções, ideias e perguntas são bem-vindas, em português ou inglês.',
    html: `
<h2>Preparar</h2>
<p>Você precisa do Node 22.13 ou mais novo, do Chrome, do clang com lld e do ${h.a('https://blood-lang.org', 'Blood')} 0.0.28. Coloque o repositório do Blood Native ao lado deste:</p>
${h.plain(`git clone ${h.site.bloodNative}
git clone ${h.site.repo}
npm ci --prefix blood-native
cd rubrica
npm ci
npm run page`)}
<p>O ${h.c('npm run page')} compila a página do catálogo. Depois experimente com o exemplo:</p>
${h.cmd('node bin/rubrica.mjs dev example')}
<h2>Onde fica cada coisa</h2>
${h.table(['Pasta', 'O que tem'], [
  ['<code>kit/</code>', 'O Blood que vai para o app com as histórias: <code>kit.page</code>, a lista do celular, os avisos'],
  ['<code>page/</code>', 'A página do catálogo, em Blood com blood-web'],
  ['<code>lib/</code>, <code>bin/</code>', 'O comando: acha as histórias, escreve o app que as mostra e roda as ferramentas'],
  ['<code>example/</code>', 'O app que os testes usam'],
  ['<code>site/</code>', 'Este site. <code>site/demo</code> é a loja de discos'],
])}
<h2>Testes</h2>
${h.table(['Comando', 'O que testa'], [
  ['<code>npm test</code>', 'Achar e escrever, a página no Chrome e os comandos'],
  ['<code>npm run test:blood</code>', 'O app que mostra as histórias'],
  ['<code>npm run test:page</code>', 'A página, em Blood'],
  ['<code>npm run test:package</code>', 'Empacota e usa em um app novo. Precisa de internet'],
])}
<h2>O que cabe aqui</h2>
<p>O que se decide na página é escrito em Blood, não em JavaScript. Não há opção que ninguém pediu. Para algo grande, abra uma issue antes, para não escrever o que não vai caber.</p>
<h2>Licença</h2>
<p>MIT. A página contém partes do blood-web, que também é MIT.</p>`,
  }),

  changelog: () => ({ title: 'Mudanças', description: 'Todas as versões do Rubrica e o que mudou.', lead: 'Até a 1.0, uma versão menor pode mudar o jeito de escrever histórias.' }),

  missing: { title: 'Página não encontrada', lead: 'Não há nada neste endereço.', home: 'Ir para a página inicial', docs: 'Instalação' },
}

// CHANGELOG.md is in English. These are its lines.
export const changes = {
  '31 December 2026': '31 de dezembro de 2026',
  'The first version, with the commands `new`, `dev`, `phone`, `test`, `build` and `index`.': 'A primeira versão, com os comandos `new`, `dev`, `phone`, `test`, `build` e `index`.',
  'The page of the catalog has a search, controls for the values, what the component sent, light and dark mode, text from right to left, large letters and three widths.': 'A página do catálogo tem busca, controles para os valores, o que o componente enviou, modo claro e escuro, texto da direita para a esquerda, letras grandes e três larguras.',
  'The same stories open in Expo Go, with a list and a search.': 'As mesmas histórias abrem no Expo Go, com lista e busca.',
  'Every story is tested with axe-core, and compared with its picture if there is one.': 'Cada história é testada com o axe-core e comparada com a foto dela, se houver uma.',
}

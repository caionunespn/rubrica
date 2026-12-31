<h1 align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://rubrica-ui.pages.dev/brand/wordmark-dark.svg"><img src="https://rubrica-ui.pages.dev/brand/wordmark-light.svg" alt="Rubrica" width="280"></picture></h1>

<p align="center">Um catálogo de componentes para <a href="https://github.com/erkamyaman/blood-native">Blood Native</a>.<br>Escreva cada estado de um componente como uma função pequena em Blood, e veja, mude e teste no navegador e no celular.</p>

<p align="center"><a href="https://rubrica-ui.pages.dev/pt/"><b>Documentação</b></a> · <a href="https://rubrica-ui.pages.dev/demo/">Demonstração</a> · <a href="https://rubro-ui.pages.dev/stories/">O catálogo do Rubro</a> · <a href="CHANGELOG.md">Mudanças</a> · <a href="CONTRIBUTING.md">Contribuir</a> · <a href="README.md">English</a></p>

<p align="center"><a href="https://rubrica-ui.pages.dev/demo/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="https://rubrica-ui.pages.dev/shots/catalog-light.png"><img src="https://rubrica-ui.pages.dev/shots/demo.webp" alt="O catálogo de uma loja de discos: uma história é escolhida na lista, o título e o estoque mudam nos controles, e o modo passa de claro para escuro" width="100%"></picture></a></p>

## Começar

Na pasta de um app em Blood Native:

```sh
npm install --save-dev rubrica
npx rubrica new . button
npx rubrica dev
```

O `new` escreve `stories/button.blood`, que já funciona. Coloque o seu componente no `draw`, e o catálogo acompanha cada arquivo salvo. Não há nada para configurar.

> [!WARNING]
> O Rubrica ainda não está no npm, e esta é a primeira versão. Ele lê partes do Blood Native que podem mudar, então uma versão nova do Blood Native pode quebrar o Rubrica. O [CHANGELOG](CHANGELOG.md) lista cada mudança.

## Uma história

```blood
namespace stories.button

/// Cada campo `pub` é um controle.
pub struct State {
    pub label: str = "Salvar"
    pub kind: app.ButtonKind = .Primary
}

/// A ação principal de uma tela.
pub fn primary() -> State { State {} }

pub fn danger() -> State { State { label: "Apagar", kind: .Danger } }

pub fn draw(s: State, mut v: native.View<kit.Event>) {
    kit.page(mut v) { v => app.button(mut v, "button", s.label, s.kind, .Did("press")) }
}
```

Toda `pub fn` que devolve um `State` é uma história. [Escrever histórias](https://rubrica-ui.pages.dev/pt/stories/) tem o resto: os tipos que ganham controle, os componentes que lembram algo e as pastas.

## O que sai dela

- **Um catálogo no navegador.** Busca, um controle para cada valor e o que o componente enviou. Modo claro e escuro, texto da direita para a esquerda, letras grandes e três larguras. O endereço guarda tudo, então o link abre exatamente o que você vê.
- **As mesmas histórias no celular.** O `rubrica phone` mostra todas no Expo Go, com lista e busca. Cada história tem um link próprio.
- **Um teste de cada história.** O `rubrica test` procura problemas de acessibilidade com o [axe-core](https://github.com/dequelabs/axe-core) e compara cada história com a foto dela, se você tirou uma. Os seus testes em Blood rodam junto.
- **Um site.** O `rubrica build` escreve o catálogo em arquivos para qualquer servidor de páginas.
- **Erros que ficam onde estão.** Um componente que não compila mostra a mensagem do compilador, e os outros continuam.

## Feito com o Rubrica

O [Rubro](https://github.com/caionunespn/rubro), uma biblioteca de componentes de interface, tem todos os seus componentes de Blood Native em [um catálogo](https://rubro-ui.pages.dev/stories/): 36 componentes e as cores deles, em 120 histórias. [Como foi feito](https://rubrica-ui.pages.dev/pt/rubro/).

<a href="https://rubro-ui.pages.dev/stories/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://rubrica-ui.pages.dev/shots/rubro-dark.png"><img src="https://rubrica-ui.pages.dev/shots/rubro-light.png" alt="O catálogo do Rubro, com um calendário" width="100%"></picture></a>

## Comandos

| Comando | O que faz |
| --- | --- |
| `rubrica new [pasta] componente` | Começa as histórias de um componente |
| `rubrica dev [pasta] [componente...]` | Mostra o catálogo, de novo a cada arquivo salvo |
| `rubrica phone [pasta] [componente...]` | Mostra as histórias no Expo Go |
| `rubrica test [pasta] [componente...]` | Abre cada história, no claro e no escuro, e procura problemas. `--update` tira fotos novas |
| `rubrica build [pasta] --out site` | Escreve o catálogo como um site |
| `rubrica index [pasta]` | Acha as histórias e compila uma vez |

Com os nomes dos componentes, só eles são compilados, o que é mais rápido: `rubrica dev . button`.

## Requisitos

| | |
| --- | --- |
| Blood Native | 0.2.2 ou mais novo |
| Node | 22.13 ou mais novo |
| Chrome | Só para o `rubrica test` |
| Expo Go | Só para o `rubrica phone` |
| Testado em | Linux e macOS a cada mudança, Windows com a próxima versão do Blood Native e um Galaxy A07 com Android |
| Não testado em | iPhone |

No Windows, o Blood Native 0.2.2 do npm não encontra o Blood. Até a próxima versão, instale a partir do repositório dele ou use o WSL.

## O que ele não faz

- Só mostra componentes do Blood Native, não os do blood-web.
- Não tem plugins nem páginas de texto.
- O navegador mostra a prévia do Blood Native, não um celular, e a foto de uma história é a do navegador.
- O `rubrica phone` não monta um app que usa outros pacotes de Blood além do Blood Native.
- O axe acha só uma parte do que pode estar errado. Ele não substitui o TalkBack nem o VoiceOver.

## Contribuir

Correções, ideias e perguntas são bem-vindas, em português ou inglês. Os passos estão [no site](https://rubrica-ui.pages.dev/pt/contributing/) e, em inglês, no [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença

[MIT](LICENSE). A página do catálogo contém partes do blood-web, também MIT, listadas em [page/NOTICE](page/NOTICE). O Rubrica não faz parte do Blood Native, do blood-web nem do Storybook.

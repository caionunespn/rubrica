# rubrica

Um catálogo dos componentes de um app feito com [Blood Native](https://github.com/erkamyaman/blood-native). Você escreve cada estado de um componente como uma função pequena em Blood. O `rubrica` mostra todos no navegador e no celular, deixa você mexer neles e testa cada um. [English](README.md)

> [!WARNING]
> Esta é a primeira versão. Ela usa partes do Blood Native que podem mudar, então uma versão nova dele pode quebrar o catálogo. Foi testado com o código da 0.2.2 e da 0.2.3, que ainda não está no npm.

## Começar

Na pasta do seu app:

```sh
npm install --save-dev rubrica
npx rubrica new . button
npx rubrica dev
```

O `new` cria `stories/button.blood`, que já funciona. Coloque o seu componente no `draw` e o catálogo acompanha cada vez que você salva. Não há nada para configurar.

Você precisa do Node 22.13 e do que o Blood Native já pede para compilar. O `test` também precisa do Chrome.

No Windows, o Blood Native 0.2.2 do npm não encontra o Blood. Até sair a próxima versão, instale pelo repositório dele.

## Uma história

```blood
namespace stories.button

/// Cada campo `pub` vira um controle.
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

- Uma `pub fn` que não recebe nada e devolve um `State` é uma história. O texto acima dela aparece junto.
- Um campo `str`, `bool`, número ou `enum` sem dados pode ser mudado no catálogo.
- `kit.Event` serve para o componente que só precisa mostrar o que envia. Para um que guarda algo, escreva o seu `Msg` e o seu `on`, como em um app.
- `kit.page` dá espaço em volta. Não use em um componente que é a tela inteira.

## Comandos

| Comando | O que faz |
| --- | --- |
| `rubrica new [pasta] componente` | Começa as histórias de um componente |
| `rubrica dev [pasta] [componente...]` | Mostra o catálogo e atualiza quando você salva |
| `rubrica phone [pasta] [componente...]` | Mostra as histórias no Expo Go, com lista e busca |
| `rubrica test [pasta] [componente...]` | Abre cada história, no claro e no escuro, e procura problemas |
| `rubrica test --update` | Tira fotos novas para comparar |
| `rubrica build [pasta] --out site` | Grava o catálogo como arquivos para qualquer servidor |
| `rubrica index [pasta]` | Encontra as histórias e compila uma vez |

Com os nomes dos componentes, só eles são compilados, o que é mais rápido: `rubrica dev . button`.

## No navegador

- O endereço guarda a história, os ajustes e os valores mudados. Quem abre o link vê o mesmo que você.
- O nome de um componente abre todas as histórias dele lado a lado.
- O que você mudou nos controles pode ser copiado como uma história nova, em Blood.
- Uma história que trava não derruba a página. A que não compila mostra a mensagem do compilador, e as outras continuam.

O navegador mostra a prévia do Blood Native, não um celular.

## No celular

```sh
npx rubrica phone . button sheet
```

O que vem depois de `--` vai para o `expo start`. Pelo cabo: `npx rubrica phone . -- --localhost`.

Cada história tem um link: o endereço que o Expo mostra, depois `/--/` e o nome dela, com valores se quiser: `exp://192.168.0.5:8081/--/button/primary?label=Oi`. Se uma história não compila, o celular continua com a última versão boa. Ao salvar, a mesma história abre de novo, do começo.

## Testes

O `rubrica test` falha quando uma história não responde, quando o [axe-core](https://github.com/dequelabs/axe-core) acha um problema de acessibilidade ou quando ela ficou diferente da foto. As fotos são opcionais e ficam em `stories/pictures`, uma pasta por sistema, porque cada um desenha o texto de um jeito.

O que a pessoa faz com o componente é testado em Blood, em um arquivo ao lado das histórias, e o `rubrica test` roda também:

```blood
namespace stories.field

test "an email that is not one is refused" {
    let t = native.Test.open_in<State, Msg>(empty(), native.Env {}, draw, on)
    t.type_text("page/email/input", "ana")
    t.tap("page/check")
    assert t.app.state.wrong
}
```

Um problema que você aceita vai em `stories/accepted.json`, com a história e as regras: `{ "item/switch": ["nested-interactive"] }`. O axe acha só uma parte do que pode estar errado. Nada disso substitui o TalkBack ou o VoiceOver.

## O que ele não faz

- Só Blood Native. Componentes de blood-web não aparecem.
- Não tem plugins nem páginas de texto.
- A foto de uma história é a do navegador, não a do iOS ou do Android.
- O `rubrica phone` não monta um app que usa outros pacotes de Blood além do Blood Native.

Nos livros antigos, as rubricas eram os títulos em tinta vermelha.

Licença MIT. A página contém partes do blood-web, veja [page/NOTICE](page/NOTICE).

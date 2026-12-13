# Bruno Fernandes — Portfólio

[Portfólio e currículo de Bruno Fernandes](https://bnohandz.github.io/). A página usa HTML, CSS Grid e módulos JavaScript nativos. O GitHub Pages pode servir o conteúdo da raiz sem etapa de compilação.

Esta versão se inspira nas gravuras japonesas ukiyo-e. O avatar aparece ao lado do nome, sobre uma marca d’água de tigre. As linhas de corrente, a textura de papel e as escamas em SVG se repetem nas seções do currículo. Ondas emolduram o rodapé.

## Visualização local

Na raiz do repositório, use um servidor HTTP estático para que o navegador carregue os módulos. Com Node.js e npm instalados, execute

```sh
npx serve . -l 4173
```

Abra [localhost:4173](http://localhost:4173/). Outra opção é abrir o `index.html` da raiz com Live Server no VS Code.

## Manutenção

- Edite o currículo e os links em `index.html`. Os blocos `details` de experiência também funcionam com JavaScript desativado.
- Para incluir outro projeto, duplique o link `.project` dentro de `#projetos` e atualize o endereço, a prévia, o título e o texto alternativo. A pasta `bikcraft/` é independente.
- A paleta, a tipografia e o grid ficam em `css/global.css`. O arquivo `css/style.css` reúne os estilos de cada seção.
- A abertura usa o avatar `img/Perfil.webp` e a imagem fornecida em `img/tigre.webp`. A transparência, a máscara e o enquadramento da marca d’água ficam em `css/introducao.css`. A gravura de ondas foi gerada com ImageGen e tem duas resoluções em `img/`.
- `js/script.js` controla o menu, as experiências, as competências e o horário de São Paulo. `js/movimento.js` coordena as entradas, as ondulações por toque ou mouse, a pausa e o comportamento fora da tela.
- `js/escultura.js` anima o B caligráfico no selo do cabeçalho. Cada traço em `index.html` define o caminho da pena, a largura da máscara e o intervalo de desenho em milissegundos. A letra aparece completa sem JavaScript e com movimento reduzido.
- As fontes variáveis [Cormorant Garamond](./fonts/cormorant-garamond-license.txt) e [DM Sans](./fonts/dm-sans-license.txt) são servidas localmente sob a SIL Open Font License.

## Verificação rápida

Em telas estreitas e largas, teste as âncoras, o enquadramento do retrato, a pausa e as três categorias de competências. Abra cada experiência pelo teclado e pressione Esc para voltar. Verifique também a página com movimento reduzido e o acesso ao [Bikcraft](./bikcraft/index.html).

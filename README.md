# Boletins clínicos ACP

Site público do DCS (Departamento Clínico e de Saúde) do Atlético Clube de Portugal. Apresenta a edição mais recente e o arquivo dos boletins já publicados.

## Atualizar a edição

Em cada novo boletim, usar a designação institucional **DCS (Departamento Clínico e de Saúde)** em HTML, no PDF e na imagem para WhatsApp. Aplicar a designação também aos cabeçalhos e rodapés que identificam o departamento.

O modelo aprovado no treino de 2 de janeiro de 2027 é partilhado pela página inicial, a ficha HTML de cada edição e a impressão A4. O modelo está em `ferramentas/modelo-boletim.html` e a folha de estilo em `assets/boletim/boletim.css`.

1. Preparar um JSON da edição com a estrutura do objeto `boletim` em `#registos-acp` no `index.html`. Indicar a sessão, o microciclo e os dados confirmados do próximo jogo, incluindo hora, recinto e emblemas. Atualizar as quatro contagens do plantel. A propriedade `saudacao` é opcional e corresponde à ocasião dessa edição.
2. Conservar dorsal, retrato e nome de cada atleta. Começar o diagnóstico por maiúscula. A coluna **Data** usa `AAAA/MM/DD` e indica a primeira menção documentada da situação. Em **RCEO**, usar a jornada prevista (`L3Jx`) ou «A definir» para quem está fora do treino. Para condicionados e informação extra, usar «Disponível». A legenda inclui apenas as definições de PRI e RCEO.
3. Na cópia de trabalho, executar `python3 ferramentas/publicar_boletim.py . edicao.json --prever`. Servir a raiz com `python3 -m http.server`, abrir a ficha HTML datada, imprimir em PDF A4 e exportar o JPEG a partir desse PDF. Validar o conteúdo e a paginação.
4. Executar `python3 ferramentas/publicar_boletim.py . edicao.json --pdf aprovado.pdf --jpeg aprovado.jpg`. O comando atualiza a página inicial e o arquivo, grava o HTML, o PDF e o JPEG em `boletins/` e conserva as ligações datadas das edições anteriores.
5. Incluir os ficheiros da edição e a página inicial no mesmo commit em `main`. Confirmar em produção a edição, as ligações do calendário e os dois downloads diretos.

O site é estático. O `netlify.toml` indica a raiz do repositório como pasta de publicação. Para pré-visualizar no computador, servir essa pasta e abrir o endereço local no navegador.

Fotografia do Estádio da Tapadinha por [Hmf Costa](https://commons.wikimedia.org/wiki/File:Estadio-da-tapadinha_001.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Enquadramento adaptado no site.


## Boletins de jogo

Publicar o **Boletim de Aptidão Pré Match** na secção Boletins a partir da avaliação do fisioterapeuta anterior à divulgação da convocatória. Associar a edição ao jogo e conservar a data da avaliação e a autoria indicadas no documento. Cruzar a aptidão registada com a lista de convocados. Quando chegar o boletim pós-jogo, arquivá-lo como uma edição própria do mesmo jogo. Preservar cada edição, incluindo quando coincidem na data. Fazer o commit da página e do ficheiro de cada edição em `main` e confirmar a publicação no Netlify, como para os boletins clínicos.

As fichas Pré-Match e Pós-Match apresentam em HTML o plantel tal como consta da imagem de origem. Manter a ordem, os nomes, os estados, os campos vazios e a redação de cada observação. O Pré-Match conserva o tempo sugerido. O Pós-Match conserva o campo de dor/lesão. A convocatória permanece acessível por ligação separada. Usar a identidade visual do boletim clínico, imprimir apenas a ficha selecionada e disponibilizar ligações públicas diretas ao PDF e ao JPEG da mesma edição.

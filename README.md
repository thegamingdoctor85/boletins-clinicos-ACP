# Boletins clínicos ACP

Site público do DCS (Departamento Clínico e de Saúde) do Atlético Clube de Portugal. Apresenta a edição mais recente e o arquivo dos boletins já publicados.

## Atualizar a edição

Em cada novo boletim, usar a designação institucional **DCS (Departamento Clínico e de Saúde)** em HTML, no PDF e na imagem para WhatsApp. Aplicar a designação também aos cabeçalhos e rodapés que identificam o departamento.

1. Preparar o JPEG final e confirmar a data e o conteúdo para divulgação.
2. Gerar a página atualizada com `ferramentas/atualizar_site_acp.py` (Python com Pillow). O programa recebe a pasta atual do site, o JPEG e uma pasta de saída nova.
3. Colocar a página e o novo JPEG em `boletins/` no mesmo commit à branch `main`. Conservar os JPEG das edições anteriores para manter o arquivo.
4. Confirmar que o Netlify publicou o commit e que a página abre a edição correta.

O site é estático. O `netlify.toml` indica a raiz do repositório como pasta de publicação e o site não precisa de um comando de compilação. Para pré-visualizar no computador, abrir `index.html` no navegador.

Fotografia do Estádio da Tapadinha por [Hmf Costa](https://commons.wikimedia.org/wiki/File:Estadio-da-tapadinha_001.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Enquadramento adaptado no site.


## Boletins de jogo

Publicar o **Boletim de Aptidão Pré Match** na secção Boletins a partir da avaliação do fisioterapeuta anterior à divulgação da convocatória. Associar a edição ao jogo e conservar a data da avaliação e a autoria indicadas no documento. Cruzar a aptidão registada com a lista de convocados. Quando chegar o boletim pós-jogo, arquivá-lo como uma edição própria do mesmo jogo. Preservar cada edição, incluindo quando coincidem na data. Fazer o commit da página e do ficheiro de cada edição em `main` e confirmar a publicação no Netlify, como para os boletins clínicos.

As fichas Pré-Match e Pós-Match apresentam em HTML o plantel tal como consta da imagem de origem. Manter a ordem, os nomes, os estados, os campos vazios e a redação de cada observação. O Pré-Match conserva o tempo sugerido. O Pós-Match conserva o campo de dor/lesão. A convocatória permanece acessível por ligação separada. Usar a identidade visual do boletim clínico, imprimir apenas a ficha selecionada e disponibilizar ligações públicas diretas ao PDF e ao JPEG da mesma edição.

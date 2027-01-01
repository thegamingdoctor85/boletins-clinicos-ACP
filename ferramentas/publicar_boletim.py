"""Gera o HTML de uma edição e publica os ficheiros aprovados na cópia local do microsite."""

import argparse
from datetime import date, time
from html import escape
import json
from pathlib import Path, PurePosixPath
import re
from string import Template


MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
DIAS = "Segunda-feira Terça-feira Quarta-feira Quinta-feira Sexta-feira Sábado Domingo".split()
GRUPOS = [
    ("fora", "out", "Fora do treino"),
    ("condicionados", "lim", "Condicionados"),
    ("extra", "extra", "Informação extra"),
]
CONTAGENS = [
    ("sem_restricoes", "ok", "Sem restrições"), ("condicionados", "limited", "Condicionados"),
    ("fora_do_treino", "absent", "Fora do treino"), ("plantel", "total", "Atletas no plantel"),
]
REGISTOS = re.compile(r'(<script type="application/json" id="registos-acp">)(.*?)(</script>)', re.S)
EDICAO_ATUAL = re.compile(r'<li><a href="#boletim"><strong>Boletim Clínico</strong>.*?</a></li>', re.S)


def recurso(caminho):
    p = PurePosixPath(caminho)
    if p.is_absolute() or ".." in p.parts or p.parts[:1] not in (("assets",), ("boletins",)):
        raise ValueError(f"Recurso fora do microsite: {caminho}")
    return "/" + escape(str(p), quote=True)


def imagem(caminho, descricao=""):
    return f'<img src="{recurso(caminho)}" alt="{escape(descricao)}">'


def hora(valor):
    return time.fromisoformat(valor).strftime("%Hh%M")


def linha(atleta, plantel, grupo):
    ficha = plantel[atleta["id"]]
    nome = escape(atleta.get("nome") or ficha["nome"])
    dorsal = ficha.get("dorsal")
    numero = "" if dorsal is None else f'<span class="bc-number">{int(dorsal)}</span>'
    foto = imagem(ficha["foto"]) if ficha.get("foto") else ""
    diagnostico = atleta["diagnostico"].strip()
    diagnostico = escape(diagnostico[:1].upper() + diagnostico[1:])
    inicio = atleta.get("inicio")
    data = "A confirmar"
    if inicio:
        dia = date.fromisoformat(inicio.replace("/", "-"))
        data = f'<time datetime="{dia.isoformat()}">{dia:%Y/%m/%d}</time>'
    rceo = escape(atleta.get("rceo") or "A definir") if grupo == "fora" else "Disponível"
    return f'''<tr>
  <th scope="row" class="bc-player-th"><div class="bc-player">{numero}{foto}<span>{nome}</span></div></th>
  <td class="bc-dx"><span class="bc-label">Situação clínica</span>{diagnostico}</td>
  <td class="bc-date"><span class="bc-label">Data</span>{data}</td>
  <td class="bc-note"><span class="bc-label">Nota clínica</span>{escape(atleta["nota"])}</td>
  <td class="bc-availability"><span class="bc-label">RCEO</span>{rceo}</td>
</tr>'''


def grupo_html(chave, cor, titulo, edicao, plantel):
    linhas = "\n".join(linha(atleta, plantel, chave) for atleta in edicao["linhas"][chave])
    conteudo = '<p class="bc-empty">Nada a acrescentar.</p>'
    if linhas:
        conteudo = f'''<table aria-label="{titulo}">
  <colgroup><col class="bc-col-player"><col class="bc-col-dx"><col class="bc-col-date"><col class="bc-col-note"><col class="bc-col-rceo"></colgroup>
  <thead><tr><th scope="col">Atleta</th><th scope="col">Diagnóstico /<br>situação clínica</th><th scope="col">Data</th><th scope="col">Nota clínica</th><th scope="col">RCEO</th></tr></thead>
  <tbody>{linhas}</tbody></table>'''
    if chave == "extra" and edicao.get("notaGeral"):
        conteudo += f'<p class="bc-empty">{escape(edicao["notaGeral"])}</p>'
    return f'<section class="bc-section bc-{cor}"><h3>{titulo}</h3>{conteudo}</section>'


def jogo_html(jogo):
    if not jogo:
        return "", ""
    dia = date.fromisoformat(jogo["data"])
    equipas = jogo["equipas"]
    nomes = " · ".join(escape(e["nome"]) for e in equipas)
    identificacoes = [
        f'<span class="bc-team">{imagem(e["emblema"]) if e.get("emblema") else ""}{escape(e["nome"])}</span>'
        for e in equipas
    ]
    duelo = '<span class="bc-versus" aria-label="contra">×</span>'.join(identificacoes)
    competicao = " · ".join(escape(jogo[k]) for k in ("competicao", "jornada") if jogo.get(k))
    data_hora = f'{dia}T{time.fromisoformat(jogo["hora"]):%H:%M}'
    quando = f'<time datetime="{data_hora}">{DIAS[dia.weekday()]}, {dia:%d/%m} · {hora(jogo["hora"])}</time>'
    local = escape(jogo["local"])
    faixa = f'''<section class="bc-match" aria-label="Próximo jogo">
      <div><p class="bc-over">Próximo jogo · {competicao}</p><div class="bc-teams">{duelo}</div></div>
      <div class="bc-match-when"><strong>{quando}</strong><p class="bc-detail">{local}</p></div></section>'''
    cartao = f'''<section class="card"><header class="card-header"><h2>Jogo de referência</h2></header>
      <div class="card-body"><h3>{nomes}</h3><p class="subtle">{competicao} · {quando}</p><p>{local}</p>
      <div class="actions"><a class="action" href="#mesociclos/{dia:%Y-%m}/{dia}">Ver calendário</a></div></div></section>'''
    return faixa, cartao


def bloco(pagina, nome, conteudo):
    inicio, fim = f"<!-- {nome}:inicio -->", f"<!-- {nome}:fim -->"
    antes, separador, resto = pagina.partition(inicio)
    anterior, final, depois = resto.partition(fim)
    if not separador or not final or inicio in anterior or inicio in depois or fim in depois:
        raise ValueError(f"Marcadores inválidos na página: {nome}")
    return antes + inicio + "\n" + conteudo + "\n" + fim + depois


def publicar(site, edicao, pdf, jpeg, prever):
    indice = site / "index.html"
    pagina = indice.read_text(encoding="utf-8")
    registos = json.loads(REGISTOS.search(pagina)[2])
    anterior = registos["boletim"]
    dia = date.fromisoformat(edicao["data"])
    if not prever and edicao["data"] < anterior["data"]:
        raise ValueError("A edição é anterior à que está em destaque.")
    base = f"boletins/BC_{dia}_Boletim_Clinico_ACP_Treino"
    edicao.update(html=base+".html", pdf=base+".pdf", jpeg=base+"_WhatsApp.jpg")
    html_url, pdf_url, jpeg_url = (recurso(edicao[k]) for k in ("html", "pdf", "jpeg"))
    curta = dia.strftime("%d/%m/%Y")
    longa = f"{DIAS[dia.weekday()]}, {dia.day} de {MESES[dia.month-1]} de {dia.year}"
    local = escape(edicao["local"])
    hora_sessao = hora(edicao["hora"])
    treino = f'{hora_sessao} · {local}'
    faixa, cartao_jogo = jogo_html(edicao.get("jogo"))
    contagens = "".join(
        f'<div class="bc-metric bc-{cor}"><b>{int(edicao["contagens"][chave])}</b><span>{titulo}</span></div>'
        for chave, cor, titulo in CONTAGENS
    )
    grupos = "\n".join(grupo_html(*grupo, edicao, registos["plantel"]) for grupo in GRUPOS)
    saudacao = ""
    if mensagem := edicao.get("saudacao"):
        saudacao = (f'<aside class="bc-postcard" aria-label="Mensagem do DCS"><div class="bc-wishes">'
                    f'<h3>{escape(mensagem["titulo"])}</h3><p>{escape(mensagem["texto"])}</p></div>'
                    f'{imagem(mensagem["imagem"])}</aside>')
    modelo = Template(Path(__file__).with_name("modelo-boletim.html").read_text(encoding="utf-8"))
    artigo = modelo.substitute(data_curta=curta, epoca=escape(edicao["epoca"]), dia=DIAS[dia.weekday()],
                               instante=f'{dia}T{time.fromisoformat(edicao["hora"]):%H:%M}',
                               data_titulo=f'{dia:%d} {MESES[dia.month-1][:3].upper()} {dia.year}',
                               hora=hora_sessao, local=local, jogo=faixa, contagens=contagens,
                               grupos=grupos, saudacao=saudacao)
    pdf_download = f'<a href="{pdf_url}" download>Descarregar PDF</a>'
    jpeg_download = f'<a href="{jpeg_url}" download>Descarregar imagem</a>'
    imprimir = '<button type="button" id="imprimir-boletim">Imprimir</button>'
    folha = artigo.replace('<h2 class="bc-title">Boletim clínico</h2>', '<h1 class="bc-title">Boletim clínico</h1>')
    documento = f'''<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><title>Boletim clínico · {curta} · Atlético CP</title>
<link rel="stylesheet" href="/assets/boletim/boletim.css"><script src="/assets/boletim/imprimir.js" defer></script></head>
<body class="bc-document"><nav class="bc-toolbar" aria-label="Boletim clínico"><a href="/#boletins">Microsite</a>
{pdf_download} {jpeg_download} {imprimir}</nav><main class="bc-view">{folha}</main></body></html>
'''
    destino_html = site / edicao["html"]
    if prever:
        destino_html.parent.mkdir(parents=True, exist_ok=True)
        destino_html.write_text(documento, encoding="utf-8")
        return
    cabecalho = f'''<time datetime="{dia}">{longa}</time><span>{treino}</span>
        <div class="actions"><a class="action primary" href="#boletim">Ver edição</a>
          <a class="action ghost" href="{pdf_url}" download>Descarregar PDF</a>
          <a class="action ghost" href="{jpeg_url}" download>Descarregar imagem</a>
          <a class="action ghost" href="#arquivo">Arquivo</a></div>'''
    cartao = f'''<header class="card-header"><h2 id="edicao">Boletim Clínico · {curta} · {local}</h2>
        <a href="#microciclos/{dia}/{escape(edicao["microciclo"])}">Treino no calendário</a></header>
      <div class="card-body actions"><a class="action" href="{html_url}">Abrir edição em HTML</a>
        <a class="action" href="{pdf_url}" target="_blank" rel="noopener">Abrir PDF</a>
        <a class="action" href="{jpeg_url}" target="_blank" rel="noopener">Abrir imagem</a>
        <a class="action" href="{pdf_url}" download>Descarregar PDF</a>
        <a class="action" id="jpeg" href="{jpeg_url}" download>Descarregar imagem</a>
        <button class="action" type="button" id="imprimir-boletim">Imprimir</button></div>
      <div id="boletim-web" class="bc-view">{artigo}</div>
      <details class="sheet-image"><summary>Ver imagem do boletim</summary>
        <figure class="image-wrap"><img id="bulletin" src="{jpeg_url}" alt="Boletim clínico de {curta}" loading="lazy"></figure></details>'''
    pagina = bloco(pagina, "bc-destaque", cabecalho)
    pagina = bloco(pagina, "bc-edicao", cartao)
    pagina = bloco(pagina, "bc-jogo", cartao_jogo)
    atual = f'<li><a href="#boletim"><strong>Boletim Clínico</strong><span><time datetime="{dia}">{curta}</time></span></a></li>'
    if edicao["data"] != anterior["data"]:
        arquivo = EDICAO_ATUAL.search(pagina)
        if not arquivo or f'datetime="{anterior["data"]}"' not in arquivo[0]:
            raise ValueError("A edição anterior não coincide com o arquivo.")
        atual += "\n" + arquivo[0].replace('href="#boletim"', f'href="{recurso(anterior.get("html") or anterior["pdf"])}"')
    pagina, n = EDICAO_ATUAL.subn(lambda _: atual, pagina)
    if n != 1:
        raise ValueError("O arquivo deve conter uma edição em destaque.")
    registos["boletim"] = edicao
    dados = json.dumps(registos, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    pagina = REGISTOS.sub(lambda m: m[1]+dados+m[3], pagina, count=1)
    bin_pdf, bin_jpeg = pdf.read_bytes(), jpeg.read_bytes()
    if not bin_pdf.startswith(b"%PDF-") or not bin_jpeg.startswith(b"\xff\xd8\xff"):
        raise ValueError("São necessários um PDF e uma imagem JPEG finais.")
    destino_html.parent.mkdir(parents=True, exist_ok=True)
    (site / edicao["pdf"]).write_bytes(bin_pdf)
    (site / edicao["jpeg"]).write_bytes(bin_jpeg)
    destino_html.write_text(documento, encoding="utf-8")
    indice.write_text(pagina, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, help="Cópia local do microsite")
    parser.add_argument("dados", type=Path, help="JSON da edição com a mesma estrutura de registos-acp.boletim")
    parser.add_argument("--pdf", type=Path)
    parser.add_argument("--jpeg", type=Path)
    parser.add_argument("--prever", action="store_true", help="Gerar só a ficha HTML na cópia local")
    args = parser.parse_args()
    if not args.prever and not (args.pdf and args.jpeg):
        parser.error("Indique --pdf e --jpeg para publicar a edição aprovada.")
    publicar(args.site, json.loads(args.dados.read_text(encoding="utf-8")), args.pdf, args.jpeg, args.prever)

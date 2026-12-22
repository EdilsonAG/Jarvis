"""
Postagem no YouTube para o Jarvis.

Uso:
  python postar_youtube.py autorizar --canal animinho
  python postar_youtube.py canal --canal animinho
  python postar_youtube.py postar --canal animinho --pedido C:/.../video.postagem.json
  python postar_youtube.py capa --canal animinho --pedido C:/.../video.postagem.json
"""
import argparse
import json
import sys
from datetime import datetime
from pathlib import Path

from google.auth.exceptions import RefreshError
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")  # acentos no terminal do Windows

PASTA = Path.home() / ".jarvis" / "youtube"
CLIENTE = PASTA / "client_secret.json"
ESCOPOS = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",  # playlist
]
LIMITE_CAPA = 2 * 1024 * 1024  # o YouTube aceita capas de até 2 MB


def sair(mensagem):
    print(f"ERRO: {mensagem}")
    sys.exit(1)


def arquivo_token(canal):
    return PASTA / "tokens" / f"{canal}.json"


def autorizar(canal):
    # abre o navegador: escolha a conta e o CANAL certo na tela do Google
    fluxo = InstalledAppFlow.from_client_secrets_file(str(CLIENTE), ESCOPOS)
    credenciais = fluxo.run_local_server(port=0, prompt="consent")
    token = arquivo_token(canal)
    token.parent.mkdir(parents=True, exist_ok=True)
    token.write_text(credenciais.to_json(), encoding="utf-8")
    print(f"Canal '{canal}' autorizado: {nome_do_canal(conectar(canal))}")


def conectar(canal):
    token = arquivo_token(canal)
    if not token.exists():
        sair(f"Canal '{canal}' não autorizado. Rode: autorizar --canal {canal}")

    credenciais = Credentials.from_authorized_user_file(str(token), ESCOPOS)
    if not credenciais.valid:
        try:
            credenciais.refresh(Request())
        except RefreshError:
            sair(f"A autorização do canal '{canal}' expirou. Rode: autorizar --canal {canal}")
        token.write_text(credenciais.to_json(), encoding="utf-8")

    return build("youtube", "v3", credentials=credenciais)


def nome_do_canal(youtube):
    resposta = youtube.channels().list(part="snippet", mine=True).execute()
    return resposta["items"][0]["snippet"]["title"]


def ler_pedido(caminho_pedido):
    arquivo = Path(caminho_pedido).resolve()
    if not arquivo.exists():
        sair(f"Pedido não encontrado: {arquivo}")
    return arquivo, json.loads(arquivo.read_text(encoding="utf-8"))


def salvar_pedido(arquivo, pedido):
    arquivo.write_text(json.dumps(pedido, ensure_ascii=False, indent=2), encoding="utf-8")


def preparar_capa(caminho):
    """Devolve uma capa de até 2 MB: a original ou uma cópia reduzida."""
    if caminho.stat().st_size <= LIMITE_CAPA:
        return caminho

    reduzida = caminho.with_name(caminho.stem + "_youtube.jpg")
    imagem = Image.open(caminho).convert("RGB")
    imagem.thumbnail((1280, 1280))  # mantém a proporção
    qualidade = 90
    while True:
        imagem.save(reduzida, "JPEG", quality=qualidade)
        if reduzida.stat().st_size <= LIMITE_CAPA or qualidade <= 50:
            print(f"Capa reduzida para {reduzida.stat().st_size // 1024} KB")
            return reduzida
        qualidade -= 10


def aplicar_capa(youtube, video_id, pasta, pedido):
    if not pedido.get("capa"):
        return False

    capa = pasta / pedido["capa"]
    if not capa.exists():
        print(f"Aviso: capa não encontrada ({capa}). Gere a capa e rode a ação 'capa'.")
        return False

    try:
        arquivo = preparar_capa(capa)
        youtube.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(arquivo))).execute()
        print("Capa aplicada.")
        return True
    except Exception as erro:
        print(f"Aviso: capa não aplicada ({erro}). Confira se o canal tem o telefone verificado.")
        return False


def adicionar_playlist(youtube, video_id, playlist):
    try:
        youtube.playlistItems().insert(part="snippet", body={"snippet": {
            "playlistId": playlist,
            "resourceId": {"kind": "youtube#video", "videoId": video_id},
        }}).execute()
        print("Adicionado à playlist.")
    except Exception as erro:
        print(f"Aviso: não adicionei à playlist ({erro}).")


def postar(canal, caminho_pedido):
    arquivo_pedido, pedido = ler_pedido(caminho_pedido)
    if pedido.get("youtube_id"):
        sair(f"Este vídeo já foi postado: https://youtu.be/{pedido['youtube_id']}")

    # caminhos do pedido são relativos à pasta do próprio .postagem.json
    pasta = arquivo_pedido.parent
    video = pasta / pedido["video"]
    if not video.exists():
        sair(f"Vídeo não encontrado: {video}")

    youtube = conectar(canal)
    print(f"Canal: {nome_do_canal(youtube)}")

    # decisões do dono: sem IA realista e sem promoção paga (o pedido pode mudar)
    status = {
        "privacyStatus": "private",
        "selfDeclaredMadeForKids": False,
        "containsSyntheticMedia": pedido.get("conteudo_sintetico", False),
    }
    if pedido.get("publicar_em"):
        status["publishAt"] = pedido["publicar_em"]  # ex: 2026-12-15T18:30:00-03:00

    idioma = pedido.get("idioma", "pt-BR")
    corpo = {
        "snippet": {
            "title": pedido["titulo"],
            "description": pedido.get("descricao", ""),
            "tags": pedido.get("tags", []),
            "categoryId": str(pedido.get("categoria", 24)),  # 24 = Entretenimento
            "defaultLanguage": idioma,
            "defaultAudioLanguage": idioma,
        },
        "status": status,
        "paidProductPlacementDetails": {
            "hasPaidProductPlacement": pedido.get("promocao_paga", False),
        },
    }

    midia = MediaFileUpload(str(video), chunksize=8 * 1024 * 1024, resumable=True)
    envio = youtube.videos().insert(
        part="snippet,status,paidProductPlacementDetails", body=corpo, media_body=midia)
    resposta = None
    while resposta is None:
        progresso, resposta = envio.next_chunk()
        if progresso:
            print(f"Enviando... {int(progresso.progress() * 100)}%")
    video_id = resposta["id"]

    # marca como postado logo após o envio: se algo abaixo falhar, não posta de novo
    pedido["youtube_id"] = video_id
    pedido["postado_em"] = datetime.now().astimezone().isoformat(timespec="seconds")
    pedido["status_youtube"] = "programado" if pedido.get("publicar_em") else "privado"
    salvar_pedido(arquivo_pedido, pedido)

    pedido["capa_aplicada"] = aplicar_capa(youtube, video_id, pasta, pedido)
    if pedido.get("playlist"):
        adicionar_playlist(youtube, video_id, pedido["playlist"])
    salvar_pedido(arquivo_pedido, pedido)

    print(f"Pronto: https://youtu.be/{video_id} ({pedido['status_youtube']})")


def capa(canal, caminho_pedido):
    """Aplica a capa num vídeo que já foi postado."""
    arquivo_pedido, pedido = ler_pedido(caminho_pedido)
    if not pedido.get("youtube_id"):
        sair("Este vídeo ainda não foi postado. Use a ação 'postar'.")

    youtube = conectar(canal)
    print(f"Canal: {nome_do_canal(youtube)}")
    pedido["capa_aplicada"] = aplicar_capa(youtube, pedido["youtube_id"], arquivo_pedido.parent, pedido)
    salvar_pedido(arquivo_pedido, pedido)


def main():
    parser = argparse.ArgumentParser(description="Postagem no YouTube para o Jarvis")
    parser.add_argument("acao", choices=["autorizar", "canal", "postar", "capa"])
    parser.add_argument("--canal", required=True, help="nome do canal: animinho, xhakinha, zonagta...")
    parser.add_argument("--pedido", help="caminho do .postagem.json (para postar e capa)")
    args = parser.parse_args()

    if args.acao == "autorizar":
        autorizar(args.canal)
    elif args.acao == "canal":
        print(nome_do_canal(conectar(args.canal)))
    else:
        if not args.pedido:
            sair("Informe --pedido com o caminho do .postagem.json")
        if args.acao == "postar":
            postar(args.canal, args.pedido)
        else:
            capa(args.canal, args.pedido)


if __name__ == "__main__":
    main()
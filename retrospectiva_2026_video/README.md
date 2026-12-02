# Retrospectiva 2026 – LCP/LCE Ubu · Vídeo

Vídeo de retrospectiva gerado a partir da apresentação aprovada **Retrospectiva_2026_LCP_Ubu.pptx**
(textos, números e fotos vêm dela; nada foi acrescentado).

## Entregas (pasta `output/`)
| Arquivo | O que é |
|---|---|
| `retrospectiva_2026_1080p.mp4` | Vídeo principal, 1920×1080, 16:9, 30 fps, H.264 + AAC, 4:00 |
| `retrospectiva_2026_vertical_9x16.mp4` | Versão 1080×1920 para WhatsApp/Status (moldura vertical + vídeo 16:9) |
| `retrospectiva_2026_1080p_sem_audio.mp4` | Vídeo principal sem trilha (para colocar outra música) |
| `trilha_retrospectiva_2026.wav` | Trilha instrumental separada (original, gerada por `render/trilha.py`; sem direitos de terceiros) |
| `storyboard.pdf` e `storyboard_folha*.jpg` | Um quadro por cena, com tempos |

## Como editar
- **Textos e tempos:** `index.html`. Cada `<section class="scene">` é uma cena; `data-dur` = duração (s).
  Cabeçalhos: `data-tag`, `data-title`, `data-sub`. Capítulos: `data-n`, `data-title`, `data-phrase`, `data-photo`.
- **Números animados:** atributo `data-count` (valor final), `data-dec`, `data-pre`, `data-suf`, `data-t0`, `data-du`.
- **Gráficos** (curva de compactação e Ideias de Valor): `charts.js`.
- **Cores e estilos:** `style.css` (variáveis da identidade Samarco) e `scenes.css` (layouts).
- **Fotos:** `assets/pptx/image-S-N.*` = slide S, imagem N do PPTX. Logos em `assets/`.
- **Pré-visualizar:** abra `index.html` no Chrome (espaço = play/pausa, ←/→ = cenas).

## Como renderizar de novo
Requisitos: Node 18+, Playwright (Chromium), FFmpeg, Python 3 + NumPy.
```bash
node render/render.mjs storyboard          # storyboard (PDF + quadros)
node render/render.mjs video --workers 3   # vídeo sem áudio
python3 render/trilha.py 240               # trilha (duração em s)
ffmpeg -i output/retrospectiva_2026_1080p_sem_audio.mp4 -i output/trilha_retrospectiva_2026.wav \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart output/retrospectiva_2026_1080p.mp4
node render/vertical.mjs                   # versão 9:16
```
**Trocar a música:** substitua o WAV por outro arquivo (instrumental livre de direitos) no comando `ffmpeg` acima,
de preferência com fade de entrada e saída: `-af "afade=t=in:d=2,afade=t=out:st=235:d=5"`.

Fonte: Inter (embutida em `assets/fonts`, licença SIL OFL), a mesma do PDF aprovado. Trebuchet MS não estava
disponível no ambiente de renderização.

## Arquivos que não estão no repositório
Por segurança, o repositório guarda só o código. Fotos, logos, fontes, vídeos e saídas (`assets/`, `output/`)
ficam fora. Para recriar `assets/` a partir do PPTX aprovado:
```bash
mkdir -p assets/pptx assets/video assets/fonts tmp && unzip -q Retrospectiva_2026_LCP_Ubu.pptx 'ppt/media/*' -d tmp
cp tmp/ppt/media/image-* assets/pptx/
cp tmp/ppt/media/image-1-7.png assets/logo_samarco_branco.png     # logo branco (fundo escuro)
cp tmp/ppt/media/image-1003-1.png assets/logo_samarco_azul.png    # logo azul e cinza (fundo claro)
ffmpeg -i tmp/ppt/media/media-5-3.mp4 -vf scale=960:736:flags=lanczos -q:v 3 assets/video/f_%04d.jpg
# fontes Inter (SIL OFL): copie Inter-Regular/Medium/SemiBold/Bold/ExtraBold.otf para assets/fonts
```

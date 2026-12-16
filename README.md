# App Treino

App web instalável (PWA) para conduzir treinos em casa: treino do dia, timer de descanso, contagem de séries com anotação de repetições, voz anunciando o próximo exercício, bipes com vibração, calendário de dias treinados e de descanso, e progressão com confirmação.

Funciona sem internet e pode ser instalado no celular pelo navegador ("Adicionar à tela inicial").

## Status

Em desenvolvimento, passo a passo.

| Fase | Entrega | Situação |
| --- | --- | --- |
| 0 | Teste de áudio: bipes, voz e vibração tocando junto com a música | A fazer |
| 1 | MVP: ficha embutida, treino do dia, timers, séries, calendário, offline, instalável | A fazer |
| 2 | Demonstrações dos exercícios e progressão com confirmação | A fazer |
| 3 | Login por e-mail, histórico na nuvem e editor de fichas | A fazer |
| 4 | Versão Android (opcional) | A decidir |

## Tecnologia

- HTML, CSS e JavaScript, sem etapa de compilação
- Service worker e manifest para uso offline e instalação
- Firebase (fase 3) para login por link no e-mail e sincronização do histórico
- Hospedagem no GitHub Pages

## Como rodar no computador

O app precisa ser servido por um servidor local (abrir o arquivo direto no navegador não ativa o modo offline).

1. Abra a pasta do projeto no VS Code.
2. Instale a extensão **Live Server**.
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.

Para testar no celular, use o endereço publicado no GitHub Pages, que já tem HTTPS.

## Privacidade

Este repositório é público e contém só o código e a ficha de exercícios. O histórico de treinos, as repetições e as medidas ficam no celular e, a partir da fase 3, na conta pessoal no Firebase, protegidos por regras de acesso. Nenhum dado pessoal ou senha é guardado aqui.

## Créditos das imagens

As fotos de exercícios virão do [free-exercise-db](https://github.com/yuhonas/free-exercise-db), em domínio público.

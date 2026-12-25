É um HTML simples, para importar arquivos txt e csv, separados por ; para estudo de flashcards, suporta 3 divisões, FRENTE;VERSO;Categoria, essas 3 coisas pode incluir para que tenha o flashcard, na catergoria ele vai criar uma tag para filtrar
Acesse e veja como fica. é facil e intuitivo usar, flashcard APP
https://wodasouto.github.io/FlashcardAPP/


## O professor

O app abre na aba **Hoje**, com o treino do dia montado pelo professor. Você fala no microfone e ele corrige som por som, em português.

- **Hoje**: revisão falada, lição nova, leitura ou diálogo, e ouvido. O daruma ganha um olho quando você começa e o outro quando termina. Ele conta os dias seguidos e cobra quando você some.
- **Praticar**: frases, textos curtos em voz alta, diálogos, sons difíceis, seus baralhos, ouvido, aula em áudio, seus erros e conversa com IA.
- **Cartões**: os baralhos de sempre, agora também com **🎤 Falar**.
- **Progresso**: nota de pronúncia, sons fracos, meta diária, lembrete no calendário e vozes.

O botão no topo troca entre **日本語** e **English**. Cada língua guarda seu progresso.

### Para o microfone funcionar

- **iPhone**: abra no **Safari** e permita o microfone. O Ditado precisa estar ligado (Ajustes, Geral, Teclado).
- **Android e computador**: use o **Chrome**.
- Se o microfone falhar, toque em "Falar pelo microfone do teclado": a correção é a mesma.

### Conversa com IA (opcional)

Em Progresso dá para guardar uma chave de API da Anthropic. Ela fica só no aparelho, não vai no backup nem para este repositório. Sem chave, o botão abre o Claude com o pedido pronto.

## Formato dos baralhos

Um cartão por linha: `FRENTE;VERSO;Tag;Imagem` (tag e imagem são opcionais).

- `\n` no texto vira quebra de linha: `atama;cabeça\nあたま;corpo`
- `/` separa respostas aceitas no modo Digitar: `sayonara;tchau / adeus — さようなら`
- linhas que começam com `#` são comentários
- a voz lê o hiragana/katakana do cartão; sem ele, converte o romaji da frente
- arquivo que começa com `en_` é baralho de inglês: `en_viagem.csv`

O progresso fica só no aparelho. Use **💾 Salvar backup** e, para restaurar, importe o arquivo `.json`.

## Arquivos

- `index.html`: cartões, jogos e a página
- `professor/`: professor (voz, avaliação, memória, curso de cada língua, telas)
- `Decks/`: baralhos e a lista usada quando a API do GitHub não responde
- `professor/LICENCAS.md`: origem dos dicionários

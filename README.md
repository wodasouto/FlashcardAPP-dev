É um HTML simples, para importar arquivos txt e csv, separados por ; para estudo de flashcards, suporta 3 divisões, FRENTE;VERSO;Categoria, essas 3 coisas pode incluir para que tenha o flashcard, na catergoria ele vai criar uma tag para filtrar
Acesse e veja como fica. é facil e intuitivo usar, flashcard APP
https://wodasouto.github.io/FlashcardAPP/


## O professor

O app abre na aba **Hoje**, com o treino do dia montado pelo professor. Você fala no microfone e ele corrige som por som, em português.

- **Hoje**: revisão falada, lição nova, leitura ou diálogo, e ouvido. O daruma ganha um olho quando você começa e o outro quando termina. Ele conta os dias seguidos e cobra quando você some.
- **Praticar**:
  - *Falar frases*: 24 lições em cada língua, com explicação curta antes.
  - *Ler em voz alta*: textos curtos, frase por frase ou de uma vez, com perguntas. **🎶 Acompanhar a voz** acende as palavras como karaokê.
  - *Diálogos*: o app faz um papel e você faz o outro.
  - *Sons difíceis*: pares que mudam uma palavra em outra (おばさん × おばあさん, ship × sheep).
  - *Escada*: em japonês, escrever em romaji, depois em hiragana e então falar; em inglês, ditado, memória e fala.
  - *Relâmpago*: 60 segundos de fala.
  - *Aula em áudio*: pergunta, pausa para responder, resposta. Dá para fazer sem olhar a tela.
  - *Meus baralhos*, *Ouvido*, *Meus erros* e *Conversar com o professor*.
  - Em *Conversar com o professor* dá para colar um texto seu e ler com correção; os kanji ganham leitura sozinhos.
- **Cartões**: os baralhos de sempre, agora também com **🎤 Falar**.
- **Progresso**: nota de pronúncia, sons fracos, meta diária, teste de nível, lembrete no calendário, vozes e tempo de espera do microfone.

O botão no topo troca entre **日本語** e **English**. Cada língua guarda seu progresso.

## Jogos

A aba **Jogos** escolhe sozinha as palavras: primeiro as que você está para esquecer, depois algumas novas, apresentadas antes de valer ponto. São 597 palavras em japonês e 720 em inglês, revisadas pelo mesmo agendador do treino.

- **Bolhas**: estoure a palavra certa entre as que sobem. Às vezes a regra muda: estoure só as de um tema ou só as escritas certo.
- **Karuta**: ouça a palavra e pegue a carta antes do tanuki.
- **Pares velozes**: ligue palavra e tradução contra o relógio.
- **Dragão das letras**: junte as sílabas (ou letras) na ordem para escrever a palavra.
- **Corte**: corte o bambu com a palavra que completa a frase. A explicação aparece quando você erra.
- **Shiritori** (em inglês, **Corrente**): fale uma palavra que comece onde a anterior terminou.

### Jornada, o RPG

Um dragão comeu as palavras do mundo. Escolha um personagem (samurai, ninja, miko ou raposa) e recupere as palavras em oito regiões por língua: de Okinawa a Hokkaido em japonês, de Londres a Sydney em inglês.

- **O personagem evolui com o estudo**: treino do dia, falas no microfone, jogos, missões e batalhas dão experiência. São sete formas, de Aprendiz (nível 1) a Lenda (nível 40).
- **Conversas**: alguém pede ajuda na língua que você estuda, e você mostra que entendeu.
- **Batalhas**: *Golpe* (escolher a palavra), *Eco* (entender de ouvido), *Técnica* (montar a frase) e *Kiai* (falar a frase, o mais forte, com a correção de sempre). Cada inimigo é fraco contra um deles.
- **Chefes**: só aparecem depois do treino do dia.
- **Loja**: o vendedor dá um desconto, mas fala o preço na língua. Quem entende, leva.
- **Missões do dia**: três, com um baú quando você cumpre todas.

Os efeitos sonoros desligam em Progresso, Voz e microfone.

### Se não sair som

No iPhone, o modo silencioso corta a voz de qualquer página do Safari: desligue na lateral ou na Central de Controle. Se continuar mudo, toque em **🔊 Testar o som**, em Progresso. O teste fala de três jeitos, um deles feito para funcionar no silencioso, e guarda o que você ouviu.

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

- `index.html`: cartões e a página
- `professor/`: professor (voz, avaliação, memória, curso de cada língua, telas), jogos (`jogos*.js`, `palavras.js`, `banco.js`) e a Jornada (`jornada*.js`, `heroi*.js`, `monstros.js`, `cenarios.js`)
- `Decks/`: baralhos e a lista usada quando a API do GitHub não responde
- `professor/LICENCAS.md`: origem dos dicionários

## Como a correção funciona

O reconhecedor de voz do navegador devolve texto. O app transforma esse texto e a frase certa em sons (sílabas no japonês, fonemas no inglês), compara os dois e mostra onde houve troca. Limites: ele só vê o que o reconhecedor escreveu, então um sotaque leve que o reconhecedor entende passa; e a melodia da frase não é avaliada.

## Ideias de outros apps

ELSA Speak (correção som a som e treino do som fraco), Speak (falar desde o primeiro minuto e conversar com IA), Duolingo (sequência de dias e lembrete), Pimsleur (pergunta, pausa, resposta, com intervalos crescentes), Satori Reader (texto com furigana e áudio por frase) e Anki (revisão pelo agendador FSRS). A ideia de aprender lutando com palavras vem de RPGs de idiomas como WonderLang e Wagotabi. Curso, textos, desenhos e código foram feitos para este app.

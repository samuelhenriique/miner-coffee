# CoffeeLoop

Rotação justa dos grupos do café de sexta-feira da equipe.

**Versão 2.0.0**

## De onde surgiu a ideia

Toda sexta-feira a equipe se reúne em pequenos grupos para um café. Organizar isso à mão dava trabalho: lembrar quem já tinha ido, não repetir sempre as mesmas pessoas, pular feriados e encaixar quem estava de férias.

O projeto nasceu como **Lanchinho Miner**, uma página simples para sortear os grupos do mês. Com o tempo ganhou histórico, trocas, feriados, ausências e um visual novo, e na versão 2 passou a se chamar **CoffeeLoop**.

O nome vem da própria lógica do app: um *loop*, um ciclo em que todo mundo passa pelo café antes de alguém repetir, e depois a roda gira de novo.

## O que faz

### Grupos
- Cria um grupo para cada sexta-feira do mês, com rotação justa: todo mundo participa uma vez antes de alguém repetir, e quem repete é quem foi há mais tempo.
- Prioriza quem participou menos nos meses anteriores.
- Evita repetir as mesmas duplas que tomaram café juntas nos últimos 4 meses.
- Aumenta os dois últimos grupos quando necessário para incluir todos.
- Permite trocar integrantes entre datas sem duplicar ou deixar alguém sem grupo.
- Tem **Desfazer** por alguns segundos depois de gerar os grupos ou trocar uma pessoa.

### Feriados, férias e folgas
- Reconhece os feriados nacionais, inclusive os móveis (Carnaval, Sexta-feira Santa e Corpus Christi). Essas sextas ficam sem café, e o card aparece apagado com o aviso do feriado.
- Em **Ausências**, no bloco de participantes, dá para marcar:
  - férias ou ausência de uma pessoa num período: ela fica fora do sorteio e das trocas nessas datas;
  - folga da equipe toda: a sexta fica sem café, como um feriado.

### Topo da página
- **Quando é a minha vez?**: digite um nome para ver as datas da pessoa e destacar os cards dela.
- **Hoje**: aparece quando você está em outro mês e volta para o mês atual.
- **Aviso de backup**: mostra se há alterações sem backup e exporta com um clique.
- **Copiar lista**: copia os grupos do mês em texto, pronto para colar no WhatsApp ou no Teams.
- **Mini contador**: mostra quanto falta para o próximo café quando o contador grande não está visível.
- **Modo escuro**: segue o tema do computador e lembra a sua escolha.

### Acompanhamento do mês
- Contador para o próximo café (dias, horas, minutos e segundos).
- Linha de andamento do mês com uma marca em cada sexta.
- Rodapé com o último café, quantos faltam e quem ainda não foi.
- Barra de participação de cada pessoa no painel lateral.

### Compartilhar
- Gera um banner PNG com o visual dos cards para divulgar os grupos.
- Mostra os grupos dos meses anteriores e uma visualização compacta do mês.

## Como rodar

Precisa do [Node.js](https://nodejs.org) (versão 18 ou mais nova). Não há dependências para instalar.

Na pasta do projeto, execute:

```powershell
npm start
```

Abra [http://localhost:8000](http://localhost:8000) no navegador. Para usar outra porta, defina a variável `PORT` antes de rodar.

> Não abra o `index.html` diretamente: os arquivos JavaScript usam módulos e precisam ser servidos por HTTP.

## Como usar

1. Escolha o mês.
2. Confira os participantes ativos e cadastre ausências ou folgas em **Ausências**, se houver.
3. Escolha o tamanho-base do grupo.
4. Clique em **Gerar grupos**. Se o mês já tiver grupos, o sistema pede confirmação antes de substituí-los.
5. Se precisar, use o lápis de um card para trocar uma pessoa de data com outra.
6. Use **Copiar lista**, **Banner** ou **Anteriores** quando necessário.

Cada mês guarda uma única versão dos grupos. Gerar de novo substitui a versão anterior daquele mês, mas dá para desfazer logo em seguida.

Se um mês já tinha grupos antes de uma ausência ou folga ser cadastrada, os cards mostram o aviso. Gere os grupos de novo para redistribuir.

## Dados e backup

Os dados ficam no navegador. Use **Exportar** (ou clique no aviso de backup do topo) depois de gerar ou editar grupos importantes. O aviso fica laranja quando há alterações sem backup ou quando o último backup tem mais de 14 dias.

Para usar os dados em outro computador ou navegador, clique em **Importar** e escolha o arquivo JSON exportado. O backup inclui participantes, grupos e ausências. Backups de versões antigas são convertidos automaticamente.

## Testes

```powershell
npm test
```

## Arquivos principais

- `src/aplicativo.js`: controla a aplicação e os eventos.
- `src/grupos.js`: gera grupos, realiza trocas e monta o texto da lista.
- `src/calendario.js`: feriados nacionais, folgas e ausências.
- `src/dados.js`: salva dados locais, converte dados antigos e gerencia backups.
- `src/interface.js`: mostra participantes, grupos, topo, modais, avisos e confirmações.
- `src/banner.js`: gera o banner PNG do mês.
- `src/icones.js`: ícones em SVG usados na página (não dependem de internet).
- `servidor.js`: servidor local usado pelo `npm start`.

Para publicar, envie `index.html`, `assets/` e `src/` para qualquer hospedagem de site estático.

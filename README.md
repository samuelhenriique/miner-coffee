# MinerCoffee

Projeto para organizar os grupos do café de sexta-feira da equipe.

## O que faz

- Cria um grupo para cada sexta-feira do mês.
- Evita repetições próximas e prioriza quem ainda não participou nos meses anteriores.
- Aumenta os dois últimos grupos quando necessário para incluir todos.
- Permite trocar integrantes entre datas sem duplicar ou deixar alguém sem grupo.
- Guarda os grupos no navegador e permite exportar um backup JSON.
- Gera um banner PNG para divulgar os grupos.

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
2. Confira os participantes ativos.
3. Escolha o tamanho-base do grupo.
4. Clique em **Gerar grupos**. Se o mês já tiver grupos, o sistema pede confirmação antes de substituí-los.
5. Se precisar, edite uma pessoa por vez para trocar sua data com outra pessoa.
6. Use **Baixar banner** ou **Grupos anteriores** quando necessário.

Cada mês guarda uma única versão dos grupos. Trocar o tamanho-base e gerar de novo substitui a versão anterior daquele mês.

## Dados e backup

Os dados ficam no navegador. Por isso, use **Exportar backup** depois de gerar ou editar grupos importantes.

Para usar os dados em outro computador ou navegador, clique em **Importar backup** e escolha o arquivo JSON exportado. Backups de versões antigas são convertidos automaticamente.

## Testes

```powershell
npm test
```

## Arquivos principais

- `src/aplicativo.js`: controla a aplicação e os eventos.
- `src/grupos.js`: gera grupos e realiza trocas de integrantes.
- `src/dados.js`: salva dados locais, converte dados antigos e gerencia backups.
- `src/interface.js`: mostra participantes, grupos, modais, avisos e confirmações.
- `src/icones.js`: ícones em SVG usados na página (não dependem de internet).
- `servidor.js`: servidor local usado pelo `npm start`.

Para publicar, envie `index.html`, `assets/` e `src/` para qualquer hospedagem de site estático.

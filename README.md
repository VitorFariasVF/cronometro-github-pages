# Cronometro regressivo para OBS

Projeto com duas telas sincronizadas por um servidor Node.js:

- `index.html`: visualizador para colocar no OBS.
- `controller.html`: controlador para definir minutos e segundos, iniciar, pausar e resetar.

## Rodar localmente

```bash
npm start
```

Depois acesse:

- Visualizador: `http://localhost:4173/?room=principal`
- Controlador: `http://localhost:4173/controller.html?room=principal`

## Publicar no Render

1. Suba este projeto para um repositorio no GitHub.
2. No Render, crie um `New Web Service`.
3. Selecione o repositorio.
4. Use:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Crie uma variavel de ambiente:
   - `CONTROL_KEY`: uma senha temporaria para controlar o cronometro.

O arquivo `render.yaml` tambem esta pronto para Blueprint no Render.

## URLs no Render

Troque `SEU_APP` pela URL criada pelo Render.

Visualizador para OBS:

```txt
https://SEU_APP.onrender.com/?room=principal
```

Controlador:

```txt
https://SEU_APP.onrender.com/controller.html?room=principal&key=SUA_SENHA
```

Use a mesma `room` no visualizador e no controlador.

## Observacoes

- O estado fica em memoria no servidor.
- Se o Render reiniciar o servico, o cronometro volta ao padrao de 5 minutos.
- Se `CONTROL_KEY` nao estiver configurada, qualquer pessoa com o link do controlador consegue controlar o cronometro.
- Para OBS, use a URL do visualizador como fonte `Browser`.

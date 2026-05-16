# Git, GitHub e Render

Este arquivo e um passo a passo para subir o cronometro para o GitHub e publicar no Render.

## 1. Inicializar o Git

Na pasta do projeto:

```bash
git init
git add .
git commit -m "Prepara cronometro regressivo para Render"
```

## 2. Criar repositorio no GitHub

1. Entre em `https://github.com/new`.
2. Crie um repositorio novo.
3. Nao marque para criar README, `.gitignore` ou license, porque o projeto ja tem arquivos locais.

Depois rode os comandos que o GitHub mostrar. Normalmente sera algo assim:

```bash
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPO.git
git push -u origin main
```

## 3. Publicar no Render

1. Entre no Render.
2. Clique em `New`.
3. Escolha `Web Service`.
4. Conecte o repositorio do GitHub.
5. Configure:
   - Runtime: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`

## 4. Variavel de ambiente

No Render, configure:

```txt
CONTROL_KEY=SUA_SENHA_TEMPORARIA
```

Essa chave protege o controlador.

## 5. Links finais

Troque `SEU_APP` pela URL gerada pelo Render.

Visualizador para OBS:

```txt
https://SEU_APP.onrender.com/?room=principal
```

Controlador:

```txt
https://SEU_APP.onrender.com/controller.html?room=principal&key=SUA_SENHA_TEMPORARIA
```

Use a mesma `room` no visualizador e no controlador.

## 6. Teste rapido antes de publicar

```bash
npm run check
npm start
```

Abra:

```txt
http://localhost:4173/?room=principal
http://localhost:4173/controller.html?room=principal&key=SUA_SENHA_TEMPORARIA
```

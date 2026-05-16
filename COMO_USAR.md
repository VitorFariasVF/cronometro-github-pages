# Como usar o cronometro no Render

Este guia mostra o uso pratico depois que o projeto ja esta publicado.

## Link do seu servico

Seu app no Render:

```txt
https://cronometro-regressivo-runtime-node.onrender.com
```

## 1. Abrir o visualizador no OBS

No OBS:

1. Clique em `+`.
2. Escolha `Navegador` ou `Browser`.
3. Cole este link:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/?room=principal
```

4. Ajuste a largura e altura como preferir.

O visualizador mostra somente o tempo em `MM:SS`.

## 2. Abrir o controlador

No computador ou celular que vai controlar o tempo, abra:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/controller.html?room=principal&key=SUA_SENHA
```

Troque `SUA_SENHA` pelo valor configurado no Render em:

```txt
CONTROL_KEY
```

Exemplo:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/controller.html?room=principal&key=live123
```

## 3. Como controlar

No controlador:

1. Digite os minutos.
2. Digite os segundos.
3. Clique em `Definir tempo`.
4. Clique em `Iniciar`.

Botoes disponiveis:

- `Iniciar`: comeca a contagem regressiva.
- `Pausar`: pausa no tempo atual.
- `Resetar`: volta para o tempo definido.
- `Definir tempo`: troca o tempo inicial.

## 4. Usar salas diferentes

A sala fica no parametro `room`.

Exemplo para uma live:

Visualizador:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/?room=live
```

Controlador:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/controller.html?room=live&key=SUA_SENHA
```

O visualizador e o controlador precisam usar a mesma `room`.

## 5. O que passar para outra pessoa

Para alguem apenas ver o cronometro:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/?room=principal
```

Para alguem controlar o cronometro:

```txt
https://cronometro-regressivo-runtime-node.onrender.com/controller.html?room=principal&key=SUA_SENHA
```

Nao compartilhe o link com `key` com quem nao deve controlar.

## 6. Quando o Render demorar para abrir

No plano gratuito, o Render pode deixar o servico em repouso quando fica sem uso.

Se o link demorar:

1. Abra primeiro o link do visualizador no navegador.
2. Aguarde carregar.
3. Depois abra o controlador.
4. No OBS, atualize a fonte do navegador se necessario.

## 7. Checklist antes da transmissao

- [ ] Abrir o visualizador no OBS.
- [ ] Abrir o controlador com a `key`.
- [ ] Confirmar que visualizador e controlador usam a mesma `room`.
- [ ] Definir um tempo curto, por exemplo `00:10`.
- [ ] Clicar em `Iniciar`.
- [ ] Ver se o OBS acompanha a contagem.
- [ ] Clicar em `Resetar`.
- [ ] Definir o tempo real da transmissao.

## 8. Observacao importante

O cronometro fica salvo na memoria do servidor.

Se o Render reiniciar o servico, o tempo volta para o padrao.

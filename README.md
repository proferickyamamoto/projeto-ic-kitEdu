# RoboCode - ModoZero Tecnologia

Aplicação educacional para programação de robôs por blocos/sequências, com suporte a lógica de repetição e conexão Bluetooth via Capacitor.

## Requisitos

- Node.js 20 ou superior
- npm 10 ou superior

## Como rodar localmente

```bash
npm install
npm run dev
```

Depois acesse:

```text
http://localhost:8080
```

## Build de produção

```bash
npm run build
npm run preview
```

## Observações

- As variáveis do Supabase ficam no arquivo `.env`.
- A conexão Bluetooth depende de permissões do navegador/dispositivo e, para uso mobile, da configuração do Capacitor.
- Para criar uma versão Android/iOS, use os comandos do Capacitor após gerar o build web.

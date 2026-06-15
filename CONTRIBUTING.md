# Contribuindo

Obrigado pelo interesse em melhorar o projeto.

## Ambiente Local

Requisitos:

- Node.js 20.9 ou superior;
- pnpm 11;
- Supabase CLI e Docker para validar o banco localmente.

Instale as dependencias e inicie a aplicacao:

```bash
pnpm install
pnpm dev
```

Copie `.env.example` para `.env` e use apenas uma URL e uma chave publica de
um projeto Supabase de desenvolvimento. Nunca use credenciais de producao.

## Validacao

Antes de abrir um pull request, execute:

```bash
pnpm lint
pnpm type-check
pnpm test
pnpm build
pnpm audit --prod
```

Mudancas no banco tambem devem passar por:

```bash
npx supabase db reset
npx supabase db lint --local --level error --fail-on error
npx supabase test db --local
```

## Migrations

- Crie migrations com `npx supabase migration new <nome>`.
- Nao edite uma migration que ja tenha sido aplicada em outro ambiente.
- Inclua backfills e outros comandos de dados explicitamente; o comando de
  squash do Supabase nao preserva `insert`, `update` ou `delete`.
- Revise RLS, grants, funcoes `security definer` e o `search_path` antes do PR.

## Pull Requests

Mantenha cada PR focado, descreva o comportamento alterado e informe quais
comandos de validacao foram executados. Nao inclua `.env`, dumps de banco,
dados pessoais, tokens, chaves ou arquivos gerados pela build.

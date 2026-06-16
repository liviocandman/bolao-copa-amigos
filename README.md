# Bolão Copa Amigos

[![CI](https://github.com/liviocandman/bolao-copa-amigos/actions/workflows/ci.yml/badge.svg)](https://github.com/liviocandman/bolao-copa-amigos/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E)
![License](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)

Aplicação web responsiva para organizar um bolão privado da Copa entre amigos.
Cada participante registra seus placares antes do início das partidas, enquanto
o administrador cadastra os jogos e resultados. A pontuação, a classificação
dos grupos e o ranking do bolão são atualizados automaticamente.

O projeto foi pensado principalmente para uso em celulares, mas também funciona
em telas maiores.

Cada instalação usa seu próprio projeto Supabase e seus próprios dados. O
repositório não contém credenciais, participantes, avatares, resultados reais
ou bases de partidas obtidas de terceiros.

## O que a aplicação contém

- Autenticação com Google pelo Supabase Auth.
- Perfis de participante e administrador.
- Cadastro, edição e consulta de jogos.
- Palpites por placar, de `0 × 0` até `99 × 99`.
- Trava automática dos palpites no horário de início da partida.
- Filtros de jogos de hoje, próximos jogos e jogos encerrados.
- Progresso de preenchimento dos palpites ainda abertos.
- Pesos `x1`, `x2` e `x3` conforme a fase da competição.
- Apuração automática dos pontos quando um jogo é finalizado.
- Ranking geral com critérios de desempate.
- Tabela automática dos 12 grupos da Copa.
- Área administrativa para criar jogos, lançar placares e corrigir resultados.
- Segurança no banco com Row Level Security, constraints e triggers.

## Como funciona

1. O participante entra com sua conta Google.
2. Os jogos cadastrados pelo administrador aparecem em **Palpites**.
3. O participante informa o placar e salva o palpite antes do início do jogo.
4. No horário definido em `starts_at`, o banco bloqueia novos palpites e edições.
5. O administrador informa o resultado oficial e marca o jogo como finalizado.
6. Uma trigger do Postgres calcula os pontos de todos os palpites daquele jogo.
7. O ranking e a tabela da Copa passam a refletir o resultado atualizado.

As regras críticas ficam no Supabase. A interface mostra o estado atual, mas não
é responsável por autorizar alterações, bloquear palpites ou calcular a
pontuação oficial.

## Manual do participante

### 1. Entrar na aplicação

1. Abra a aplicação e selecione **Entrar com Google**.
2. Escolha a conta autorizada para participar do bolão.
3. Depois da autenticação, a aplicação abre a página **Palpites**.

Contas com perfil bloqueado não conseguem acessar jogos, palpites, tabela ou
ranking e devem procurar o administrador.

### 2. Registrar ou editar um palpite

1. Abra **Palpites** no menu inferior.
2. Localize a partida desejada.
3. Preencha os dois campos de gols.
4. Selecione **Salvar palpite**.
5. Confira a confirmação **Palpite salvo** ou **Palpite registrado**.

Enquanto a partida estiver aberta, o placar salvo pode ser alterado quantas
vezes forem necessárias. A combinação de participante e jogo é única, portanto
um novo salvamento atualiza o palpite existente.

No instante em que a partida começa, o estado muda para **Travado**. A partir
desse momento, nem um novo palpite nem a edição de um palpite anterior são
aceitos.

### 3. Usar os filtros de partidas

- **Hoje:** mostra todas as partidas do dia, abertas ou encerradas.
- **Próximos:** mostra somente partidas que ainda aceitam palpites.
- **Encerrados:** mostra partidas travadas ou já finalizadas.

O resumo no topo informa quantos jogos ainda abertos já receberam palpite e
quanto falta para o próximo jogo começar.

### 4. Consultar resultado e pontos

Depois que o jogo é finalizado, o cartão exibe:

- o placar oficial;
- o palpite do participante;
- os pontos recebidos naquela partida.

Se a partida já começou, mas o administrador ainda não publicou o resultado, o
cartão permanece travado e mostra **Aguardando resultado oficial**.

### 5. Consultar a tabela da Copa

A página **Tabela** usa apenas jogos de grupos marcados como finalizados.
Vitórias valem 3 pontos, empates valem 1 ponto e derrotas valem 0.

- 1º e 2º lugares aparecem como classificados.
- O 3º lugar aparece como candidato à disputa entre os melhores terceiros.
- Jogos ainda agendados não alteram pontos, saldo ou partidas jogadas.

Quando todos os critérios disponíveis continuam empatados, a interface usa a
ordem alfabética provisoriamente e avisa que o desempate depende de fair play ou
ranking FIFA.

### 6. Consultar o ranking

A página **Ranking** apresenta a posição, o participante, a quantidade de
placares exatos, os resultados corretos e o total de pontos.

O ranking inclui participantes e administradores ativos. Perfis bloqueados são
removidos da classificação.

### 7. Consultar as regras

A página **Regras** mantém uma versão resumida da pontuação, dos multiplicadores
e dos critérios de desempate usados pelo bolão.

## Regras do bolão

### Pontuação base

| Resultado do palpite | Pontos base |
| --- | ---: |
| Acertou exatamente uma vitória | 5 |
| Acertou exatamente um empate | 4 |
| Acertou o vencedor, mas não o placar | 3 |
| Acertou que seria empate, mas não o placar | 2 |
| Errou o resultado | 0 |

Exemplos para um resultado oficial de `Brasil 2 × 1 México`:

| Palpite | Situação | Base |
| --- | --- | ---: |
| `2 × 1` | Placar exato | 5 |
| `1 × 0` | Vencedor correto | 3 |
| `1 × 1` | Resultado incorreto | 0 |

Para um resultado oficial de `Brasil 1 × 1 México`, o palpite `1 × 1` vale 4
pontos e outro empate, como `0 × 0`, vale 2 pontos.

### Multiplicadores

| Fase exibida nas regras | Peso |
| --- | ---: |
| Grupos | x1 |
| Oitavas e quartas de final | x2 |
| Semifinal e final | x3 |

O cálculo final é `pontos base × peso do jogo`. Assim, uma vitória cravada vale
5 pontos em um jogo `x1`, 10 pontos em um jogo `x2` e 15 pontos em um jogo `x3`.

O peso é salvo explicitamente em cada jogo pelo administrador. Isso permite
ajustar fases adicionais, como 16 avos ou disputa de 3º lugar, conforme a regra
combinada pelo grupo.

### Desempate do ranking

O ranking usa esta ordem:

1. Maior total de pontos.
2. Maior número de placares exatos.
3. Maior número de resultados corretos.
4. Nome em ordem alfabética.

Um placar exato também conta como resultado correto.

### Desempate na tabela dos grupos

Times com a mesma pontuação são comparados por:

1. Pontos nos confrontos entre os times empatados.
2. Saldo de gols nesses confrontos.
3. Gols marcados nesses confrontos.
4. Saldo de gols geral.
5. Gols marcados no grupo.
6. Ordem alfabética provisória, enquanto fair play ou ranking FIFA não estiverem disponíveis.

## Manual do administrador

A opção **Admin** só aparece para perfis com `role = 'admin'` e
`status = 'active'`.

### Criar um jogo

1. Abra **Admin**.
2. Na seção **Novo jogo**, selecione a fase.
3. Informe os nomes das duas seleções.
4. Defina a data e o horário de início.
5. Escolha o peso `x1`, `x2` ou `x3`.
6. Mantenha o status como **Agendado** e deixe o placar vazio.
7. Selecione **Criar jogo**.

O horário cadastrado controla a trava dos palpites. Revise data, hora e fuso
antes de publicar o jogo.

### Localizar e editar um jogo

Na seção **Jogos cadastrados**:

- pesquise por seleção, fase, cidade ou estádio;
- filtre por todos, agendados ou finalizados;
- selecione um jogo na lista;
- altere os dados no formulário e escolha **Salvar jogo**.

### Publicar o resultado oficial

1. Selecione o jogo desejado.
2. Preencha **Gols A** e **Gols B**.
3. Altere o status para **Finalizado**.
4. Selecione **Salvar jogo**.

Um jogo não pode ser finalizado sem os dois placares. Ao finalizar, o banco
apura automaticamente todos os palpites e atualiza o ranking.

### Corrigir um resultado

Edite o placar de um jogo já finalizado e salve novamente. A trigger recalcula
os pontos usando o resultado corrigido. Se o status voltar de **Finalizado** para
**Agendado**, a apuração daquele jogo é removida até uma nova finalização.

## Stack

- Next.js 16 com App Router
- React 19
- TypeScript 6
- Tailwind CSS 3
- Supabase Auth
- Supabase Postgres com RLS, views, functions e triggers
- Vitest

## Executar localmente

### Requisitos

- Node.js 20.9 ou superior
- pnpm 11
- Projeto Supabase
- Provider Google configurado no Supabase Auth

### Instalação

```bash
pnpm install
```

Crie `.env` a partir de `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Essas variáveis são públicas no frontend. Nunca coloque `service_role`, segredo
OAuth, senha do banco ou connection string em variáveis `NEXT_PUBLIC_*`.

Inicie o servidor:

```bash
pnpm dev
```

Abra [http://localhost:3000](http://localhost:3000).

### Comandos disponíveis

| Comando | Finalidade |
| --- | --- |
| `pnpm dev` | Inicia o ambiente de desenvolvimento |
| `pnpm build` | Gera a build de produção |
| `pnpm start` | Executa a build de produção |
| `pnpm lint` | Verifica o código com ESLint |
| `pnpm type-check` | Verifica os tipos TypeScript |
| `pnpm test` | Executa os testes com Vitest |

## Configurar o Supabase

1. Crie um projeto no Supabase.
2. Habilite somente o provider Google em **Authentication > Providers**.
3. Configure as URLs de callback:

```text
http://localhost:3000/auth/callback
https://SEU_DOMINIO/auth/callback
```

4. Aplique as migrations de `supabase/migrations`.
5. Em **Authentication > Hooks > Before User Created**, configure a função
   `private.hook_before_user_created`.
6. Cadastre os papéis que devem ser atribuídos no primeiro login:

```sql
insert into public.allowed_emails (email, role)
values
  ('admin@example.com', 'admin'),
  ('participante@example.com', 'user');
```

O perfil é criado automaticamente no primeiro login com Google. Para que uma
conta nasça como administradora, cadastre seu e-mail antes desse primeiro login.

> **Importante:** na migration atual, `allowed_emails` define o papel inicial,
> mas não rejeita automaticamente e-mails ausentes. Enquanto
> `private.app_settings.signups_enabled` estiver ativo, outra conta Google pode
> criar um perfil comum. Para congelar novos cadastros depois da entrada dos
> participantes, siga [docs/security-operations.md](./docs/security-operations.md).

Para aplicar e testar o banco localmente com Supabase CLI e Docker:

```bash
npx supabase db reset
npx supabase db lint --local --level error --fail-on error
npx supabase test db --local
```

## Dados de partidas

Nenhum calendário ou resultado oficial é redistribuído neste repositório. Os
jogos podem ser cadastrados pela área administrativa ou importados pelo
responsável pela instalação, desde que ele tenha direito de usar a fonte
escolhida. Consulte [docs/data-import.md](./docs/data-import.md).

## Estrutura do projeto

```text
src/
  app/          Rotas, páginas e Server Actions
  components/   Componentes da interface
  lib/          Regras de pontuação, tabela, ranking e autenticação
  types/        Tipos TypeScript e tipos do banco
supabase/
  migrations/   Schema, RLS, triggers, functions e views
  tests/        Testes SQL de segurança
docs/           Arquitetura e documentação operacional
public/         Marca original e arquivos estáticos
```

## Segurança e operação

- O usuário comum só cria ou altera o próprio palpite.
- Palpites são bloqueados no banco quando `now() >= starts_at`.
- Pontos, acertos exatos e resultados corretos são gerenciados pelo banco.
- Somente administradores ativos criam ou editam jogos.
- Perfis bloqueados perdem acesso e deixam de aparecer no ranking.
- Tabelas públicas usam Row Level Security.
- O schema `private` não deve ser exposto pela Data API.
- A chave `service_role` nunca deve ser usada no frontend.

Consulte também:

- [Operação de segurança](./docs/security-operations.md)
- [Integração contínua](./docs/ci.md)
- [Arquitetura](./docs/architecture.md)
- [Importação de partidas](./docs/data-import.md)
- [Política de segurança](./SECURITY.md)
- [Guia de contribuição](./CONTRIBUTING.md)

## Limites atuais

- Não há múltiplos bolões na mesma instalação.
- Não há pagamentos, PIX, notificações ou e-mails automáticos.
- Não há uma tabela consolidada exclusiva para comparar os terceiros colocados;
  a interface marca o 3º lugar dentro de cada grupo.
- Fair play e ranking FIFA não são armazenados, portanto o último desempate da
  tabela é exibido em ordem alfabética provisória.
- Backup e monitoramento dependem da configuração da plataforma de hospedagem e
  do Supabase.

## Deploy

O projeto pode ser publicado em uma plataforma compatível com Next.js, como a
Vercel. Antes do deploy:

1. Configure as duas variáveis públicas do Supabase.
2. Aplique todas as migrations no banco de produção.
3. Configure Site URL, Redirect URLs, Google Auth e o hook de cadastro.
4. Cadastre o administrador antes do primeiro login.
5. Execute a validação completa:

```bash
pnpm lint
pnpm type-check
pnpm test
pnpm build
pnpm audit --prod
```

## Licença

Distribuído sob a licença MIT. Consulte [LICENSE](./LICENSE).

A licença MIT cobre o código original deste projeto. Dependências, dados,
marcas, fotografias e outros materiais de terceiros permanecem sujeitos aos
seus próprios termos. Consulte [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

Este é um projeto independente, sem afiliação ou endosso de organizadores,
federações ou patrocinadores de competições esportivas.


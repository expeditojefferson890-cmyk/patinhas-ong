# Passo a passo: ligar o banco de dados (Supabase)

Leva uns 15 minutos. Não precisa saber programar. Tudo é grátis.

## 1. Criar o projeto no Supabase

1. Entre em **https://supabase.com** e clique em **Start your project** (pode entrar com o GitHub ou com e-mail).
2. Clique em **New project**.
3. Preencha:
   - **Name:** `patinhas`
   - **Database Password:** clique em *Generate a password* e **guarde numa nota pessoal**. Essa senha nunca vai para o código nem para o site.
   - **Region:** `South America (São Paulo)`
   - **Plan:** Free
4. Clique em **Create new project** e espere 1 a 2 minutos.

## 2. Colar o schema (cria as tabelas e a segurança)

1. No menu da esquerda, abra **SQL Editor** e clique em **New query**.
2. Abra o arquivo `supabase/schema.sql` do projeto, copie **tudo** e cole no editor.
3. Clique em **Run**. Deve aparecer **Success. No rows returned**.
4. *(Opcional, para testar com dados de exemplo)* Faça o mesmo com `supabase/seed.sql`: nova query, colar, **Run**.

> Se aparecer erro vermelho, copie a mensagem inteira e me mande.

## 3. Preencher o `.env`

1. No Supabase, vá em **Project Settings** (engrenagem) → **API** (em alguns projetos fica em **API Keys**).
2. Copie:
   - **Project URL** (algo como `https://abcdefgh.supabase.co`)
   - **anon public** (ou *publishable*): a chave pública
3. Na pasta do projeto, copie o arquivo `.env.example` para um novo arquivo chamado `.env` e preencha:

```
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

4. **Cuidado:** não use a chave `service_role` (ou *secret*). Ela dá poder total sobre o banco. O site recusa iniciar se ela for colocada ali.
5. Se o `npm run dev` estiver rodando, pare (Ctrl+C) e rode de novo.

## 4. Criar a sua conta

Com o site rodando (`npm run dev`), abra **http://localhost:5173/cadastro** e crie sua conta. Se o Supabase exigir confirmação de e-mail, clique no link que chegar na sua caixa de entrada. (Veja a seção "Etapa 3" abaixo para configurar os e-mails.)

O banco cria seu perfil sozinho, sempre como usuário comum (`user`).

## 5. Virar administrador

1. Vá em **SQL Editor** → **New query**, cole o comando abaixo **trocando pelo seu e-mail** (o mesmo da etapa 4) e clique em **Run**:

```sql
update public.profiles set papel = 'admin' where email = 'seu-email@exemplo.com';
```

2. Deve aparecer **Success. 1 row affected** (ou parecido). Para conferir:

```sql
select nome, email, papel, status from public.profiles;
```

Sua linha deve mostrar `papel = admin`.

> Esse é o **único** jeito de criar um admin: pelo SQL Editor, com a sua conta do Supabase. Nenhum usuário consegue se promover pelo site.

## 6. Conferir a segurança (1 minuto)

Rode no SQL Editor:

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
```

**Todas** as linhas devem mostrar `rowsecurity = true`. Se alguma mostrar `false`, me avise.

## Guardar bem

- **Senha do banco** e chave **service_role**: só com você. Nunca no código, no GitHub ou em mensagens.
- **Pode ficar pública:** a URL e a chave **anon**.
- Quando for colocar o site no ar (Netlify ou Vercel), você vai cadastrar as duas variáveis `VITE_...` no painel deles (explico na etapa de deploy).

---

# Etapa 3: login, cadastro e área do usuário

## A. Atualizar o banco (obrigatório)

A etapa 3 acrescentou ao `supabase/schema.sql` o histórico das solicitações de adoção, os avisos automáticos e o pedido de cancelamento de apadrinhamento.

1. No Supabase, abra **SQL Editor → New query**.
2. Cole o `supabase/schema.sql` **inteiro** (o arquivo novo) e clique em **Run**.

É seguro rodar de novo: o script não apaga nem duplica nada que já existe.

## B. Liberar os links dos e-mails (obrigatório)

Sem isso, o link de "Esqueci minha senha" e o de confirmação de cadastro não funcionam.

1. No Supabase: **Authentication → URL Configuration**.
2. Em **Site URL**, coloque `http://localhost:5173` (depois, o endereço do site publicado).
3. Em **Redirect URLs**, adicione:
   - `http://localhost:5173/**`
   - o endereço do site publicado seguido de `/**`, quando ele existir.
4. Clique em **Save**.

## C. Sobre os e-mails do Supabase

- O envio de e-mails do plano grátis é **limitado** (poucos por hora). Se aparecer "Muitas tentativas", espere um pouco.
- Para testar sem depender de e-mail, vá em **Authentication → Providers → Email** e desligue **Confirm email**. Antes de publicar o site de verdade, ligue de novo.

## D. Testar com duas contas

1. No site, crie **duas contas** (`/cadastro`), com e-mails diferentes.
2. No SQL Editor, abra `supabase/teste_dois_usuarios.sql`, **troque os dois e-mails** no topo pelos das suas contas e clique em **Run**. (Precisa ter rodado o `seed.sql` antes.)
3. Entre com a **conta A** em uma janela normal e com a **conta B** em uma janela anônima.
4. Confira:
   - **Conta A** vê 2 solicitações de adoção (Caramelo e Luna), 1 apadrinhamento, 2 doações e as notificações dela.
   - **Conta B** vê 1 solicitação (Mel), 1 apadrinhamento (Pipoca), 1 doação e só as notificações dela.
   - Nenhuma das duas vê o nome, o valor ou o aviso da outra.
5. Em **Apadrinhamentos**, a conta A pode clicar em **Solicitar cancelamento**. A situação continua "Ativo" e aparece "Cancelamento solicitado". Quem cancela de fato é a equipe.
6. Para conferir que a área de admin é protegida: com a conta A (comum), abra `http://localhost:5173/admin`. Deve aparecer **Acesso restrito**. Depois transforme uma conta em admin (passo 5 lá em cima) e entre de novo.

Quando terminar os testes, apague os dados de teste:

```sql
delete from public.adoption_requests where motivo = 'TESTE-ETAPA3';
delete from public.sponsorships      where observacoes = 'TESTE-ETAPA3';
delete from public.donations         where observacoes = 'TESTE-ETAPA3';
```


---

# Etapa 5: painel administrativo

## 1. Atualize o banco (obrigatório)
1. No Supabase, abra **SQL Editor → New query**.
2. Cole **todo** o conteúdo de `supabase/schema.sql` e clique em **Run**. Pode rodar de novo sem medo: o arquivo é seguro para repetir e não apaga dados.
3. (Opcional, só para testar) rode `supabase/teste_dois_usuarios.sql` depois de criar duas contas. Ele cria solicitações, doações e apadrinhamentos de exemplo.

## 2. Torne-se administrador
Crie sua conta em `/cadastro` e, no SQL Editor, rode (troque o e-mail):

```sql
update public.profiles set papel = 'admin' where email = 'seu-email@exemplo.com';
```

Saia e entre de novo. O menu do painel aparece em `/admin`.

## 3. O que testar
- **Usuário comum é barrado:** entre com uma conta comum e abra `/admin`. Você deve ser redirecionado. Mesmo que alguém force isso pelo navegador, o banco recusa leitura e alteração (RLS).
- **Dashboard:** os 6 totais e as 3 listas recentes.
- **Animais, campanhas, notícias:** criar, editar, enviar imagem (ou colar URL), publicar/despublicar.
- **Adoção:** abra uma solicitação, mude o status e escreva uma observação interna. "Aprovada" **não** conclui a adoção.
- **Doações:** confirme uma doação de dinheiro. O total "Arrecadado" e o progresso da campanha só mudam depois disso.
- **Usuários:** suspender/reativar e promover a admin (pede confirmação). Você não pode alterar a sua própria conta.
- **Auditoria:** cada ação acima aparece com quem, quando e o que mudou.

## 4. Imagens
O envio vai para o bucket `imagens` (criado pelo `schema.sql`). Limite de 5 MB; formatos jpg, png, webp e gif.


---

# Etapa 4: site público com dados reais

## 1. Atualize o banco (obrigatório)
Rode de novo, no SQL Editor, o arquivo `supabase/schema.sql` inteiro (é seguro repetir). Ele cria a coluna do QR code do Pix, o contador da página inicial, o aviso ao voluntário e a regra "uma solicitação de adoção ativa por usuário e animal".

> Se o SQL Editor mostrar o aviso "Existem solicitações ativas duplicadas", encerre as repetidas em **Painel → Solicitações** e rode o schema outra vez.

## 2. Troque os dados de exemplo (IMPORTANTE antes de divulgar o site)
O banco vem com uma chave Pix **de exemplo** (`doacoes@patinhas.example`), e-mail e telefone fictícios. Entre como admin em **Painel → Configurações da ONG** e coloque os dados reais: chave Pix, tipo, nome do recebedor, **QR code do Pix** (envie a imagem), contatos, regras e perguntas frequentes. A página de doações e a de contato mostram exatamente o que estiver ali.

## 3. O que testar
1. **Sem login:** abra `/animais` (filtros e busca), um animal, `/campanhas`, `/noticias`, `/contato`, `/voluntariado` e a página inicial (contadores e destaques).
2. **Animal não publicado** (despublique um no painel): não aparece na lista, e o endereço direto mostra "Animal não encontrado".
3. **Adotar:** clique em "Quero adotar" sem login (vai para a entrada e volta ao animal). Logado, tente enviar o formulário vazio, com 17 anos, sem marcar o termo; depois envie certo. Tente enviar **de novo para o mesmo animal**: deve ser barrado.
4. **Apadrinhar** e **doar** (dinheiro e produtos): a tela deve dizer que o registro fica pendente. Em **Minha área** ele aparece como "Informada"/"Aguardando confirmação".
5. **Painel:** confirme a doação. O valor passa a contar na campanha e na página inicial só depois disso. A pessoa recebe um aviso em **Minha área → Notificações**.
6. **Voluntariado:** envie com e sem login. O cadastro aparece no painel.


---

# Etapa 6: assistente virtual e publicação gratuita

## Sobre o assistente virtual (botão 💬 no canto da tela)
- Não usa inteligência artificial externa nem nada pago. Ele responde por regras e busca simples nos textos que **você mesma(o) cadastra**: perguntas frequentes, regras, contatos e chave Pix (em **Painel → Configurações**), animais disponíveis e campanhas ativas.
- Para melhorar as respostas, escreva boas perguntas e respostas no FAQ das Configurações. Ele procura nelas primeiro.
- Sempre avisa que **não substitui atendimento humano** e oferece o WhatsApp cadastrado nas Configurações. Se o WhatsApp estiver vazio, ele leva para a página de contato.

## Antes de publicar: checklist
1. `npm install` e depois `npm run build` no seu computador. O build confere os tipos (TypeScript): se aparecer erro, resolva antes de publicar. Se o build passar, o site está pronto para subir.
2. Os dados de exemplo foram trocados por dados reais em **Painel → Configurações** (chave Pix, QR code, e-mail, WhatsApp).
3. Pelo menos alguns animais estão **publicados**.
4. **Não rode `teste_dois_usuarios.sql` no site de verdade**: ele cria doações e solicitações de teste.
5. Confirme que o arquivo `.env` **não** vai para o GitHub (o `.gitignore` já bloqueia, mas confira com `git status`).

## Passo 1: colocar o código no GitHub
1. Crie uma conta em github.com e um repositório **novo e privado** (sem README).
2. Na pasta do projeto, no terminal:
   ```
   git init
   git add .
   git commit -m "Site da Patinhas"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/patinhas.git
   git push -u origin main
   ```
3. No GitHub, abra o repositório e confira que **não existe** um arquivo `.env` na lista. Só `.env.example` pode aparecer.

## Passo 2 (opção A): publicar na Netlify
1. Crie conta em netlify.com (pode entrar com o GitHub). Plano gratuito.
2. **Add new site → Import an existing project → GitHub** e escolha o repositório.
3. A Netlify lê o arquivo `netlify.toml` e já preenche: comando `npm run build` e pasta `dist`. Não mude nada.
4. **Antes de clicar em Deploy**, abra **Environment variables** (ou, depois, **Site configuration → Environment variables**) e cadastre **as duas** variáveis:

   | Nome | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | a URL do projeto (Supabase → Project Settings → API) |
   | `VITE_SUPABASE_ANON_KEY` | a chave **anon** / **publishable** (a mesma do seu `.env`) |

5. Clique em **Deploy**. Em cerca de 2 minutos você ganha um endereço `https://algo.netlify.app`.
6. Se você cadastrou as variáveis **depois** do primeiro deploy: vá em **Deploys → Trigger deploy → Clear cache and deploy site**. Mudar variável sem publicar de novo não surte efeito.

## Passo 2 (opção B): publicar na Vercel
1. Crie conta em vercel.com (entre com o GitHub). Plano gratuito (Hobby).
2. **Add New → Project**, escolha o repositório e clique em **Import**.
3. A Vercel reconhece o Vite (e lê o `vercel.json`). Não mude comando nem pasta.
4. Abra **Environment Variables** e cadastre as mesmas duas variáveis da tabela acima (`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`), marcando Production, Preview e Development.
5. Clique em **Deploy**. Se cadastrar variáveis depois, use **Deployments → ⋯ → Redeploy**.

> **Qual chave usar?** Só a **anon/publishable**, que é pública por natureza. **Nunca** cadastre a `service_role` (ou `secret`) nem a senha do banco: variáveis `VITE_` vão para dentro do código que o navegador baixa. O site recusa abrir se detectar uma chave secreta.

## Passo 3: avisar o Supabase do endereço novo (obrigatório)
Sem isso, os links dos e-mails (confirmar conta, recuperar senha) levam para o endereço errado.
1. Supabase → **Authentication → URL Configuration**.
2. **Site URL**: `https://seu-site.netlify.app` (ou o da Vercel; depois, o seu domínio próprio, se tiver).
3. **Redirect URLs**: adicione `https://seu-site.netlify.app/**` (mantenha o `http://localhost:5173/**` para continuar testando no computador).
4. Salve.

## Passo 4: testar o site publicado
1. Abra o endereço, crie uma conta nova e confirme o e-mail.
2. Entre, abra um animal e **atualize a página (F5)**: deve continuar abrindo. (Se aparecer "Page not found", confira se `netlify.toml`/`vercel.json` foram enviados ao GitHub.)
3. Transforme sua conta em admin (SQL da seção 5 deste guia) e confira o painel em `/admin`.
4. Faça uma doação de teste, confirme no painel e apague depois.
5. Abra o site no celular.

## Domínio próprio (opcional)
Netlify: **Domain management → Add a domain**. Vercel: **Settings → Domains**. Depois, troque o **Site URL** do Supabase (Passo 3) pelo novo endereço.

## Problemas comuns
- **"Falta configurar o site"** na tela: as variáveis não foram cadastradas na hospedagem ou falta um novo deploy (veja o item 6 da Netlify ou o Redeploy da Vercel).
- **Link do e-mail abre `localhost`**: ajuste o **Site URL** (Passo 3).
- **Nada carrega / erro de conexão**: confira se o projeto do Supabase não foi **pausado** (projetos gratuitos sem uso podem ser pausados; reative no painel do Supabase).
- **Imagens ou fontes bloqueadas**: o `netlify.toml`/`vercel.json` define regras de segurança do navegador (CSP). Se você usar outro serviço de imagens ou fontes, ele precisa ser liberado nessa linha `Content-Security-Policy`.
- **E-mails não chegam**: o envio de e-mails do Supabase gratuito tem limite baixo por hora. Para uso real, configure um provedor SMTP próprio em **Authentication → SMTP Settings** (há planos gratuitos).


---

# Gráficos do dashboard (KpiChartCard)

## 1. Rode o SQL das views (obrigatório)
1. Primeiro, tenha o `supabase/schema.sql` já executado (é seguro repetir).
2. No SQL Editor do Supabase, cole **todo** o conteúdo de `supabase/views_dashboard.sql` e clique em **Run**. Pode rodar de novo sem medo.
3. Se o dashboard mostrar "Falta uma atualização no banco de dados", é porque este passo ainda não foi feito.

## 2. Instale a biblioteca de gráficos
O gráfico usa o Recharts, que entrou no `package.json`. No seu computador, rode `npm install` uma vez.

## 3. O que testar
1. Entre como admin e abra **Painel → Dashboard**: o cartão escuro com os botões **Dinheiro / Animais / Alimentos** aparece abaixo dos números.
2. Troque o período (7, 30, 90 dias) e o tipo de gráfico (ícones de linha e de barras).
3. Passe o mouse no gráfico: aparece o valor e a data. O ponto branco marca o pico.
4. Em **Animais**, use os botões "Resgates" e "Adoções" para escolher de qual série vêm o número grande, a variação e o rodapé. As duas linhas continuam no gráfico.
5. Confirme uma doação em **Painel → Doações** e recarregue o dashboard: o valor entra em **Dinheiro** (ou em **Alimentos**, se for de produtos).
6. Com uma conta comum, as views devolvem 0 linhas. O painel nem abre para ela.

## O que cada métrica conta
- **Dinheiro:** soma das doações em dinheiro com status "confirmada", no dia em que a doação foi registrada.
- **Alimentos:** quantidade de doações de produtos confirmadas por dia (o banco guarda os produtos em texto livre, sem quilos ou unidades).
- **Animais:** *resgates* pela data de resgate cadastrada no animal (animais sem essa data não entram) e *adoções concluídas* pelo dia em que o status virou "adoção concluída".

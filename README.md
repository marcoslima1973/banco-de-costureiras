# Banco de Costureiras — Linha & Talento

Aplicação web em português de cadastro de costureiras. O protótipo HTML original foi convertido em site estático com Firebase Authentication e Cloud Firestore. Não exige Next.js, servidor de API nem chave privada de IA.

**Estado em 18/12/2026:** GitHub Pages publicado, aplicativo Web registrado e Firestore Standard criado no projeto lucro-app-f1e16 (Spark, São Paulo). A configuração pública do SDK está preenchida. Os provedores E-mail/senha e Anônimo estão ativados. Regras publicadas e acesso administrativo independente da configuração da política pública. Coleta real bloqueada até confirmar um canal de privacidade não pessoal e concluir testes. O Gmail administrativo não é publicado no código.

## 1. Firebase
- Console: https://console.firebase.google.com/ . Projeto existente autorizado: lucro-app-f1e16, aplicativo Web banco-de-costureiras. Cloud Firestore criado em São Paulo, separado do Realtime Database anterior. Não altere o Realtime Database ou suas regras. Authentication é compartilhado no projeto: revise as regras do Realtime Database antes de ativar novos provedores, em particular o anônimo. Confirme a região e o plano antes de criar o banco; não habilite faturamento sem aprovação.
- O banco criado é Cloud Firestore nativo com acesso ao SDK Web e regras de segurança. Para esta fonte, a configuração prevista é a edição Standard, banco (default). Não use regras de teste abertas.
- Depois de verificar que os provedores não dão acesso indevido ao Realtime Database anterior, em Authentication > Sign-in method, habilite **Anonymous** e **Email/Password**. O login anônimo é técnico, invisível para a candidata, e limita o envio ao próprio UID. Não abra o cadastro ao público antes das regras serem publicadas e da privacidade ser confirmada. O documento bdc_config/publicacao, campo booleano ativo, deve permanecer ausente ou false até liberação expressa; apenas o console/Admin SDK pode alterá-lo.
- Em Authentication > Users, crie um usuário administrativo por e-mail/senha usando uma senha forte e privada. Copie seu **UID**. No Firestore, pelo console, crie a coleção `bdc_administradores`, com um documento cujo ID seja exatamente esse UID, e campo booleano `ativo: true`. Nenhuma conta consegue conceder essa função pelo aplicativo.
- Aplicativo Web registrado; os dados públicos de configuração do SDK estão em `docs/firebase-config.js`. Não copie senha, conta de serviço ou chave privada. Nome comercial de demonstração: Linha & Talento (não constitui identificação jurídica do controlador). Retenção aprovada: 12 meses. Antes de liberar dados reais, configure a identidade verdadeira do responsável e um canal apropriado para direitos de privacidade, sem exigir um botão público de contato.
- Somente após conferir que o Firestore permanece dedicado ao Banco de Costureiras, publique o conteúdo de `firebase/firestore.rules` em Firestore > Rules ou, após autenticar o Firebase CLI, use `firebase deploy --only firestore:rules --project lucro-app-f1e16`.
- Adicione o domínio `marcoslima1973.github.io` aos domínios autorizados no Firebase Authentication conforme necessário, quando a publicação estiver feita.

## 2. GitHub Pages
- Crie um repositório separado chamado `banco-de-costureiras`. Não use repositórios de estoque ou outros sistemas.
- Suba o **conteúdo deste diretório**, não o ZIP fechado, na branch main. Nunca inclua credenciais privadas nem currículos de candidatas.
- Settings > Pages > Deploy from a branch: **main /docs**. O arquivo `docs/index.html` é a entrada do site e existe `.nojekyll`.
- Aguarde o deploy e confirme o HTTPS. O endereço publicado é https://marcoslima1973.github.io/banco-de-costureiras/
- Antes de compartilhar, envie currículo totalmente fictício de um celular e confirme no console e no painel autorizado; teste também com conta de e-mail/senha sem o documento de admin, e em aba anônima. Exclua a massa fictícia pelo painel.

## 3. Operação e decisões
- O currículo é armazenado em três coleções privadas, `bdc_candidatas/{UID}`, `bdc_detalhes/{UID}` e `bdc_historicos/{UID}`, gravadas em um único batch e excluídas juntas pelo painel. Código CUR-UID único, sem contador público.
- Fotos JPEG opcionais são redimensionadas e limitadas, armazenadas junto ao currículo; dispensa Firebase Storage, URLs de download permanentes e custos específicos de armazenamento de arquivos. O custo e limites do Firestore permanecem.
- Só administrador permitido pode consultar currículos e detalhes. O login administrativo fica apenas na sessão em memória; não há usuário/senha padrão. A interface pública não lê currículos nem o próprio documento. Para atualização, solicita contato administrativo; edição autônoma por link seguro é uma evolução futura.
- CPF, estado civil e filhos foram retirados do formulário por minimização para recrutamento; nascimento é opcional. Ranking local considera somente critérios profissionais. Não envia currículos para uma API de IA. O resultado é sugestão de triagem, não decisão automatizada.
- A interface permite cadastro, pesquisa, filtros, favoritos, status, avaliação, anotações, CSV e impressão/PDF pelo navegador; PDF não é gerado em servidor. Rascunho apenas em memória, sem persistir PII no dispositivo.
- Candidato pode incluir até 3 experiências e 2 referências com autorização. Notas administrativas limitadas às 5 mais recentes. O campo `updatedAt` registra alteração administrativa. Auditoria completa de operações e atualização/autenticação autônoma da candidata não estão implementadas.
- Antes da operação pública, revise a política de privacidade, retenção/exclusão e acesso dos administradores, e habilite proteção antiabuso/App Check (após testar compatibilidade com seu domínio). Cadastro público pode ser alvo de spam; acompanhe uso, cotas e custos. Regras são um protótipo sólido sujeito a revisão e validação adicional em produção.

## 4. Testes
Para testar o site localmente sem publicar:
```
python -m http.server 8000 --directory docs
```
Para teste de regras, instale dependências em diretório separado e execute o emulador local (Java 21 com Firebase CLI 14.27.0 ou Java 25 com CLI atual):
```
npm install --save-dev firebase-tools@14.27.0 @firebase/rules-unit-testing firebase
npx firebase emulators:exec --only firestore --project demo-bdc "node tests/firestore.test.cjs"
```
Use somente dados sintéticos nos testes. Veja `VALIDACAO.md` para os resultados da revisão.

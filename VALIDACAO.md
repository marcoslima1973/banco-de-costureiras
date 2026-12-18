# Relatório de validação — 18/12/2026

## Materiais recebidos
- Texto colado.txt: especificação funcional com 44 tópicos.
- banco-de-costureiras.html: demonstração da interface em nove etapas; dependia de window.storage, tinha fallback volátil e credenciais fixas de demonstração.
- banco-de-costureiras.zip: Next.js 14.2.5, Firebase SDK e API de busca inteligente; exigia variáveis de ambiente e servidor. As regras originais permitiam leitura por qualquer conta autenticada e escrita de contador global por qualquer cliente. O Storage permitia uploads públicos e usava links de download; os arquivos não tinham configuração real de Firebase.

## Correções
Site estático compatível com publicação da pasta docs no GitHub Pages. Integração modular Firebase Auth e Firestore; campos principais, detalhes e histórico gravados atomicamente. Regra de criação pela candidata com UID anônimo; leitura somente de administrador explicitamente permitido. Defesa de esquema com tipos, limites e valores permitidos, campos administrativos preservados na criação. Sem contador global, credenciais padrão ou sucesso fictício. Foto JPEG opcional e reduzida; sem URL pública. Busca local e proteção contra fórmulas em CSV. Correção do estado inicial de máquinas próprias, atualização de idade, campos obrigatórios e erro de conexão.

## Testes executados
- Node: verificação de sintaxe de app.js e firebase-backend.js.
- Chromium headless, viewport 390x844: navegação nas nove etapas, validações de nome e consentimento, revisão e bloqueio quando Firebase não está configurado; sem overflow horizontal no cenário testado.
- Chromium com serviço de teste simulado (sem conexão externa): login rejeitado/aceito, listagem fictícia, busca profissional (100% para caso sintético), avaliação, anotação e logout, sem erros JavaScript.
- Cloud Firestore Emulator, projeto demo-bdc: 30 asserções (7 permissões esperadas e 23 negações), incluindo criação em batch, leitura exclusiva da função administrativa, bloqueio de leitura pública, candidata e usuário comum, alteração de permissões pelo cliente, alteração de campos protegidos, consentimento, tipos, campos não previstos, imagem excessiva, status inicial imposto, nota e avaliação, criação com limite de experiências/referências e exclusão em batch. Regras passaram no emulador.
- Não houve gravação de dados reais nem teste em projeto de produção.

## Pendências para publicar
- Acesso ao console do Firebase; não foi possível recuperar projeto/configuração autenticados. CLI exibiu "No authorized accounts".
- Criar ou autorizar repositório dedicado no GitHub; conta marcoslima1973 identificada, mas não havia repositório específico acessível, e a criação via interface web exige login.
- Informar os dados da política de privacidade, aprovar região/plano, publicar regras, configurar Auth e conta administrativa, fazer deploy e verificar HTTPS e cadastro real com registro sintético.
- Regras são um protótipo sólido testado localmente, não garantia absoluta de segurança. Revisar configuração de produção, política de retenção e antiabuso. Sem auditoria integral, sem recuperação de cadastro por link e sem atualização autônoma pela candidata. Busca usa correspondência heurística de critérios profissionais, não IA externa.

## Atualização — integração ao projeto existente
- Firebase: projeto lucro-app-f1e16, Spark, novo Cloud Firestore Standard (default) em southamerica-east1, modo de produção (nega acesso por padrão), e app Web banco-de-costureiras registrados no console. Realtime Database anterior não foi alterado.
- Coleções isoladas com prefixo bdc_; 30 asserções de segurança passaram novamente no emulador.
- Configuração pública do SDK preenchida; Auth e regras definitivas ainda pendentes. Antes de ampliar Auth, revisar regras do Realtime Database, que compartilha a identidade Firebase do projeto. A coleta real permanece bloqueada.

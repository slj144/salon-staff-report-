# Fase 05 — Payroll Reports

**Status:** concluída em 21/07/2026  
**Dependência:** semana fechada e versionada  
**Objetivo:** transformar uma versão imutável de attendance em PDF e Excel claros para payroll.

## Princípio de integridade

Um relatório é sempre gerado de `attendanceweekversions`. Ele nunca consulta os valores atuais da semana editável. Assim, o PDF e o Excel de uma versão continuam idênticos mesmo depois de reabrir e corrigir a semana.

## Entrega desta fase

- geração de relatório para a versão fechada mais recente;
- idempotência: a mesma versão não cria relatórios duplicados;
- PDF A4 landscape;
- Excel com três folhas;
- hashes SHA-256 dos dois ficheiros;
- metadata da versão e do responsável;
- downloads autenticados;
- arquivo de relatórios;
- ligação direta do Review & Close ao arquivo;
- estados vazio, loading, geração, pronto e erro;
- auditoria da geração.

## PDF

### Cabeçalho

- identidade Method;
- “Payroll Attendance Summary”;
- intervalo da semana;
- versão;
- data/hora e responsável pela geração;
- aviso de que o documento não calcula salários ou impostos.

### Conteúdo

- secção PAYE;
- secção Self-employed;
- staff, role, worked, sick, holiday, training, unpaid, late e AWOL;
- totais gerais;
- breakdown por categoria com nomes;
- comentários semanais relevantes;
- paginação e rodapé.

## Excel

### `Summary`

- metadata;
- tabela completa por colaborador;
- totais;
- comentários;
- agrupamento por payment type.

### `Daily Attendance`

- uma linha por colaborador;
- domingo a sábado com code;
- comentário semanal;
- valores prontos para conferência.

### `Codes`

- code;
- label;
- pesos usados naquela versão;
- calculation version.

## Persistência

### Collection `payrollreports`

- `weekId`;
- `weekVersionId`;
- `weekEnding`;
- `versionNumber`;
- estado `GENERATING`, `READY` ou `FAILED`;
- caminhos privados;
- hashes SHA-256;
- tamanho dos ficheiros;
- responsável e timestamps;
- erro sanitizado quando houver falha.

No desenvolvimento, os ficheiros ficam em `backend/storage/reports`, ignorado pelo Git. Em produção, a mesma interface poderá usar object storage privado sem alterar as regras de negócio.

## Endpoints

- `POST /api/v1/attendance-weeks/:weekId/reports`;
- `GET /api/v1/reports`;
- `GET /api/v1/reports/:reportId`;
- `GET /api/v1/reports/:reportId/pdf`;
- `GET /api/v1/reports/:reportId/excel`.

## Segurança

- todos os endpoints exigem sessão;
- IDs e ownership são validados;
- caminhos nunca são recebidos do browser;
- nomes de ficheiros são criados pelo backend;
- downloads usam `Content-Disposition` seguro;
- relatórios não ficam numa pasta pública do frontend;
- nenhum caminho absoluto é devolvido pela API;
- falha de geração não expõe stack trace;
- hash permite comprovar integridade.

## UX

- item Reports no menu;
- CTA a partir da semana fechada;
- arquivo ordenado da semana mais recente;
- status e versão visíveis;
- botões View PDF, Download PDF e Download Excel;
- informação de quem/quando gerou;
- empty state orientando o utilizador a fechar uma semana;
- tabela desktop e cartões mobile.

## Critérios de aceite

- draft e ready não geram relatório;
- closed sem version é rejeitada como inconsistente;
- gerar duas vezes a mesma version devolve o mesmo report;
- PDF começa com assinatura válida e abre num leitor comum;
- Excel abre e contém as três folhas;
- PDF e Excel possuem a mesma versão/totais;
- PAYE e self-employed ficam claramente separados;
- nomes por categoria e comentários aparecem;
- downloads sem autenticação são rejeitados;
- API nunca devolve caminhos internos;
- hash e tamanho ficam persistidos;
- arquivo ordena corretamente;
- interface funciona em desktop e mobile;
- builds e testes passam.

## Resultado da verificação

- gerador produziu PDF com assinatura `%PDF` e conteúdo superior a 1 KB;
- gerador produziu XLSX com assinatura ZIP válida;
- workbook foi reaberto no teste e confirmou as folhas `Summary`, `Daily Attendance` e `Codes`;
- backend passou no build e em 20 testes;
- frontend passou no build e em 7 testes;
- auditoria completa do npm terminou com zero vulnerabilidades;
- arquivo local respondeu corretamente e está vazio até o primeiro fechamento;
- a semana local está `READY_FOR_REVIEW`, portanto nenhum relatório real foi gerado automaticamente;
- nenhum ficheiro de payroll com dados reais foi criado sem ação do utilizador.

## Decisões adicionais

- ExcelJS permanece com override seguro de `uuid >= 11.1.1` devido a advisory transitório da versão padrão;
- PDF usa Helvetica enquanto os webfonts licenciados Neue Haas Grotesk não forem fornecidos para uso server-side;
- ficheiros locais são privados e ignorados pelo Git;
- PDF pode abrir inline no browser, mas continua exigindo sessão;
- listagem nunca expõe `pdfRelativePath` ou `excelRelativePath`;
- falha de geração pode ser tentada novamente no mesmo report record;
- um report por `attendanceweekversion` é garantido por índice único.

## Como testar com a semana atual

1. Abrir Review & Close.
2. Confirmar `Close week`.
3. Clicar `Open payroll reports`.
4. Clicar `Generate report`.
5. Abrir o PDF e descarregar PDF/Excel.

## Próxima fase

Fase 06 — Email Delivery: destinatário configurável, preview, envio dos dois anexos, retries e histórico de deliveries.

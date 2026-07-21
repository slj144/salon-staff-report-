# Fase 02 — Área autenticada e gestão de staff

**Status:** concluída em 21/07/2026  
**Dependência:** login seguro concluído  
**Objetivo:** criar a base de colaboradores que alimentará cada semana de attendance.

## Entrega desta fase

- shell autenticado com navegação Method;
- dashboard inicial preparado para os módulos seguintes;
- página de staff responsiva;
- criação de colaborador;
- edição de nome, função, payment type, data de início, data de saída e nota administrativa;
- desativação sem exclusão;
- reativação;
- pesquisa por nome ou função;
- filtros por estado e payment type;
- API protegida por sessão;
- validação no frontend e backend;
- registo de auditoria para criação, edição, desativação e reativação;
- estados de loading, vazio, erro e sucesso;
- testes e documentação.

## Regras funcionais

1. `paymentType` aceita somente `PAYE` ou `SELF_EMPLOYED`.
2. Nome e função são obrigatórios.
3. A data de saída não pode ser anterior à data de início.
4. Desativar um colaborador nunca remove o documento do MongoDB.
5. Colaboradores inativos continuam disponíveis através do filtro de histórico.
6. Reativar limpa a data de saída, pois volta a representar vínculo ativo.
7. Notas administrativas não serão incluídas automaticamente nos relatórios de payroll.
8. Toda escrita exige uma sessão autenticada e gera um evento de auditoria.
9. O frontend nunca decide permissões ou regras definitivas; o backend valida novamente.

## Dados da collection `staffmembers`

- `_id`;
- `fullName`;
- `roleTitle`;
- `paymentType`;
- `startDate`;
- `endDate` opcional;
- `adminNotes` opcional;
- `isActive`;
- `createdBy`;
- `updatedBy`;
- `createdAt` e `updatedAt`.

Datas operacionais são armazenadas como `YYYY-MM-DD`, evitando alteração de dia por timezone.

## Endpoints

- `GET /api/v1/staff` — pesquisa e filtros;
- `POST /api/v1/staff` — criar;
- `GET /api/v1/staff/:id` — consultar;
- `PATCH /api/v1/staff/:id` — editar;
- `POST /api/v1/staff/:id/deactivate` — desativar;
- `POST /api/v1/staff/:id/reactivate` — reativar.

## UX

### Desktop

- navegação lateral fixa;
- cabeçalho com contexto e utilizador;
- tabela clara com nome, função, payment type, data de início e estado;
- painel lateral para criar/editar sem perder o contexto da lista.

### Mobile

- cabeçalho compacto com menu;
- filtros empilhados;
- colaboradores apresentados em cartões;
- formulário em painel de largura total;
- ações com alvos de toque adequados.

## Fora desta fase

- importação definitiva da planilha;
- anexos e documentos de RH;
- salário, rate ou dados bancários;
- exclusão permanente;
- attendance semanal;
- paginação server-side, desnecessária para o volume inicial do salão.

## Critérios de aceite

- utilizador não autenticado recebe `401` em todos os endpoints;
- colaborador válido pode ser criado e aparece imediatamente na lista;
- dados inválidos são rejeitados nos dois lados;
- edição persiste após atualizar o browser;
- desativação remove a pessoa da visão “Active”, mas não do histórico;
- reativação restaura a pessoa à lista ativa;
- pesquisa e filtros podem ser combinados;
- interface funciona em desktop e mobile;
- cada mutação cria audit event;
- backend e frontend passam em build, typecheck e testes.

## Resultado da verificação

- build de produção do backend aprovado;
- 6 testes do backend aprovados;
- build de produção do frontend aprovado;
- 5 testes do frontend aprovados;
- autenticação real contra MongoDB local aprovada;
- `GET /api/v1/staff` validado com sessão administrativa real;
- dependências instaladas sem vulnerabilidades reportadas pelo npm;
- nenhum dado fictício de staff foi deixado no banco local.

## Próxima fase

Fase 03 — criação dos attendance codes e estrutura da semana de domingo a sábado. A primeira parte será o modelo de dados e as regras de cálculo; a segunda será a grade responsiva inspirada no HOB.

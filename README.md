# Segurança contra ameaças internas em sistemas críticos

Projeto Aplicado de pós-graduação em Segurança da Informação e Cibersegurança com IA, desenvolvido individualmente e aprovado na XP Educação em 2025.

Como acompanhar o uso de acessos privilegiados entre duas revisões mensais? Para a Financeira S/A, uma empresa fictícia, desenhei um processo de concessão e revisão de acessos e testei o monitoramento de um servidor Ubuntu com Wazuh 4.11.2.

**[Ler o estudo de caso](https://jotavioms.github.io/wazuh-insider-threat-detection-lab/)**

## Arquivos do projeto

| Material | Conteúdo |
| --- | --- |
| [Fluxograma](evidence/images/fluxo-de-solicitacao-e-revisao.png) | Solicitação, aprovação, registro, revisão e revogação de acessos. |
| [Dashboard (NDJSON)](configs/dashboards/financeira.ndjson) e [monitores (JSON)](configs/monitors/) | Buscas e alertas para criação de contas, uso de `sudo`, alterações em arquivos e eventos de SSH. |
| [Configuração do agente](configs/agent.conf) | Monitoramento de arquivos no Linux. |
| [Eventos](evidence/eventos.json), [alertas](evidence/alertas.csv) e [notificações](evidence/webhook.txt) | Registros das simulações e transcrição das mensagens recebidas pelo Webhook.site. |

## Reutilização

- O dashboard utiliza o index pattern `wazuh-alerts-*`. A exportação inclui uma busca alternativa para File Integrity Monitoring (FIM).
- Os monitores estão desativados. Substitua `SUBSTITUIR_PELO_ID_DO_CANAL` pelo identificador do seu canal antes de ativá-los.
- O agente usa `report_changes` em diretórios como `/etc`. Use [`nodiff`](https://documentation.wazuh.com/current/user-manual/reference/ossec-conf/syscheck.html#nodiff) para evitar que trechos de arquivos sensíveis apareçam nos alertas.

A importação em outra instalação do Wazuh não foi testada.

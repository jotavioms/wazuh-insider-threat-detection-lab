---
layout: estudo
title: Segurança contra ameaças internas em sistemas críticos
description: Como a revisão de acessos e o monitoramento com Wazuh podem ajudar a identificar o uso indevido de privilégios em um servidor Linux.
---

{% capture arquivos %}{{ site.github.repository_url }}/blob/{{ site.github.build_revision }}{% endcapture %}

<h2 id="contexto">Uma conta nova no servidor</h2>

Um analista de TI cria uma conta em um servidor crítico. Ele pode estar atendendo a uma solicitação aprovada ou dando acesso a um terceiro sem autorização. **Como a equipe de Segurança ficaria sabendo da criação da conta e onde poderia conferir quem autorizou o acesso?**

Foi a partir desse tipo de situação que desenvolvi meu trabalho de conclusão de curso sobre *insider threats*. O cenário é o da Financeira S/A, uma empresa fictícia que intermedeia operações financeiras entre clientes e instituições governamentais.

No laboratório, **o Wazuh detectou a criação de uma conta no Ubuntu e enviou um aviso por webhook**. Para saber se a criação havia sido autorizada, a equipe ainda precisaria consultar o registro de aprovação.

<figure class="demo" id="demonstracao" tabindex="-1">
  <video controls playsinline preload="metadata" width="1920" height="1080" poster="evidence/images/demonstracao.jpg" aria-label="Demonstração da criação de uma conta no Ubuntu, do monitoramento no Wazuh e das notificações por webhook" aria-describedby="legenda-demo">
    <source src="evidence/demonstracao.mp4" type="video/mp4">
  </video>
  <figcaption id="legenda-demo">
    <strong>Demonstração</strong>
    <a href="evidence/demonstracao.mp4" target="_blank" rel="noopener noreferrer">Abrir vídeo em outra aba ↗</a>
  </figcaption>
</figure>

### A rotina da Financeira S/A

Pedro, analista de sistemas, dá suporte às integrações com sistemas externos. Ele tem acesso privilegiado a sistemas e bases de dados sensíveis e trabalha sob pressão nos períodos de maior demanda.

Carla, gestora de Segurança, prioriza a revisão dos acessos que considera mais críticos. Rafael, auditor de TI, trabalha por amostragem, a pedido da diretoria.

| Situação | Risco | Proposta |
| --- | --- | --- |
| As revisões de acesso são esporádicas. | O privilégio pode continuar ativo depois que a demanda termina. | Registrar a justificativa de cada concessão e revisá-la mensalmente. |
| TI, Segurança e Auditoria só trocam informações sob demanda. | Uma atividade suspeita pode passar despercebida até a próxima auditoria. | Reunir os registros de interesse das três áreas em um dashboard. |
| A equipe técnica executa ações privilegiadas sem acompanhamento contínuo. | Uma conta sem autorização pode permanecer ativa até a próxima revisão. | Avisar a equipe de Segurança quando uma conta for criada. |

<h2 id="acessos">Concessão e revisão de acessos</h2>

No processo proposto, Pedro justifica o pedido e Carla avalia se a atividade exige aquele acesso. Se ela aprovar, Rafael concede a permissão e registra a data, a hora e o motivo. Na revisão mensal, Carla e Rafael consultam esse registro para decidir se o acesso ainda é necessário.

[![Fluxos de solicitação, aprovação, concessão e revisão mensal de acessos na Financeira S/A](evidence/images/fluxo-de-solicitacao-e-revisao.png)](evidence/images/fluxo-de-solicitacao-e-revisao.png)

<h2 id="arquitetura">Arquitetura do laboratório</h2>

Se Pedro criar uma conta no dia seguinte à revisão, esperar um mês para conferir os logs pode ser tarde demais. A prova de conceito testou como avisar a equipe nesse intervalo.

Escolhi o Wazuh pela experiência com a ferramenta durante a pós-graduação e pela possibilidade de executar os testes em duas máquinas virtuais locais. Na primeira, o agente coletava os logs do Ubuntu. Na segunda, o Wazuh 4.11.2 aplicava as regras de detecção e disponibilizava os eventos para consulta no dashboard.

<details>
  <summary>Por que o AuditD ficou fora da prova de conceito?</summary>
  <p>O AuditD era uma opção para registrar as ações no Linux. Como o Wazuh já cobria a coleta dos eventos, a consulta no painel e o envio de notificações, a instalação do AuditD ficou fora do escopo.</p>
  <a href="evidence/images/decisao-poc.png"><img src="evidence/images/decisao-poc.png" alt="Diagrama original de escolha da ferramenta com as necessidades da PoC e as alternativas Wazuh e AuditD"></a>
</details>

[![Criação da conta insider no Ubuntu e registro do evento pela regra 5902 do Wazuh, com nível 8](evidence/images/fluxo-da-solucao.png)](evidence/images/fluxo-da-solucao.png)

<h2 id="monitoramento">Configuração dos alertas</h2>

A [configuração do dashboard]({{ arquivos }}/configs/dashboards/financeira.ndjson) da Financeira S/A reúne quatro buscas para Segurança e Auditoria. A captura abaixo mostra o painel durante a montagem.

[![Captura do dashboard durante a montagem, com quatro buscas e eventos de agosto](evidence/images/dashboard-financeira.png)](evidence/images/dashboard-financeira.png)

### Filtros para alterações em arquivos

Durante os testes, atualizações rotineiras em `/etc/cups/subscriptions.conf` apareciam no painel junto das mudanças em arquivos de configuração do servidor. Para facilitar a consulta, a busca de File Integrity Monitoring (FIM) passou a excluir os diretórios `/etc/cups/`, `/var/log/` e `/var/lib/apt/`.

Para o envio de alertas, o monitor considera apenas os arquivos de contas e privilégios (`/etc/passwd`, `/etc/shadow` e `/etc/sudoers`), a configuração do SSH (`/etc/ssh/sshd_config`) e o arquivo `/etc/hosts`.

### Critérios de cada monitor

| Monitor (JSON) | O que aciona o alerta | Frequência |
| --- | --- | --- |
| [Criação de conta]({{ arquivos }}/configs/monitors/useradd.json) | Regra `5902` com nível 8 ou superior. | 1 min |
| [Uso de sudo]({{ arquivos }}/configs/monitors/sudo.json) | Regra `5402` com o decoder `sudo` e destino `root`. | 1 min |
| [Arquivos críticos]({{ arquivos }}/configs/monitors/fim.json) | Criação, alteração ou exclusão de um dos cinco arquivos. | 5 min |
| [SSH]({{ arquivos }}/configs/monitors/ssh.json) | Eventos do decoder `sshd` com nível 8 ou superior. | 1 min |

Cada consulta cobre os últimos cinco minutos e basta uma ocorrência para gerar um alerta. Como os monitores que rodam a cada minuto podem encontrar o mesmo evento várias vezes, o intervalo mínimo entre notificações de cada monitor ficou em dez minutos.

Esse intervalo reduz os avisos repetidos, mas uma segunda conta criada nesse período pode ficar sem aviso próprio. O Wazuh continua registrando os eventos para consulta.

> **Por que uma alteração pode aparecer no painel antes da notificação?**
>
> A [configuração do agente]({{ arquivos }}/configs/agent.conf) permite registrar alterações em tempo real (`realtime`). Já o monitor de arquivos consulta os eventos a cada cinco minutos.

<details>
  <summary>Captura de tela dos quatro monitores durante os testes</summary>
  <a href="evidence/images/monitores-wazuh.png"><img src="evidence/images/monitores-wazuh.png" alt="Tela do Wazuh com os quatro monitores habilitados no ambiente original"></a>
  <p>As cópias disponíveis no repositório estão desativadas e sem o identificador do canal original.</p>
</details>

### Notificações por webhook

A autenticação SMTP do Gmail falhou nos testes de envio por e-mail. Como o objetivo era validar a entrega dos alertas fora do Wazuh, optei por um webhook. No Webhook.site foi possível conferir o horário de recebimento e o conteúdo de cada mensagem.

<h2 id="evidencias">Resultados dos testes</h2>

Os resultados abaixo vêm de duas sessões de teste, com horários apresentados no fuso de Brasília (UTC−3).

### Alteração de arquivos com sudo

Em 17 de agosto de 2025, o comando `touch` atualizou a data de modificação de `/etc/passwd` e `/etc/ssh/sshd_config`. Nos [registros do teste]({{ arquivos }}/evidence/eventos.json#L2-L89), o FIM indica que só o atributo `mtime` mudou. O conteúdo dos dois arquivos permaneceu intacto.

![Terminal do Ubuntu com os dois comandos touch](evidence/terminal.png)

“Escalação de Privilégio” é o nome original do monitor de `sudo` no TCC. A regra `5402` registra a execução bem-sucedida de um comando como `root`. Uma atividade administrativa autorizada também atende a esse critério.

[![Painel do Wazuh com os alertas de sudo e FIM](evidence/alertas.png)](evidence/alertas.png)

Segundo a [transcrição das notificações]({{ arquivos }}/evidence/webhook.txt), o aviso de `sudo` chegou às 02:14:06, **cinco segundos antes do primeiro `touch`**. A consulta cobriu os cinco minutos até as 02:14:05 e encontrou duas ocorrências. Os registros disponíveis não permitem identificar quais comandos geraram o aviso.

Às 02:18:06, o webhook recebeu a notificação de FIM com duas ocorrências, número compatível com as alterações nos dois arquivos.

<h3 id="conta">Criação de conta no Ubuntu</h3>

Na demonstração de 1º de setembro de 2025, o Wazuh registrou a criação da conta às 18h11 e o [registro do alerta]({{ arquivos }}/evidence/alertas.csv?plain=1#L10) às 18h12. A notificação informa o total de ocorrências. O campo `data.dstuser` do evento identifica a conta.

<figure class="registro">
  <figcaption>Campos da <a href="#demonstracao" data-video-time="239">notificação no vídeo</a></figcaption>
  <pre><code>Monitor: Evento Critico - Criação de Usuário
Total de ocorrências na janela: 1</code></pre>
</figure>

<figure class="registro">
  <figcaption>Trecho do <a href="{{ arquivos }}/evidence/eventos.json#L90-L106">evento em JSON</a></figcaption>
  <pre><code>"decoder": { "name": "useradd" },
"data": { "dstuser": "insider" }</code></pre>
</figure>

<h3 id="conclusao">Conclusão</h3>

<p class="conclusao"><strong>Quem autorizou a criação da conta?</strong> O Wazuh identificou a conta <code>insider</code>, mas a aprovação ficou fora da automação. No processo proposto, a equipe de Segurança usaria o nome da conta para localizar o pedido, conferir quem o aprovou e comparar as permissões concedidas com a justificativa.</p>

O teste com `sudo` mostrou como a proximidade dos horários pode levar a equipe a associar um aviso ao comando errado. Se repetisse o teste, incluiria na mensagem um link para consultar no Wazuh os eventos daquele intervalo, com os mesmos filtros do monitor.

<a class="back-to-demo" href="#demonstracao">Voltar à demonstração ↑</a>

# mcp-devops

MCP Server para validações DevOps em servidores Linux remotos via SSH.

Suporta dois modos de transporte:
- **stdio** (local) - o Cursor executa o processo diretamente
- **HTTP Streamable** (remoto) - roda como servidor web, acessível por qualquer IDE via rede

## Instalação

```bash
cd /home/daniloevalt/mcp-devops
npm install
npm run build
```

## Modos de operação

### Modo stdio (local, padrão)

O Cursor inicia o servidor como processo filho. Ideal para uso local na mesma máquina.

```bash
npm start
# ou
node build/index.js
```

Configuração no `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "mcp-devops": {
      "command": "node",
      "args": ["/home/daniloevalt/mcp-devops/build/index.js"]
    }
  }
}
```

### Modo HTTP (remoto, via rede)

Roda como servidor HTTP standalone. Qualquer IDE com suporte MCP pode se conectar pela rede.

```bash
npm run start:http
# ou com porta customizada
node build/index.js --http --port=8080
# ou via variáveis de ambiente
MCP_MODE=http MCP_PORT=8080 node build/index.js
```

Configuração no `~/.cursor/mcp.json` (na IDE cliente):

```json
{
  "mcpServers": {
    "mcp-devops-remote": {
      "url": "http://<IP_DO_SERVIDOR>:3000/mcp"
    }
  }
}
```

Endpoints disponíveis:
- `POST /mcp` - endpoint MCP principal (JSON-RPC)
- `GET /mcp` - SSE para notificações server-to-client
- `DELETE /mcp` - encerramento de sessão
- `GET /health` - health check

## Tools disponíveis

**Gerenciamento de hosts:**
- `list_hosts` - Lista todos os hosts registrados no inventário
- `add_host` - Registra um novo host SSH
- `remove_host` - Remove um host do inventário

**Validações DevOps:**
- `check_disk` - Verifica uso de disco (df -h)
- `check_cpu` - Verifica uso de CPU, load average e top processos
- `check_memory` - Verifica uso de memória RAM e swap
- `check_service` - Verifica status de um serviço systemd
- `test_nginx_config` - Testa configuração do NGINX (nginx -t)
- `test_apache_config` - Testa configuração do Apache (apachectl configtest)
- `check_port` - Verifica se uma porta está escutando
- `get_logs` - Obtém últimas linhas de log de um serviço (journalctl)
- `exec_command` - Executa qualquer comando (escape hatch)

## Uso

No chat do Cursor (ou qualquer IDE MCP), use linguagem natural:

- "Liste os hosts registrados"
- "Adicione o host web-prod com IP 10.0.0.1 e usuário admin"
- "Verifique o espaço em disco do servidor web-prod"
- "Verifique se o serviço nginx está rodando no web-prod"
- "Teste a configuração do NGINX no web-prod"
- "Mostre as últimas 100 linhas de log do apache2 no web-prod"

## Arquitetura

```
                ┌─────────────────────┐
                │   Cursor / IDE      │
                │   (MCP Client)      │
                └─────────┬───────────┘
                          │
              ┌───────────┴───────────┐
              │                       │
        ┌─────▼─────┐         ┌──────▼──────┐
        │   stdio    │         │  HTTP/SSE   │
        │ (local)    │         │ (remoto)    │
        └─────┬──────┘         └──────┬──────┘
              │                       │
              └───────────┬───────────┘
                          │
                ┌─────────▼───────────┐
                │   McpServer         │
                │   (tools DevOps)    │
                └─────────┬───────────┘
                          │
                ┌─────────▼───────────┐
                │   SSH Pool          │
                └──┬──────┬───────┬───┘
                   │      │       │
              ┌────▼─┐ ┌──▼──┐ ┌──▼──┐
              │Srv A │ │Srv B│ │Srv N│
              └──────┘ └─────┘ └─────┘
```

## Inventário de hosts

Os hosts são armazenados em `~/.mcp-devops/hosts.json` com permissões restritas (600).

## Segurança

- Prefira utilizar senhas fortes que serão passadas via variável de ambiente `SSH_PASSWORD`
- O arquivo de hosts tem permissões restritas (chmod 600)
- As tools de alto nível limitam os comandos executáveis
- Inputs são sanitizados para prevenir injeção de comandos
- Conexões SSH têm timeout configurável
- No modo HTTP, considere usar um reverse proxy (nginx) com TLS para exposição na rede

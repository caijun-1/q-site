---
id: skill-mcp-setup
name: MCP 接入助手
description: 根据要接入的能力挑选 stdio MCP server，生成可直接写入 mcp.json 的配置，并检查命令、参数、环境变量和风险。适用于新增 MCP、迁移旧配置、排查 server 启动失败。
version: 1.0.0
tools: [read_file, write_file, shell]
tags: [mcp, config, setup]
---

# MCP 接入助手

Q 只通过本机 stdio 子进程连接 MCP server。先确认「有没有可执行的命令」，再谈配置；remote / HTTP 条目不能直接写进 Q。

## 适用场景

- 用户想接文件、数据库、浏览器、搜索等外部能力。
- 已有 `mcp.json`，但某个 server 启动失败或工具列表为空。
- 需要把别的客户端配置迁移到 Q。

## 工作流程

1. **确认能力与边界**：要读写文件、查数据库还是调用远程 API？需要哪些工具？
2. **选 stdio server**：优先官方或维护活跃的 npm / PyPI 包；记录包名、版本和启动命令。
3. **生成配置**：一个 server 一个键，字段只有 `command`、`args`、`env`、`cwd`、`enabled`。
4. **处理密钥**：`env` 里只写 `${ENV:NAME}` 引用，真实值放系统环境变量；不要把 token 写进配置文件。
5. **最小权限**：文件类 server 的参数尽量指向具体目录，不要直接给整个磁盘。
6. **验证**：保存后重连，确认 `tools/list` 返回工具；失败时看 stderr 和命令是否能在终端直接跑通。

## 配置模板

```json
{
  "servers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "D:\\work"],
      "env": {},
      "enabled": true
    }
  }
}
```

需要密钥时：

```json
{
  "env": {
    "GITHUB_TOKEN": "${ENV:GITHUB_TOKEN}"
  }
}
```

## 常见失败

| 现象 | 先查什么 |
| --- | --- |
| 启动即退出 | 命令是否存在于 PATH；`npx -y` 是否被网络阻断 |
| 握手超时 | server 是否输出非 JSON 的日志到 stdout；改用 stderr |
| 工具列表为空 | server 版本是否支持 tools/list；参数是否缺失 |
| 工具调用被拒 | Q 的审批策略是否把该工具判为高风险 |

## 安全规则

- 不认识的 server 先读源码或 README，确认它会访问哪些路径、发哪些网络请求。
- 需要写盘或执行命令的 server，先在隔离目录试。
- 安装 ≠ 启用；确认配置后再启用，出问题可直接停用。
- 不把 `env` 明文写进仓库或截图。

## 完成检查

- [ ] 命令能在终端独立跑通
- [ ] `env` 只有引用，没有明文密钥
- [ ] 参数范围已收窄
- [ ] 重连后能看到工具列表

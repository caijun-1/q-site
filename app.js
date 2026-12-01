/* Q 资料库 · 单页静态站
   数据在 data/*.json，页面全部由本文件渲染，无构建、无依赖。 */

const ROUTES = {
  overview: { kicker: "OVERVIEW", title: "概览" },
  mcp: { kicker: "CONNECTORS", title: "MCP 连接器" },
  skills: { kicker: "SKILLS", title: "技能" },
  connect: { kicker: "LIBRARY", title: "接入 Q" },
  changelog: { kicker: "CHANGELOG", title: "更新日志" },
  policy: { kicker: "POLICY", title: "审批政策" },
  errors: { kicker: "ERRORS", title: "报错说明" },
};

const state = {
  mcp: null,
  skills: null,
  changelog: null,
  policy: null,
  errors: null,
  library: null,
  route: "overview",
  errorGroup: "all",
  errorQuery: "",
  pendingAnchor: "",
  search: { items: [], index: 0, query: "" },
};

/* 在线市场：官方 MCP Registry + ClawHub。按查询词缓存，避免重复请求。 */
const MARKET = {
  mcp: { cache: new Map(), seq: 0, timer: null },
  skills: { cache: new Map(), seq: 0, timer: null },
};

const $ = (sel) => document.querySelector(sel);

const LIBRARY_INDEX_URL = "https://caijun-1.github.io/q-site/market.json";

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const slug = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const totalErrors = () =>
  (state.errors?.groups ?? []).reduce((sum, group) => sum + group.items.length, 0);

/* ---------------- 基础组件 ---------------- */

function pageHead(kicker, title, lead) {
  return `
    <div class="page-head">
      <div class="kicker">${esc(kicker)}</div>
      <h1 class="page-title">${esc(title)}</h1>
      <p class="lead">${lead}</p>
    </div>`;
}

function sectionHead(num, title, note = "") {
  return `
    <div class="section-head">
      <div>
        <h2>${esc(title)}</h2>
        ${note ? `<p>${esc(note)}</p>` : ""}
      </div>
      <span class="section-num">${esc(num)}</span>
    </div>`;
}

function codeCard(label, code) {
  return `
    <div class="code-card">
      <div class="code-head">
        <span>${esc(label)}</span>
        <button class="copy-btn" data-copy type="button">复制</button>
      </div>
      <pre><code>${esc(code)}</code></pre>
    </div>`;
}

function table(headers, rows) {
  return `
    <div class="table-wrap">
      <table>
        <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
          .join("")}</tbody>
      </table>
    </div>`;
}

function chips(items, cls = "") {
  return `<div class="chips">${items
    .map((item) => `<span class="chip ${cls}">${esc(item)}</span>`)
    .join("")}</div>`;
}

/* ---------------- 概览 ---------------- */

function renderOverview() {
  const mcpCount = state.mcp?.catalog.length ?? 0;
  const skillCount = state.skills?.builtins.length ?? 0;
  const releaseCount = state.changelog?.releases.length ?? 0;
  const errCount = totalErrors();
  const libraryCount = state.library?.items?.length ?? 0;

  const links = [
    {
      route: "connect",
      kicker: "LIBRARY",
      title: "把资料库接进 Q",
      desc: "同步一次索引，在 Q 的扩展市场里直接安装技能与 MCP，安装后再手动启用。",
      count: `${libraryCount} 个可装条目`,
    },
    {
      route: "mcp",
      kicker: "MCP",
      title: "连接外部能力",
      desc: "配置结构、连接握手、RPC 方法，以及官方 Registry 的在线检索。",
      count: `${mcpCount} 个参考项`,
    },
    {
      route: "skills",
      kicker: "SKILL",
      title: "写一份 SKILL.md",
      desc: "三来源优先级、front-matter 字段、内置技能与 ClawHub 在线市场。",
      count: `${skillCount} 个内置技能`,
    },
    {
      route: "changelog",
      kicker: "CHANGELOG",
      title: "看它怎么长出来",
      desc: "从 M1 内核到 v0.8.0 的完整更新记录，按版本倒序排列。",
      count: `${releaseCount} 个版本`,
    },
    {
      route: "policy",
      kicker: "POLICY",
      title: "审批与硬拒绝",
      desc: "三档审批策略、风险评分表、MCP 特例与不可绕过的路径守卫。",
      count: "3 档策略",
    },
    {
      route: "errors",
      kicker: "ERRORS",
      title: "查一个报错码",
      desc: "技能、路径、计划、Git、市场、产物与运行期提示，含中英对照。",
      count: `${errCount} 条说明`,
    },
  ];

  return `
    <div class="hero">
      <div>
        <div class="kicker">Q DATABASE · v${esc(state.changelog?.current ?? "0.8.0")}</div>
        <h1 class="hero-title">一套写给 Q 的<em>公开资料库</em></h1>
        <p class="lead">
          逛在线市场、查 MCP 与技能规范，或把整个资料库接进 Q 的扩展市场。
          字段、阈值与错误码都按 Q v0.8.0 源码整理，不写营销话术。
        </p>
        <div class="hero-actions">
          <a class="btn primary" href="#/mcp">打开市场</a>
          <a class="btn" href="#/connect">接入 Q</a>
          <a class="btn" href="#/errors">查报错</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="hero-mark"><img src="assets/logo.png" alt="Q logo" /></div>
        <div class="hero-specs">
          <div class="spec-row"><span>VERSION</span><b>v${esc(state.changelog?.current ?? "0.8.0")}</b></div>
          <div class="spec-row"><span>MCP</span><b>stdio · 2024-11-05</b></div>
          <div class="spec-row"><span>APPROVAL</span><b>ask / auto / full</b></div>
          <div class="spec-row"><span>SKILLS</span><b>3 sources</b></div>
        </div>
        <p>LOCAL-FIRST · SHARK MODE</p>
      </div>
    </div>

    <div class="stats">
      <div class="stat"><b>${mcpCount}</b><span>参考 MCP server</span></div>
      <div class="stat"><b>${skillCount}</b><span>内置技能</span></div>
      <div class="stat"><b>${releaseCount}</b><span>已发布版本</span></div>
      <div class="stat"><b>${errCount}</b><span>错误码与运行期提示</span></div>
    </div>

    <section class="section">
      ${sectionHead("01", "从这里进入", "市场、规范、接入与参考共用同一份数据，顶栏搜索可以一次查到全部。")}
      <div class="grid-3">
        ${links
          .map(
            (link) => `
          <a class="card link-card" href="#/${link.route}">
            <span class="lc-kicker"><span>${esc(link.kicker)}</span><span>${esc(link.count)}</span></span>
            <h3>${esc(link.title)}</h3>
            <p>${esc(link.desc)}</p>
            <span class="arr">打开 →</span>
          </a>`,
          )
          .join("")}
      </div>
    </section>

    <section class="section">
      ${sectionHead("02", "事实边界", "这份资料库替 Q 记录什么，不替它承诺什么。")}
      <div class="grid-2">
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">内容来自源码</h3>
          <p style="margin:0;color:var(--text-2);font-size:12.5px;line-height:1.8">
            MCP 字段与生命周期来自 <span class="inline-code">src/kernel/mcp.ts</span>，技能规则来自
            <span class="inline-code">skills.ts</span>，审批阈值来自
            <span class="inline-code">policy.ts</span>，报错文案来自
            <span class="inline-code">messages.ts</span>，版本记录来自桌面端更新日志。
          </p>
        </div>
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">目录不是内置集成</h3>
          <p style="margin:0;color:var(--text-2);font-size:12.5px;line-height:1.8">
            MCP 目录收录的是社区参考实现。Q 只负责用 stdio 启动、握手、列工具并适配调用；
            某个 server 能否运行，取决于本机 Node、npm 与网络，以及它自己的依赖。
          </p>
        </div>
      </div>
      <p class="note">
        <b>本地优先。</b>站点是纯静态文件，没有后端、没有统计脚本；主题偏好只写在浏览器的
        localStorage 里。
      </p>
    </section>`;
}

/* ---------------- MCP ---------------- */

function renderMcp() {
  const data = state.mcp;
  if (!data) return emptyState("MCP 数据未加载");

  const fields = data.fields
    .map(
      (field) => `<tr>
        <td><code>${esc(field.key)}</code></td>
        <td>${esc(field.type)}</td>
        <td>${field.required ? '<span class="chip brand">必填</span>' : '<span class="chip">可选</span>'}</td>
        <td>${esc(field.desc)}</td>
      </tr>`,
    )
    .join("");

  const steps = data.lifecycle
    .map(
      (step, index) => `<div class="step">
        <span class="step-num">${String(index + 1).padStart(2, "0")}</span>
        <div><b>${esc(step.step)}</b><p>${esc(step.desc)}</p></div>
      </div>`,
    )
    .join("");

  const rpc = data.rpc
    .map(
      (item) => `<tr>
        <td><code>${esc(item.method)}</code></td>
        <td>${esc(item.params)}</td>
        <td><code>${esc(item.result)}</code></td>
        <td>${esc(item.desc)}</td>
      </tr>`,
    )
    .join("");

  const catalog = data.catalog
    .map(
      (item, index) => `
      <article class="card catalog-card" id="mcp-${slug(item.name)}">
        <div class="cc-top">
          <div>
            <h3>${esc(item.name)}</h3>
            <span class="pkg">${esc(item.package)}</span>
          </div>
          <span class="cc-idx">${String(index + 1).padStart(2, "0")}</span>
        </div>
        <p>${esc(item.desc)}</p>
        <div class="cmd">${esc(item.command)}</div>
        <div class="chips">
          ${item.tags.map((tag) => `<span class="chip">${esc(tag)}</span>`).join("")}
          ${item.env.map((env) => `<span class="chip warn">${esc(env)}</span>`).join("")}
        </div>
        <div class="cc-foot">
          <span class="chip">${esc(item.env.length ? "需要密钥" : "无需密钥")}</span>
          <button class="mini-btn" type="button" data-copy-text="${esc(item.command)}">复制命令</button>
        </div>
      </article>`,
    )
    .join("");

  return `
    ${pageHead(
      "MCP · MODEL CONTEXT PROTOCOL",
      "MCP 连接器",
      esc(data.summary),
    )}

    <div class="page-toc">
      <button type="button" data-scroll="mcp-market">在线市场</button>
      <button type="button" data-scroll="mcp-config">配置</button>
      <button type="button" data-scroll="mcp-lifecycle">生命周期</button>
      <button type="button" data-scroll="mcp-rpc">RPC</button>
      <button type="button" data-scroll="mcp-catalog">参考目录</button>
      <a class="toc-primary" href="#/connect">在 Q 中安装 →</a>
    </div>

    <div class="callout">
      <div>
        <b>想少配一步？</b>
        <p>资料库里的精选 MCP 可以在 Q 里同步后一键安装，安装完默认停用，确认无误再启用。</p>
      </div>
      <a class="btn primary" href="#/connect">接入 Q</a>
    </div>

    <div class="config-meta">
      <span class="chip"><span class="inline-code">${esc(data.configPath)}</span></span>
      <span class="chip">protocol ${esc(data.protocolVersion)}</span>
      <span class="chip">timeout ${esc(data.timeoutMs / 1000)}s</span>
      <span class="chip">tool ${esc(data.toolPrefix)}</span>
    </div>

    <section class="section" id="mcp-market">
      ${sectionHead("01", "在线市场", "实时读取官方 MCP Registry，优先展示可直接以 stdio 运行的条目。")}
      <div class="market-bar">
        <label class="market-search">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>
          <input id="mcpMarketSearch" type="search" placeholder="搜索官方 Registry：filesystem、postgres、github…" autocomplete="off" />
        </label>
        <button class="market-btn" id="mcpMarketBtn" type="button">搜索</button>
        <a class="market-link" href="https://registry.modelcontextprotocol.io/" target="_blank" rel="noreferrer">官方 Registry ↗</a>
      </div>
      <div class="market-grid" id="mcpMarket"><div class="market-loading">正在读取官方 Registry…</div></div>
      <p class="note muted">
        这里用于发现社区 server；Q 只通过本机 stdio 子进程连接，带 npm / PyPI 包的条目可以把命令复制进
        <span class="inline-code">mcp.json</span>。资料库精选条目则可以直接同步到 Q 里安装。
      </p>
    </section>

    <section class="section" id="mcp-config">
      ${sectionHead("02", "配置文件", "一个 servers 映射，键是 server 名，值是启动参数。")}
      ${codeCard("mcp.json", JSON.stringify(data.configExample, null, 2))}
      <p class="note muted">${esc(data.configNote)}</p>
      <div class="table-wrap" style="margin-top:16px">
        <table>
          <thead><tr><th>字段</th><th>类型</th><th>状态</th><th>说明</th></tr></thead>
          <tbody>${fields}</tbody>
        </table>
      </div>
    </section>

    <section class="section" id="mcp-lifecycle">
      ${sectionHead("03", "连接生命周期", "单个 server 失败不会拖垮整份配置。")}
      <div class="steps">${steps}</div>
      <p class="note">${data.notes.map(esc).join("<br />")}</p>
    </section>

    <section class="section" id="mcp-rpc">
      ${sectionHead("04", "RPC 方法", "桌面端通过内核的 JSON-RPC 管理连接。")}
      <div class="table-wrap">
        <table>
          <thead><tr><th>方法</th><th>参数</th><th>返回</th><th>说明</th></tr></thead>
          <tbody>${rpc}</tbody>
        </table>
      </div>
    </section>

    <section class="section" id="mcp-catalog">
      ${sectionHead("05", "参考 server 目录", "选择后把 command 写进 mcp.json；需要密钥的值用 ${ENV:NAME} 引用。")}
      <div class="grid-auto">${catalog}</div>
      <p class="note">
        <b>安装前确认：</b>本机有 Node 20+ 与 npm；命令首次运行会通过 npx 拉取包。
        含密钥的 server 建议先设置同名环境变量，再在配置里写
        <span class="inline-code">\${ENV:NAME}</span>，避免明文落盘。
      </p>
    </section>`;
}

/* ---------------- 技能 ---------------- */

function renderSkills() {
  const data = state.skills;
  if (!data) return emptyState("技能数据未加载");

  const sourceRows = data.sources
    .map(
      (source) => `<tr>
        <td><span class="chip brand">${esc(source.label)}</span></td>
        <td><code>${esc(source.path)}</code></td>
        <td>${esc(source.priority)}</td>
        <td>${esc(source.desc)}</td>
      </tr>`,
    )
    .join("");

  const fieldRows = data.fields
    .map(
      (field) => `<tr>
        <td><code>${esc(field.key)}</code></td>
        <td>${field.required ? '<span class="chip brand">必填</span>' : '<span class="chip">可选</span>'}</td>
        <td>${esc(field.desc)}</td>
      </tr>`,
    )
    .join("");

  const steps = data.lifecycle
    .map(
      (step, index) => `<div class="step">
        <span class="step-num">${String(index + 1).padStart(2, "0")}</span>
        <div><p style="margin:0">${esc(step)}</p></div>
      </div>`,
    )
    .join("");

  const builtins = data.builtins
    .map(
      (skill) => `
      <article class="card skill-card" id="skill-${slug(skill.id)}">
        <div class="sk-top">
          <h3>${esc(skill.id)}</h3>
          <span class="sk-ver">v${esc(skill.version)}</span>
        </div>
        <p>${esc(skill.description)}</p>
        <div class="chips">${skill.tags
          .map((tag) => `<span class="chip">${esc(tag)}</span>`)
          .join("")}</div>
        <div class="sk-tools">tools: ${esc(skill.tools.join(", "))}</div>
      </article>`,
    )
    .join("");

  return `
    ${pageHead("SKILL · SKILL.MD", "技能", esc(data.summary))}

    <div class="page-toc">
      <button type="button" data-scroll="skill-market">在线市场</button>
      <button type="button" data-scroll="skill-builtins">内置技能</button>
      <button type="button" data-scroll="skill-sources">来源</button>
      <button type="button" data-scroll="skill-format">SKILL.md</button>
      <button type="button" data-scroll="skill-limits">白名单</button>
      <button type="button" data-scroll="skill-scan">扫描</button>
      <a class="toc-primary" href="#/connect">在 Q 中安装 →</a>
    </div>

    <div class="callout">
      <div>
        <b>ClawHub 用来逛，资料库用来装。</b>
        <p>ClawHub 是第三方目录；资料库精选技能可以在 Q 里同步后一键安装，安装完在扩展页启用。</p>
      </div>
      <a class="btn primary" href="#/connect">接入 Q</a>
    </div>

    <section class="section" id="skill-market">
      ${sectionHead("01", "在线市场", "实时读取 ClawHub 技能市场；查询为空时按下载量展示热门技能。")}
      <div class="market-bar">
        <label class="market-search">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>
          <input id="skillMarketSearch" type="search" placeholder="搜索技能：pdf、design、excel…" autocomplete="off" />
        </label>
        <button class="market-btn" id="skillMarketBtn" type="button">搜索</button>
        <a class="market-link" href="https://clawhub.ai/" target="_blank" rel="noreferrer">ClawHub ↗</a>
      </div>
      <div class="market-grid" id="skillMarket"><div class="market-loading">正在读取 ClawHub…</div></div>
      <p class="note muted">
        第三方技能同样使用 <span class="inline-code">SKILL.md</span>，需要你自己下载并阅读正文。
        安装前确认它声明的工具与要访问的路径，别直接给 shell 全权限。
      </p>
    </section>

    <section class="section" id="skill-builtins">
      ${sectionHead("02", "内置技能", "随 Q 提供，工具白名单都包含 shell 与文件读写。")}
      <div class="grid-auto">${builtins}</div>
    </section>

    <section class="section" id="skill-sources">
      ${sectionHead("03", "三个来源", "同 id 时按优先级覆盖，工作区永远赢。")}
      <div class="table-wrap">
        <table>
          <thead><tr><th>来源</th><th>路径</th><th>优先级</th><th>说明</th></tr></thead>
          <tbody>${sourceRows}</tbody>
        </table>
      </div>
    </section>

    <section class="section" id="skill-format">
      ${sectionHead("04", "SKILL.md 结构", "front-matter 只支持扁平键值，不支持嵌套对象。")}
      ${codeCard("SKILL.md", data.frontMatterExample)}
      <div class="table-wrap" style="margin-top:16px">
        <table>
          <thead><tr><th>字段</th><th>状态</th><th>说明</th></tr></thead>
          <tbody>${fieldRows}</tbody>
        </table>
      </div>
    </section>

    <section class="section" id="skill-limits">
      ${sectionHead("05", "白名单与上限", "缺省只给只读工具，激活后再按声明收窄。")}
      <div class="grid-2">
        <div class="card">
          <div class="lc-kicker" style="font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;color:var(--text-3)">DEFAULT TOOLS</div>
          <h3 style="margin:6px 0 10px;font-size:14px">未声明 tools 时的默认集合</h3>
          ${chips(data.defaults.tools)}
        </div>
        <div class="card">
          <div class="lc-kicker" style="font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;color:var(--text-3)">ALWAYS ALLOWED</div>
          <h3 style="margin:6px 0 10px;font-size:14px">任何技能下都放行</h3>
          ${chips(data.defaults.alwaysAllowed, "ok")}
        </div>
      </div>
      <div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        <div class="stat"><b>${data.defaults.catalogMaxChars}</b><span>技能清单总字数上限</span></div>
        <div class="stat"><b>${data.defaults.descriptionMaxChars}</b><span>单条描述截断上限</span></div>
      </div>
      <p class="note">${esc(data.defaults.note)}</p>
    </section>

    <section class="section" id="skill-scan">
      ${sectionHead("06", "扫描流程", "单条坏文件只标 error，不会让整批技能消失。")}
      <div class="steps">${steps}</div>
    </section>`;
}

/* ---------------- 接入 Q ---------------- */

function renderConnect() {
  const items = state.library?.items ?? [];
  const typeLabel = { skill: "技能", mcp: "MCP", plugin: "插件" };
  const rows = items.map((item) => [
    `<code>${esc(item.id)}</code>`,
    `<span class="chip">${esc(typeLabel[item.type] || item.type)}</span>`,
    `v${esc(item.version)}`,
    esc(item.description),
  ]);
  const count = items.length;

  return `
    ${pageHead(
      "LIBRARY · INSTALL TO Q",
      "接入 Q",
      "把资料库当作 Q 的远程索引：同步一次，以后在扩展市场里安装技能与 MCP，不用再手动复制配置。",
    )}

    <div class="callout">
      <div>
        <b>资料库地址</b>
        <p class="inline-code">${esc(LIBRARY_INDEX_URL)}</p>
      </div>
      <button class="btn primary" type="button" data-copy-text="${esc(LIBRARY_INDEX_URL)}">复制地址</button>
    </div>

    <section class="section">
      ${sectionHead(
        "01",
        "三步接入",
        count ? `当前索引包含 ${count} 个可安装条目；安装不等于启用。` : "索引文件未加载时仍可复制地址，在 Q 里同步。",
      )}
      <div class="steps">
        <div class="step">
          <span class="step-num">01</span>
          <div><b>复制资料库地址</b><p>用上面的按钮复制 <span class="inline-code">market.json</span> 的 HTTPS 地址。</p></div>
        </div>
        <div class="step">
          <span class="step-num">02</span>
          <div><b>在 Q 里同步</b><p>打开 设置 → 扩展 → 市场，在「远程资料库」粘贴地址，点「同步资料库」。</p></div>
        </div>
        <div class="step">
          <span class="step-num">03</span>
          <div><b>安装并启用</b><p>在「扩展市场」点安装；MCP 会写入 mcp.json 并默认停用，技能落到市场目录。启用后 MCP 建议开新会话。</p></div>
        </div>
      </div>
      ${codeCard("远程资料库地址", LIBRARY_INDEX_URL)}
    </section>

    <section class="section">
      ${sectionHead("02", "资料库里有什么", "同步后这些条目会出现在 Q 的扩展市场列表里。")}
      ${
        items.length
          ? table(["条目", "类型", "版本", "说明"], rows)
          : `<p class="note muted">没有读到 <span class="inline-code">market.json</span>，刷新页面或直接到
              <a href="market.json" target="_blank" rel="noreferrer">索引文件</a> 查看。</p>`
      }
    </section>

    <section class="section">
      ${sectionHead("03", "边界与安全", "哪些能装、装完是什么状态、哪些不要装。")}
      <div class="grid-2">
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">远程只装技能与 MCP</h3>
          <p style="margin:0;color:var(--text-2);font-size:12.5px;line-height:1.8">
            插件包含可执行代码，Q 不允许从远程资料库直接安装；插件仍走「本地安装」。
            远程条目只接受 HTTPS，本机调试可用 localhost。
          </p>
        </div>
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">安装 ≠ 启用</h3>
          <p style="margin:0;color:var(--text-2);font-size:12.5px;line-height:1.8">
            技能与 MCP 安装后默认停用。技能在扩展页启用后进入模型上下文；
            MCP 启用会按配置启动本机子进程并重连，建议开新会话再使用。
          </p>
        </div>
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">同步只换索引</h3>
          <p style="margin:0;color:var(--text-2);font-size:12.5px;line-height:1.8">
            同步会替换本地索引，但不会改动已安装条目；离线或地址失效时只标记 stale，
            已装内容照常可用。
          </p>
        </div>
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">装前读正文</h3>
          <p style="margin:0;color:var(--text-2);font-size:12.5px;line-height:1.8">
            资料库条目也会被模型读取。第三方技能先看它声明的工具、要访问的路径和网络请求，
            不要直接给含糊的 shell 全权限。
          </p>
        </div>
      </div>
      <p class="note muted">
        索引结构：<span class="inline-code">schemaVersion: 1</span>、<span class="inline-code">items[]</span>；
        每个条目的 <span class="inline-code">source.kind = "http"</span> 指向一个 JSON 条目包。
      </p>
    </section>`;
}

/* ---------------- 更新日志 ---------------- */

function renderChangelog() {
  const data = state.changelog;
  if (!data) return emptyState("更新日志未加载");

  const releases = data.releases
    .map(
      (release) => `
      <article class="release ${release.version.replace(/^v/, "") === data.current ? "current" : ""}">
        <div class="release-meta">
          <b>${esc(release.version)}</b>
          <span>${esc(release.date)}</span>
        </div>
        <div class="release-body">
          <ul>${release.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          <div class="chips">${release.tags
            .map((tag) => `<span class="chip brand">${esc(tag)}</span>`)
            .join("")}</div>
        </div>
      </article>`,
    )
    .join("");

  const milestones = data.milestones
    .map(
      (item) => `
      <div class="milestone">
        <b>${esc(item.version)}</b>
        <span>${esc(item.label)}</span>
        <p>${esc(item.desc)}</p>
      </div>`,
    )
    .join("");

  return `
    ${pageHead(
      "CHANGELOG · v" + esc(data.current),
      "更新日志",
      "按版本倒序排列。前五个里程碑记录内核从会话、模型、工具到提示词的搭建顺序。",
    )}
    <section class="section">
      ${sectionHead("01", "版本记录", "内容与桌面端更新日志弹窗保持一致。")}
      <div class="timeline">${releases}</div>
    </section>
    <section class="section">
      ${sectionHead("02", "内核里程碑", "M1 到 M5：先跑通协议，再接模型与工具。")}
      <div class="milestones">${milestones}</div>
    </section>`;
}

/* ---------------- 审批政策 ---------------- */

function decisionLabel(value) {
  if (value === "auto") return "自动";
  if (value === "ask") return "询问";
  return "拒绝";
}

function renderPolicy() {
  const data = state.policy;
  if (!data) return emptyState("政策数据未加载");

  const modes = data.modes
    .map(
      (mode) => `
      <article class="card mode-card ${esc(mode.id)}">
        <span class="mode-id">MODE · ${esc(mode.id)}</span>
        <h3>${esc(mode.label)}</h3>
        <p>${esc(mode.desc)}</p>
        <div class="matrix">
          <div><span>LOW</span>${decisionLabel(mode.low)}</div>
          <div><span>MEDIUM</span>${decisionLabel(mode.medium)}</div>
          <div><span>HIGH</span>${decisionLabel(mode.high)}</div>
        </div>
      </article>`,
    )
    .join("");

  const thresholds = data.thresholds
    .map(
      (item) => `<tr>
        <td><span class="chip ${item.color}">${esc(item.level)}</span></td>
        <td><code>${esc(item.range)}</code></td>
        <td>${item.level === "low" ? "直接执行" : item.level === "medium" ? "按策略询问或执行" : "默认拒绝（完全访问除外）"}</td>
      </tr>`,
    )
    .join("");

  const riskRows = data.riskTable
    .map((row) => {
      const level = row.score >= 70 ? "high" : row.score >= 30 ? "medium" : "low";
      const cls = level === "high" ? "high" : level === "medium" ? "medium" : "";
      return `<div class="risk-row">
        <div class="rt-name">${esc(row.tool)}<span class="rt-reason">${esc(row.reason)}</span></div>
        <div class="bar"><i class="${cls}" style="width:${Math.min(100, row.score)}%"></i></div>
        <div class="rt-score">${esc(row.score)}</div>
      </div>`;
    })
    .join("");

  const denies = data.hardDeny
    .map(
      (item) => `
      <div class="deny-item">
        <div><b>${esc(item.title)}</b><code>${esc(item.code)}</code></div>
        <p>${esc(item.desc)}</p>
      </div>`,
    )
    .join("");

  return `
    ${pageHead("POLICY · APPROVAL", "审批政策", esc(data.summary))}

    <section class="section">
      ${sectionHead("01", "三档策略", "同一套打分，三种放行方式。")}
      <div class="grid-3">${modes}</div>
      <p class="note muted">${esc(data.kernelNote)}</p>
    </section>

    <section class="section">
      ${sectionHead("02", "风险分档", "分数只升不降：模型复核与额外规则都只能把风险抬高。")}
      <div class="table-wrap">
        <table>
          <thead><tr><th>档位</th><th>分数</th><th>手动审批下的结果</th></tr></thead>
          <tbody>${thresholds}</tbody>
        </table>
      </div>
      <p class="note">
        路径越界会额外抬高分数：目标位于工作目录之外记 90，路径包含
        <span class="inline-code">..</span> 记 85。两项都只影响分数，真正拦截由下方的路径守卫完成。
      </p>
    </section>

    <section class="section">
      ${sectionHead("03", "工具基础分", "未注册工具按 50 处理，外部 MCP 工具按 55 处理。")}
      <div class="card" style="padding:8px 18px">${riskRows}</div>
    </section>

    <section class="section">
      ${sectionHead("04", "硬拒绝", "这部分不经过审批，批准了也不会执行。")}
      <div class="deny-list">${denies}</div>
      <p class="note">${data.guards.map(esc).join("<br />")}</p>
    </section>

    <section class="section">
      ${sectionHead("05", "MCP 特例与危险命令", "外部工具需要一次显式确认；危险 shell 命令直接抬到 95 分。")}
      <div class="grid-2">
        <div class="card">
          <h3 style="margin:0 0 8px;font-size:14px">外部 MCP 工具</h3>
          <p style="margin:0 0 10px;color:var(--text-2);font-size:12.5px;line-height:1.8">${esc(data.mcpPolicy.rule)}</p>
          <p style="margin:0;color:var(--text-3);font-size:11.5px;line-height:1.7">${esc(data.mcpPolicy.effect)}</p>
        </div>
        <div class="card">
          <h3 style="margin:0 0 10px;font-size:14px">命中即 95 分</h3>
          ${chips(data.dangerousCommands, "danger")}
        </div>
      </div>
    </section>`;
}

/* ---------------- 报错说明 ---------------- */

function errCard(item, groupTitle) {
  const rev = item.reversible
    ? '<span class="chip ok">可撤销</span>'
    : '<span class="chip danger">不可撤销</span>';
  return `
    <article class="err-card" id="err-${slug(item.code)}">
      <div class="ec-top">
        <span class="err-code">${esc(item.code)}</span>
        <div class="chips">
          <span class="chip">${esc(groupTitle)}</span>
          ${rev}
        </div>
      </div>
      <p class="err-zh">${esc(item.zh)}</p>
      <p class="err-en">${esc(item.en)}</p>
    </article>`;
}

function renderErrors() {
  const data = state.errors;
  if (!data) return emptyState("报错数据未加载");

  const query = state.errorQuery.trim().toLowerCase();
  const groups = data.groups
    .filter((group) => state.errorGroup === "all" || group.id === state.errorGroup)
    .map((group) => {
      const items = group.items.filter((item) => {
        if (!query) return true;
        return `${item.code} ${item.zh} ${item.en}`.toLowerCase().includes(query);
      });
      return { ...group, items };
    })
    .filter((group) => group.items.length > 0);

  const count = groups.reduce((sum, group) => sum + group.items.length, 0);

  const filters = [
    `<button class="filter-chip ${state.errorGroup === "all" ? "active" : ""}" data-group="all">全部 · ${totalErrors()}</button>`,
    ...data.groups.map(
      (group) =>
        `<button class="filter-chip ${state.errorGroup === group.id ? "active" : ""}" data-group="${esc(group.id)}">${esc(group.title)} · ${group.items.length}</button>`,
    ),
  ].join("");

  const body = groups.length
    ? groups
        .map(
          (group) => `
        <section class="err-group">
          <div class="err-group-head">
            <h3>${esc(group.title)}</h3>
            <span>${group.items.length} 条</span>
          </div>
          ${group.note ? `<p class="note muted" style="margin:0 0 12px">${esc(group.note)}</p>` : ""}
          <div class="err-grid">${group.items.map((item) => errCard(item, group.title)).join("")}</div>
        </section>`,
        )
        .join("")
    : `<div class="empty">没有匹配的条目，换个关键词或切回「全部」。</div>`;

  return `
    ${pageHead("ERRORS · HINTS", "报错说明", esc(data.summary))}
    <div class="filter-row">
      ${filters}
      <span class="spacer"></span>
      <input class="filter-input" id="errFilter" type="search" placeholder="筛选错误码或文案" value="${esc(state.errorQuery)}" />
      <span class="filter-count">${count} / ${totalErrors()}</span>
    </div>
    ${body}
    <p class="note muted" style="margin-top:26px">${esc(data.sourceNote)}</p>`;
}

/* ---------------- 在线市场 ---------------- */

function compactCount(value) {
  const num = Number(value) || 0;
  if (num >= 10000) return `${(num / 10000).toFixed(1).replace(/\.0$/, "")} 万`;
  return String(num);
}

async function fetchJson(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function mcpCommand(pkg) {
  if (!pkg?.identifier) return "";
  const args = (pkg.runtimeArguments ?? [])
    .map((item) => (typeof item === "string" ? item : item?.value))
    .filter((value) => typeof value === "string" && value.trim());
  const hint = (pkg.runtimeHint || "").trim();
  if (pkg.registryType === "npm") {
    return `${hint || "npx"} ${args.length ? args.join(" ") : "-y"} ${pkg.identifier}`;
  }
  if (pkg.registryType === "pypi") {
    return `${hint || "uvx"} ${args.join(" ")} ${pkg.identifier}`.replace(/\s+/g, " ");
  }
  if (pkg.registryType === "oci") {
    return `docker run -i --rm ${pkg.identifier}`;
  }
  // 其它包类型（如 dxt）没有可直接落地的本地命令，交给来源页说明。
  return "";
}

function mcpRunRank(server) {
  const pkg = (server.packages ?? [])[0];
  if (!pkg) return 2;
  const type = pkg.registryType;
  const stdio = !pkg.transport || pkg.transport.type === "stdio";
  return (type === "npm" || type === "pypi" || type === "oci") && stdio ? 0 : 1;
}

function renderMcpMarket(items) {
  const box = $("#mcpMarket");
  if (!box) return;
  if (!items.length) {
    box.innerHTML = `<div class="market-loading">没有匹配的 server，换个关键词试试。</div>`;
    return;
  }
  box.innerHTML = items
    .map((server) => {
      const pkg = (server.packages ?? [])[0];
      const remote = (server.remotes ?? [])[0];
      const cmd = pkg ? mcpCommand(pkg) : "";
      const requiredEnv = (pkg?.environmentVariables ?? []).filter((item) => item?.isRequired).length;
      const transport = pkg
        ? `${pkg.registryType || "package"} · ${pkg.transport?.type || "stdio"}`
        : remote
          ? `remote · ${remote.type || "http"}`
          : "registry";
      const link =
        server.repository?.url ||
        server.websiteUrl ||
        `https://registry.modelcontextprotocol.io/?search=${encodeURIComponent(server.name || "")}`;
      return `
        <article class="market-card">
          <div>
            <h3>${esc(server.title || server.name)}</h3>
            <span class="mk-sub">${esc(server.name)} · v${esc(server.version || "—")}</span>
          </div>
          <p class="mk-desc">${esc(server.description || "该条目没有提供描述。")}</p>
          <div class="chips">
            <span class="chip">${esc(transport)}</span>
            ${requiredEnv ? `<span class="chip warn">${requiredEnv} 个必填环境变量</span>` : ""}
          </div>
          ${cmd ? `<div class="mk-cmd">${esc(cmd)}</div>` : remote?.url ? `<div class="mk-cmd">${esc(remote.url)}</div>` : ""}
          <div class="mk-actions">
            <a class="mini-btn" href="${esc(link)}" target="_blank" rel="noreferrer">查看来源 ↗</a>
            ${cmd ? `<button class="mini-btn" type="button" data-copy-text="${esc(cmd)}">复制命令</button>` : `<span class="chip">${remote ? "远程" : "非标准包"}</span>`}
          </div>
        </article>`;
    })
    .join("");
}

async function loadMcpMarket(query = "") {
  const box = $("#mcpMarket");
  if (!box) return;
  const key = query.trim().toLowerCase();
  const seq = ++MARKET.mcp.seq;
  if (MARKET.mcp.cache.has(key)) {
    renderMcpMarket(MARKET.mcp.cache.get(key));
    return;
  }
  box.innerHTML = `<div class="market-loading">正在读取官方 Registry…</div>`;
  try {
    const url = new URL("https://registry.modelcontextprotocol.io/v0/servers");
    url.searchParams.set("limit", "100");
    url.searchParams.set("version", "latest");
    if (key) url.searchParams.set("search", query.trim());
    const data = await fetchJson(url.toString());
    const all = (data.servers ?? []).map((entry) => entry?.server).filter(Boolean);
    // stdio 可运行的包优先；远程与其它包类型保留，但排在后面。
    const items = all
      .map((server, index) => ({ server, rank: mcpRunRank(server), index }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .slice(0, 12)
      .map((entry) => entry.server);
    MARKET.mcp.cache.set(key, items);
    if (seq === MARKET.mcp.seq) renderMcpMarket(items);
  } catch (error) {
    if (seq !== MARKET.mcp.seq) return;
    box.innerHTML = `<div class="market-error">在线市场暂时不可用（${esc(error.message)}）。可以直接访问
      <a href="https://registry.modelcontextprotocol.io/" target="_blank" rel="noreferrer">官方 Registry</a>
      <button class="market-btn" type="button" data-retry="mcp" style="margin-left:8px">重试</button></div>`;
  }
}

function normalizeClawSkill(item) {
  const owner = item.ownerHandle || item.native?.ownerHandle || "";
  const slug = item.slug || item.native?.skill?.slug || "";
  const skill = item.native?.skill ?? {};
  const stats = item.stats ?? skill.stats ?? {};
  const canonical = item.canonicalUrl || item.links?.canonical || (owner && slug ? `/${owner}/skills/${slug}` : "/");
  return {
    slug,
    owner,
    title: item.displayName || skill.displayName || slug,
    summary: item.summary || skill.summary || "",
    downloads: item.downloads ?? stats.downloads ?? 0,
    categories: item.categories ?? skill.categories ?? [],
    url: `https://clawhub.ai${canonical.startsWith("/") ? canonical : `/${canonical}`}`,
  };
}

function renderSkillMarket(items) {
  const box = $("#skillMarket");
  if (!box) return;
  if (!items.length) {
    box.innerHTML = `<div class="market-loading">没有匹配的技能，换个关键词试试。</div>`;
    return;
  }
  box.innerHTML = items
    .map(
      (skill) => `
      <article class="market-card">
        <div>
          <h3>${esc(skill.title)}</h3>
          <span class="mk-sub">@${esc(skill.owner || "unknown")} · ${compactCount(skill.downloads)}次下载</span>
        </div>
        <p class="mk-desc">${esc(skill.summary || "该技能没有提供摘要，打开市场页查看正文。")}</p>
        <div class="chips">
          ${(skill.categories ?? [])
            .slice(0, 3)
            .map((category) => `<span class="chip">${esc(category)}</span>`)
            .join("")}
        </div>
        <div class="mk-actions">
          <a class="mini-btn" href="${esc(skill.url)}" target="_blank" rel="noreferrer">打开市场页 ↗</a>
          <span class="chip">SKILL.md</span>
        </div>
      </article>`,
    )
    .join("");
}

async function loadSkillMarket(query = "") {
  const box = $("#skillMarket");
  if (!box) return;
  const key = query.trim().toLowerCase();
  const seq = ++MARKET.skills.seq;
  if (MARKET.skills.cache.has(key)) {
    renderSkillMarket(MARKET.skills.cache.get(key));
    return;
  }
  box.innerHTML = `<div class="market-loading">正在读取 ClawHub…</div>`;
  try {
    const url = key
      ? new URL("https://clawhub.ai/api/v1/search")
      : new URL("https://clawhub.ai/api/v1/skills");
    if (key) {
      url.searchParams.set("q", query.trim());
    } else {
      url.searchParams.set("limit", "12");
      url.searchParams.set("sort", "downloads");
    }
    const data = await fetchJson(url.toString());
    const raw = key ? data.results ?? [] : data.items ?? [];
    const items = raw.map(normalizeClawSkill).filter((skill) => skill.slug);
    MARKET.skills.cache.set(key, items);
    if (seq === MARKET.skills.seq) renderSkillMarket(items);
  } catch (error) {
    if (seq !== MARKET.skills.seq) return;
    box.innerHTML = `<div class="market-error">在线市场暂时不可用（${esc(error.message)}）。可以直接访问
      <a href="https://clawhub.ai/" target="_blank" rel="noreferrer">ClawHub</a>
      <button class="market-btn" type="button" data-retry="skills" style="margin-left:8px">重试</button></div>`;
  }
}

function scheduleMarket(kind, query) {
  clearTimeout(MARKET[kind].timer);
  MARKET[kind].timer = setTimeout(() => {
    if (kind === "mcp") loadMcpMarket(query);
    else loadSkillMarket(query);
  }, 400);
}

function loadMarketForRoute(route) {
  if (route === "mcp") {
    const input = $("#mcpMarketSearch");
    loadMcpMarket(input ? input.value : "");
  } else if (route === "skills") {
    const input = $("#skillMarketSearch");
    loadSkillMarket(input ? input.value : "");
  }
}

/* ---------------- 搜索 ---------------- */

function buildSearchIndex() {
  const items = [];

  for (const item of state.mcp?.catalog ?? []) {
    items.push({
      type: "MCP",
      route: "mcp",
      anchor: `mcp-${slug(item.name)}`,
      title: item.name,
      sub: item.package,
      text: `${item.desc} ${item.command} ${item.tags.join(" ")} ${item.env.join(" ")}`,
    });
  }
  for (const item of state.mcp?.rpc ?? []) {
    items.push({
      type: "MCP",
      route: "mcp",
      anchor: "",
      title: item.method,
      sub: item.desc,
      text: `${item.method} ${item.params} ${item.result} ${item.desc}`,
    });
  }
  for (const item of state.skills?.builtins ?? []) {
    items.push({
      type: "技能",
      route: "skills",
      anchor: `skill-${slug(item.id)}`,
      title: item.id,
      sub: item.description,
      text: `${item.id} ${item.description} ${item.tags.join(" ")} ${item.tools.join(" ")}`,
    });
  }
  for (const release of state.changelog?.releases ?? []) {
    items.push({
      type: "更新",
      route: "changelog",
      anchor: "",
      title: `${release.version} · ${release.date}`,
      sub: release.tags.join(" / "),
      text: `${release.version} ${release.date} ${release.tags.join(" ")} ${release.items.join(" ")}`,
    });
  }
  for (const group of state.errors?.groups ?? []) {
    for (const item of group.items) {
      items.push({
        type: "报错",
        route: "errors",
        anchor: `err-${slug(item.code)}`,
        title: item.code,
        sub: group.title,
        text: `${item.code} ${group.title} ${item.zh} ${item.en}`,
      });
    }
  }
  for (const mode of state.policy?.modes ?? []) {
    items.push({
      type: "政策",
      route: "policy",
      anchor: "",
      title: mode.label,
      sub: mode.desc,
      text: `${mode.label} ${mode.id} ${mode.desc}`,
    });
  }
  for (const item of state.policy?.hardDeny ?? []) {
    items.push({
      type: "政策",
      route: "policy",
      anchor: "",
      title: item.code,
      sub: item.title,
      text: `${item.code} ${item.title} ${item.desc}`,
    });
  }

  items.push({
    type: "接入",
    route: "connect",
    anchor: "",
    title: "接入 Q",
    sub: "远程资料库 · market.json",
    text: "接入 Q 资料库 远程索引 同步 安装 技能 MCP market.json 扩展市场 HTTPS",
  });
  for (const item of state.library?.items ?? []) {
    items.push({
      type: item.type === "mcp" ? "MCP" : "技能",
      route: "connect",
      anchor: "",
      title: item.name || item.id,
      sub: `资料库 · ${item.id}`,
      text: `${item.id} ${item.name || ""} ${item.description || ""} ${(item.tags || []).join(" ")} 资料库 安装`,
    });
  }

  state.search.items = items;
}

function searchItems(query) {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  return state.search.items
    .map((item) => {
      const title = item.title.toLowerCase();
      const haystack = `${title} ${item.sub} ${item.text} ${item.type}`.toLowerCase();
      if (!tokens.every((token) => haystack.includes(token))) return null;
      let score = 0;
      if (title.includes(query.toLowerCase())) score += 10;
      if (title.startsWith(tokens[0])) score += 5;
      if (item.type.toLowerCase().includes(tokens[0])) score += 2;
      return { item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 24)
    .map((entry) => entry.item);
}

function renderSearchResults(query) {
  const box = $("#searchResults");
  const results = searchItems(query);
  state.search.query = query;
  state.search.index = 0;
  $("#searchHint").textContent = query ? `${results.length} 条结果` : "输入关键词开始";

  if (!query) {
    box.innerHTML = `<div class="sr-empty">试试「filesystem」「skill_parse_error」或「自动审批」。</div>`;
    return;
  }
  if (!results.length) {
    box.innerHTML = `<div class="sr-empty">没有匹配项。搜索会同时查标题、说明、命令与错误文案。</div>`;
    return;
  }
  box.innerHTML = results
    .map(
      (item, index) => `
      <button class="sr-item ${index === 0 ? "active" : ""}" type="button"
        data-route="${esc(item.route)}" data-anchor="${esc(item.anchor)}" data-index="${index}">
        <span class="sr-type">${esc(item.type)}</span>
        <span class="sr-main">
          <span class="sr-title">${esc(item.title)}</span>
          <span class="sr-sub">${esc(item.sub)}</span>
        </span>
      </button>`,
    )
    .join("");
}

function openSearch() {
  $("#searchOverlay").hidden = false;
  const input = $("#searchInput");
  input.value = "";
  renderSearchResults("");
  setTimeout(() => input.focus(), 10);
}

function closeSearch() {
  $("#searchOverlay").hidden = true;
}

function moveSearch(delta) {
  const nodes = [...document.querySelectorAll(".sr-item")];
  if (!nodes.length) return;
  state.search.index = (state.search.index + delta + nodes.length) % nodes.length;
  nodes.forEach((node, index) => node.classList.toggle("active", index === state.search.index));
  nodes[state.search.index].scrollIntoView({ block: "nearest" });
}

/* ---------------- 路由与渲染 ---------------- */

function parseHash() {
  const key = location.hash.replace(/^#\/?/, "").split("?")[0];
  return ROUTES[key] ? key : "overview";
}

function emptyState(text) {
  return `<div class="empty">${esc(text)}</div>`;
}

function setCount(name, value) {
  document.querySelectorAll(`[data-count="${name}"]`).forEach((node) => {
    node.textContent = String(value);
  });
}

function updateChrome(route) {
  const meta = ROUTES[route];
  $("#crumbKicker").textContent = meta.kicker;
  $("#crumbTitle").textContent = meta.title;
  document.title = `${meta.title} · Q 资料库`;
  document.querySelectorAll(".nav-item").forEach((node) => {
    node.classList.toggle("active", node.dataset.route === route);
  });
}

function afterRender() {
  if (!state.pendingAnchor) {
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    return;
  }
  const anchor = state.pendingAnchor;
  state.pendingAnchor = "";
  const target = document.getElementById(anchor);
  if (!target) return;
  target.scrollIntoView({ block: "start", behavior: "smooth" });
  if (target.classList.contains("err-card")) {
    target.classList.remove("flash");
    void target.offsetWidth;
    target.classList.add("flash");
  }
}

function renderRoute() {
  const route = parseHash();
  state.route = route;
  updateChrome(route);
  const view = $("#view");

  if (route === "overview") view.innerHTML = renderOverview();
  else if (route === "mcp") view.innerHTML = renderMcp();
  else if (route === "skills") view.innerHTML = renderSkills();
  else if (route === "connect") view.innerHTML = renderConnect();
  else if (route === "changelog") view.innerHTML = renderChangelog();
  else if (route === "policy") view.innerHTML = renderPolicy();
  else if (route === "errors") view.innerHTML = renderErrors();

  loadMarketForRoute(route);
  closeMobileMenu();
  afterRender();
}

function navigate(route, anchor = "") {
  state.pendingAnchor = anchor;
  if (parseHash() === route) {
    renderRoute();
  } else {
    location.hash = `#/${route}`;
  }
}

/* ---------------- 复制与主题 ---------------- */

function showToast(text = "已复制") {
  const toast = $("#toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.hidden = true;
  }, 1400);
}

async function copyText(text, button) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    showToast();
    if (button) {
      const original = button.textContent;
      button.textContent = "已复制";
      button.classList.add("done");
      setTimeout(() => {
        button.textContent = original;
        button.classList.remove("done");
      }, 1400);
    }
  } catch {
    showToast("复制失败，请手动选择");
  }
}

const THEME_KEY = "q-site-theme";

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = $("#themeToggle");
  if (toggle) {
    toggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    toggle.querySelector(".theme-label").textContent = theme === "dark" ? "深色" : "浅色";
  }
}

function initTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  applyTheme(stored || (systemDark ? "dark" : "light"));
}

/* ---------------- 移动端菜单 ---------------- */

function openMobileMenu() {
  $("#sidebar").classList.add("open");
  $("#scrim").classList.add("show");
}

function closeMobileMenu() {
  $("#sidebar").classList.remove("open");
  $("#scrim").classList.remove("show");
}

/* ---------------- 事件 ---------------- */

function bindEvents() {
  window.addEventListener("hashchange", renderRoute);

  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });

  $("#menuBtn").addEventListener("click", openMobileMenu);
  $("#sideClose").addEventListener("click", closeMobileMenu);
  $("#scrim").addEventListener("click", closeMobileMenu);

  $("#searchTrigger").addEventListener("click", openSearch);
  $("#searchClose").addEventListener("click", closeSearch);
  $("#searchOverlay").addEventListener("click", (event) => {
    if (event.target === $("#searchOverlay")) closeSearch();
  });
  $("#searchInput").addEventListener("input", (event) => {
    renderSearchResults(event.target.value.trim());
  });

  document.addEventListener("keydown", (event) => {
    const overlayOpen = !$("#searchOverlay").hidden;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (overlayOpen) closeSearch();
      else openSearch();
      return;
    }
    if (!overlayOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSearch(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSearch(-1);
    } else if (event.key === "Enter") {
      const active = document.querySelector(".sr-item.active") || document.querySelector(".sr-item");
      if (active) {
        event.preventDefault();
        closeSearch();
        navigate(active.dataset.route, active.dataset.anchor);
      }
    }
  });

  document.addEventListener("click", (event) => {
    const copyButton = event.target.closest("[data-copy]");
    if (copyButton) {
      const card = copyButton.closest(".code-card");
      const text = card?.querySelector("pre")?.textContent ?? "";
      copyText(text, copyButton);
      return;
    }

    const miniCopy = event.target.closest("[data-copy-text]");
    if (miniCopy) {
      copyText(miniCopy.dataset.copyText, miniCopy);
      return;
    }

    const searchItem = event.target.closest(".sr-item");
    if (searchItem) {
      closeSearch();
      navigate(searchItem.dataset.route, searchItem.dataset.anchor);
      return;
    }

    const scrollBtn = event.target.closest("[data-scroll]");
    if (scrollBtn) {
      document.getElementById(scrollBtn.dataset.scroll)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const retryBtn = event.target.closest("[data-retry]");
    if (retryBtn) {
      const kind = retryBtn.dataset.retry;
      if (kind === "mcp") loadMcpMarket($("#mcpMarketSearch")?.value || "");
      else loadSkillMarket($("#skillMarketSearch")?.value || "");
      return;
    }

    const marketBtn = event.target.closest("#mcpMarketBtn, #skillMarketBtn");
    if (marketBtn) {
      if (marketBtn.id === "mcpMarketBtn") loadMcpMarket($("#mcpMarketSearch")?.value ?? "");
      else loadSkillMarket($("#skillMarketSearch")?.value ?? "");
      return;
    }

    const filter = event.target.closest("[data-group]");
    if (filter) {
      state.errorGroup = filter.dataset.group;
      $("#view").innerHTML = renderErrors();
      const input = $("#errFilter");
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "mcpMarketSearch") {
      scheduleMarket("mcp", event.target.value);
      return;
    }
    if (event.target.id === "skillMarketSearch") {
      scheduleMarket("skills", event.target.value);
      return;
    }
    if (event.target.id !== "errFilter") return;
    state.errorQuery = event.target.value;
    const active = document.activeElement === event.target;
    $("#view").innerHTML = renderErrors();
    if (active) {
      const input = $("#errFilter");
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    if (event.target.id === "mcpMarketSearch") {
      event.preventDefault();
      loadMcpMarket(event.target.value);
    } else if (event.target.id === "skillMarketSearch") {
      event.preventDefault();
      loadSkillMarket(event.target.value);
    }
  });
}

/* ---------------- 启动 ---------------- */

async function loadData() {
  const names = ["mcp", "skills", "changelog", "policy", "errors"];
  const libraryPromise = fetch("market.json", { cache: "no-cache" })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  const responses = await Promise.all(
    names.map(async (name) => {
      const response = await fetch(`data/${name}.json`, { cache: "no-cache" });
      if (!response.ok) throw new Error(`${name}.json ${response.status}`);
      return [name, await response.json()];
    }),
  );
  for (const [name, data] of responses) state[name] = data;
  state.library = await libraryPromise;
}

function renderLoadError(error) {
  $("#view").innerHTML = `
    <div class="page-head">
      <div class="kicker">LOAD FAILED</div>
      <h1 class="page-title">数据没有加载出来</h1>
      <p class="lead">
        浏览器拒绝读取 <span class="inline-code">data/*.json</span>。如果你是直接双击打开的
        <span class="inline-code">index.html</span>，请改用本地静态服务器或 GitHub Pages 访问。
      </p>
    </div>
    <div class="code-card">
      <div class="code-head"><span>在 Q/site 目录运行</span><button class="copy-btn" data-copy type="button">复制</button></div>
      <pre><code>npx serve .</code></pre>
    </div>
    <p class="note muted">错误详情：${esc(error?.message ?? String(error))}</p>`;
}

async function init() {
  initTheme();
  bindEvents();
  try {
    await loadData();
    buildSearchIndex();
    setCount("mcp", state.mcp.catalog.length);
    setCount("skills", state.skills.builtins.length);
    setCount("changelog", state.changelog.releases.length);
    setCount("errors", totalErrors());
    renderRoute();
  } catch (error) {
    renderLoadError(error);
    console.error(error);
  }
}

init();

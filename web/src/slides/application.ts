import { teaching, stepOnly, revealAt, compare, flow, tile, note, code } from './_templates.js';
import { browserLogos } from './_icons.js';
import '../../styles/application.css';

const browserTile = tile('浏览器', `${browserLogos}<span class="browser-logos-watermark" aria-hidden="true">${browserLogos}</span>`, 'client');

const htmlFile = `<span class="code-tag">&lt;!doctype html&gt;</span>
<span class="code-tag">&lt;html&gt;</span>
  <span class="code-tag">&lt;head&gt;</span>
    <span class="code-tag">&lt;meta</span> <span class="code-flag">charset</span>=<span class="code-module">"utf-8"</span><span class="code-tag">&gt;</span>
    <span class="code-tag">&lt;title&gt;</span>浏览器投票<span class="code-tag">&lt;/title&gt;</span>
  <span class="code-tag">&lt;/head&gt;</span>
  <span class="code-tag">&lt;body&gt;</span>
    <span class="code-tag">&lt;h1&gt;</span>浏览器投票<span class="code-tag">&lt;/h1&gt;</span>
    <span class="code-tag">&lt;p&gt;</span>平时最常使用哪个浏览器？<span class="code-tag">&lt;/p&gt;</span>
    <span class="code-tag">&lt;button&gt;</span>选 Chrome<span class="code-tag">&lt;/button&gt;</span>
  <span class="code-tag">&lt;/body&gt;</span>
<span class="code-tag">&lt;/html&gt;</span>`;

function browserPreview(layer: 'html' | 'css' | 'js' = 'html'): string {
    const styled = layer !== 'html';
    return `<div class="browser-preview${styled ? ' styled' : ''}">
      <p class="visual-label">同一页的显示效果</p>
      <p class="preview-title">浏览器投票</p>
      <p class="preview-question">平时最常使用哪个浏览器？</p>
      ${layer === 'js' ? '<button type="button" class="preview-button" data-local-choice aria-pressed="false">选 Chrome</button><p class="preview-answer" hidden><strong>已选 Chrome</strong>（本机反馈）</p>' : '<span class="preview-button">选 Chrome</span>'}
    </div>`;
}

function numberView(label: string, count: number, detail: string, localEdit = false): string {
    return `<div><p class="visual-label">${label}</p>
      <div class="metric${localEdit ? ' metric-edit' : ''}">${localEdit ? `<span class="metric-before" aria-hidden="true">9</span><span class="metric-typed">${count}</span>` : count}</div>
      <p class="caption">${detail}</p></div>`;
}

function voteViews(count: number, detail: string, conclusion: string, localEdit = false): string {
    return compare(
        numberView('讲者大屏 · Chrome', count, detail, localEdit),
        numberView('另一部手机 · Chrome', 9, conclusion),
    );
}

const apiExample = {
    submit: 'POST /api/poll/ballot',
    lookup: 'GET /api/poll/snapshot',
    payload: '{ "option_id": "chrome" }',
    accepted: '{ "voted_for": "chrome" }',
    stats: '{ "total": 1, … }',
};

export const application = [
    // P04
    teaching({
        chapter: 1,
        title: '网页可以只是一份文件',
        layout: 'demo',
        arch: { stage: 'S0', focus: ['browser', 'browser-local-file', 'local-file'], label: '浏览器直接读本机文件', traceOnEnter: true },
        body: `<div class="stack">
          <p class="visual-label">同一份文件：源文本与打开效果</p>
          ${compare(`<div class="stack"><div class="mini-heading"><code>index.html</code></div>${code(htmlFile)}</div>`, browserPreview())}
          ${note('<code>file:///…/index.html</code>：这页没联网，也没请求服务器。')}
        </div>`,
        notes: `<p>从照片、文档切到文本文件。保存为 <code>index.html</code> 并双击，指一下地址栏中的 <code>file:///</code>。按钮先没有行为，这里不讲标签语法。</p><p>现场只用事先准备的独立文件夹。若不切屏，就用此页的源文本和渲染示意。下一页保持同一文件，只换取得它的方式。</p>`,
    }),
    // P05
    teaching({
        chapter: 1,
        title: '同一份 HTML，直接打开和经服务程序打开',
        arch: [
            { stage: 'S0', focus: ['browser', 'browser-local-file', 'local-file'], label: '直接读文件' },
            { stage: 'S0', focus: ['browser'], label: '还是同一台电脑上的浏览器' },
            { stage: 'S1', omit: ['frontend'], focus: ['static-origin', 'static-origin-local-file', 'local-file'], label: '启动静态文件服务' },
            { stage: 'S1', omit: ['frontend'], directHttp: true, focus: ['browser', 'browser-static-origin', 'static-origin', 'static-origin-local-file', 'local-file'], label: '浏览器请求；服务发送同一份文件' },
        ],
        body: `<div class="stack">
          <fieldset class="stack computer-boundary cropped-tile-icons">
            <legend class="visual-label">同一台物理电脑</legend>
            <div><p class="visual-label">直接打开　<code>file:///…/index.html</code></p>
            ${flow(browserTile, tile('本机 index.html', '直接读取', 'data', 'file-code'))}</div>
            ${revealAt(1, `<div><p class="visual-label">发请求　<code>http://localhost:8000</code></p>
              <div class="http-handshake">
                ${browserTile}
                <div data-step-still>${revealAt(3, `<svg class="http-exchange" viewBox="0 0 230 112" role="img" aria-label="浏览器先发送 HTTP 请求，服务再返回 HTTP 响应">
                  <g class="http-request"><text x="115" y="21">HTTP 请求</text><path d="M12 35H218m-8-6 8 6-8 6"/><circle cx="18" cy="35" r="6"/></g>
                  <g class="http-response"><text x="115" y="74">HTTP 响应</text><path d="M218 88H12m8-6-8 6 8 6"/><circle cx="212" cy="88" r="6"/></g>
                </svg>`, { reserve: true })}</div>
                ${revealAt(2, tile('静态文件服务', '运行中的程序（进程）', 'app', 'server'), { reserve: true })}
                ${revealAt(2, tile('同一个文件', '读取 index.html', 'data', 'file-code'), { reserve: true })}
              </div></div>`, { reserve: true })}
          </fieldset>
          ${revealAt(2, code('<span class="code-program">python</span> <span class="code-flag">-m</span> <span class="code-module">http.server</span> <span class="code-number">8000</span>'), { reserve: true })}
          ${revealAt(3, note('页面内容相同，取得方式不同；静态文件服务只发文件，不负责计票。'), { reserve: true })}
        </div>`,
        notes: `<p>先点出第 1 条路径，再在独立演示目录运行命令并打开第 2 个标签。两条路径都在同一台电脑上，不是上传到了外部网站，也不需要外网。<code>localhost:8000</code> 暂且理解为这台电脑上的临时入口，第三幕专门拆解。</p><p>顺带明确两个基础词：硬盘里存放的是程序，启动后占着内存正在运行的一次实例叫进程；“服务器”在不同语境下既可以指运行服务的计算机，也可以指这个响应请求的服务程序。</p>`,
    }),
    // P06
    teaching({
        chapter: 1,
        title: '同一页：先有内容，再有样式和行为',
        arch: { stage: 'S1', focus: ['browser', 'browser-frontend', 'frontend'], label: '显示和交互发生在浏览器' },
        body: `<div class="stack">
          <div class="comparison front-layers">
            <div class="stack cropped-tile-icons">
              ${tile('HTML', '描述页面上有什么', 'data', 'brand-html5')}
              ${revealAt(1, tile('+ CSS', '调整颜色、字体和位置', 'client', 'brand-css3'), { reserve: true })}
              ${revealAt(2, tile('+ JavaScript', '决定点击后发生什么', 'app', 'brand-javascript'), { reserve: true })}
            </div>
            <div class="front-preview" data-step-still>
              ${stepOnly(0, browserPreview(), { reserve: true })}
              ${stepOnly(1, browserPreview('css'), { reserve: true })}
              ${stepOnly(2, browserPreview('js'), { reserve: true })}
            </div>
          </div>
          ${note('负责显示和交互的是前端；显示出的数字不等于真实票数。')}
        </div>`,
        notes: `<p>先看结构，再看加上 CSS 后的同一个按钮，最后给同一个按钮加点击反馈。以逐层对照讲三者分工，不把它说成浏览器严格按这三个阶段处理所有页面。</p><p>这一步的“已选”只发生在浏览器。下一页验证：改眼前的数字会不会改到别人的界面？</p>`,
    }),
    // P07
    teaching({
        chapter: 1,
        title: '把票数改成 999999，别人的屏幕会变吗？',
        layout: 'demo',
        arch: [
            { stage: 'S1', focus: ['browser', 'frontend'], label: '两份视图，不同设备' },
            { stage: 'S1', focus: ['frontend'], label: '只改当前浏览器的本地显示' },
            { stage: 'S1', focus: ['browser', 'frontend'], label: '刷新后重新取数' },
        ],
        body: `<div class="stack" data-step-still>
          ${stepOnly(0, voteViews(9, '修改前：两台设备一致', '修改前：两边都是 9 票'))}
          ${stepOnly(1, voteViews(999999, '用 F12 页面检查工具改本地显示', '仍是 9 票；没有收到新投票', true))}
          ${stepOnly(2, voteViews(9, '刷新：重新读取共享统计', '一直是 9 票'))}
          ${revealAt(2, note('F12 改的是当前设备收到的页面副本，不是大家共享的投票记录。'))}
        </div>`,
        notes: `<p>先说明 F12 是浏览器自带的页面检查工具，可以查看和临时修改已经下载到本机的网页内容。投屏并排两份视图，在讲者浏览器的 Elements 面板里只把显示数字改成 999999，对照另一台设备，最后刷新恢复。全程不发改数请求。</p><p>若此时现场有人新投了票，刷新后显示的是最新共享统计，不要求恰好等于老数字。引出下一问：共享票数由谁维护、规则由谁校验？</p>`,
    }),
    // P08
    teaching({
        chapter: 1,
        title: '多台设备，读写同一份投票结果',
        arch: { stage: 'S2', focus: ['frontend', 'frontend-backend', 'backend'], label: '多份前端，共同的后端' },
        body: `<div class="stack">
          <div><p class="visual-label">提交投票</p>${flow(tile('手机前端', '发送选择', 'client'), tile('共享的投票后端', '验规则、记票', 'app'))}</div>
          <div><p class="visual-label">查询统计</p>${flow(tile('大屏 / 另一部手机', '读取并展示', 'client'), tile('同一个后端', '提供共享统计', 'app'))}</div>
          ${note('前后端按职责区分，可以同机运行。能不能投、这票算不算，由后端判断。')}
        </div>`,
        notes: `<p>手机并没有直接连大屏：手机把选择交给投票后端；大屏也向这个后端查询统计。这里不承诺轮询、推送或其他统计更新方式，以现场抓包为准。</p><p>客户端设备可由用户控制，页面上隐藏按钮不等于后台做了权限检查。后端应独立校验请求；同时后端存在不代表规则天然无错或数据天然不丢。</p>`,
    }),
    // P09
    teaching({
        chapter: 1,
        title: '前端和后端怎么交换数据？',
        layout: 'demo',
        arch: { stage: 'S2', focus: ['frontend', 'frontend-backend', 'backend'], label: '通过接口约定交换数据' },
        body: `<div class="stack">
          <p class="visual-label">在浏览器 Network（网络）面板观察一次投票请求</p>
          <table class="proof-table" aria-label="Network 中的请求入口、请求体和响应示意">
            <thead><tr><th scope="col">观察位置</th><th scope="col">提交一票（POST）</th><th scope="col">查询统计（GET）</th></tr></thead>
            <tbody>
              <tr><th scope="row">① 发给谁、做什么<br><span class="caption">Headers · 请求地址与方式</span></th><td><code>${apiExample.submit}</code></td><td><code>${apiExample.lookup}</code></td></tr>
              <tr><th scope="row">② 带去了什么数据<br><span class="caption">Payload · 请求正文</span></th><td><code>${apiExample.payload}</code></td><td>查询无需附带正文</td></tr>
              <tr><th scope="row">③ 返回了什么结果<br><span class="caption">Response · 响应内容</span></th><td><code>${apiExample.accepted}</code></td><td><code>${apiExample.stats}</code></td></tr>
            </tbody>
          </table>
          ${note('API 是程序之间的接口约定（发到哪、带什么、怎么读返回）；AI 应用调用大模型也遵循同类思路。JSON 是一种便于程序读写的数据格式。')}
        </div>`,
        notes: `<p>如有验收的脱敏素材：测试场次清空 Network 后操作一次，依次指明发给谁、带去了什么、回来了什么；<code>POST</code> 表示提交数据，<code>GET</code> 表示查询数据，返回正文通常是 JSON 文本，传的是数据而不是画好的柱状图。</p><p>顺口用学生熟悉的例子类比：AI 应用把问题发给大模型服务、Agent 调用外部工具，底层同样是通过 API 约定协作。投屏不展示身份标识、凭据或整段原始请求。</p>`,
    }),
    // P10
    teaching({
        chapter: 1,
        title: '后端一停，页面能开不等于能投票',
        layout: 'demo',
        arch: { stage: 'S2', focus: ['frontend', 'frontend-static-origin', 'static-origin', 'frontend-backend', 'backend'], status: { backend: 'offline' }, label: '静态文件服务保留；投票后端停机' },
        body: `<div class="stack outage-demo">
          <p class="visual-label">案例：投票后端停机</p>
          ${compare(`<div class="stack"><h3 class="mini-heading">网页文件还能取到</h3>${flow(tile('浏览器', '', 'client', 'browser'), tile('静态文件服务', '仍在运行', 'app'))}<p class="caption">重新加载，标题和按钮仍可显示。</p></div>`, `<div class="stack"><h3 class="mini-heading">投票与实时统计不可用</h3>${flow(tile('浏览器', '', 'client', 'browser'), tile('投票后端', '已停止', 'fault'))}<p class="caption fault-text">当前无法投票，统计未更新。</p></div>`)}
          ${note('能显示故障提示，靠的是独立的文件服务和正确的前端错误处理。旧数字不是实时结果。')}
        </div>`,
        notes: `<p>只停彩排验收的隔离后端。刷新时先证实网页资源能重新取到而不是只读缓存；随后试查统计、试投一票，检查应用提示是否如实。未确认的投票不显示成功。</p><p>最多等 50 秒；没有经验证的录屏就直接用本页示意，不把提示文字当真实录屏。下一页对账，只数停机前已经确认的票。</p>`,
    }),
];

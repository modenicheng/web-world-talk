import { teaching, stepOnly, revealAt, compare, flow, tile, note, code } from './_templates.js';
import localhostMeme from '../assets/memes/localhost-vibe-coder.png';
import localhostPost from '../../../assets/localhost-meme.png';
import checkMyWebsite from '../../../assets/memes/check-my-website.jpeg';
import { browserLogos, outlineIcon } from './_icons.js';
import '../../styles/network.css';

function ipScopeVennVisual(): string {
    return `<svg class="ip-venn-svg" viewBox="0 0 560 560" role="img" aria-label="三层访问范围嵌套图：最内层是本机回环 127.0.0.1，只在本机内可访问；中间层是局域网内网 IP 如 192.168.1.42，同一局域网设备可访问；最外层是公网 IP，整个互联网都可路由访问。">
      <!-- 外圈：公网 IP -->
      <g class="ip-ring ip-ring--public">
        <circle cx="280" cy="280" r="262"/>
        <text class="ip-ring-title ip-ring-title--public" x="280" y="64" text-anchor="middle">公网 IP</text>
        <text class="ip-ring-addr" x="280" y="90" text-anchor="middle">203.0.113.10 · 全互联网可路由</text>
      </g>

      <!-- 中圈：内网（局域网）IP -->
      <g class="ip-ring ip-ring--private">
        <circle cx="280" cy="316" r="196"/>
        <text class="ip-ring-title ip-ring-title--private" x="280" y="168" text-anchor="middle">内网 / 私有 IP</text>
        <text class="ip-ring-addr" x="280" y="194" text-anchor="middle">192.168.1.42 · 仅同局域网可达</text>
      </g>

      <!-- 内圈：本机回环 127.0.0.1 -->
      <g class="ip-ring ip-ring--loopback">
        <circle cx="280" cy="364" r="110"/>
        <g color="var(--client)">${outlineIcon('device-desktop', 266, 292, 28)}</g>
        <text class="ip-ring-title ip-ring-title--loopback" x="280" y="350" text-anchor="middle">本机回环</text>
        <text class="ip-ring-code" x="280" y="382" text-anchor="middle">127.0.0.1</text>
        <text class="ip-ring-hint" x="280" y="410" text-anchor="middle">仅本机可达</text>
      </g>
    </svg>`;
}

export const networkSlides = [
    // P16（原 P17 提前为第三幕开场）
    teaching({
        chapter: 3,
        title: '把 localhost 发给别人，会打开谁的电脑？',
        arch: [
            { stage: 'S3', focus: ['browser', 'frontend'], label: '链接发出后，请求会去向哪台设备？' },
            { stage: 'S3', focus: ['browser', 'browser-frontend', 'frontend'], label: '同一个地址，在每台设备上都指向自己' },
        ],
        body: `<div class="stack localhost-demo">
          <div class="localhost-gallery">
            <figure><img src="${localhostPost}" width="556" height="551" alt="发帖请大家查看三个 Web 应用，发出的地址全是 localhost。" /></figure>
            <figure><img src="${checkMyWebsite}" width="729" height="972" alt="梗图：看看做的网站，网址却是 localhost:8080。" /></figure>
            <figure class="localhost-meme"><img src="${localhostMeme}" width="1080" height="243" alt="梗图：让老师打开 http://localhost:3000/" /></figure>
          </div>
          <div class="localhost-answer">
            ${revealAt(1, `<div class="stack">${compare(`<div><h3 class="mini-heading">作者的电脑</h3>${flow(tile('浏览器', browserLogos, 'client'), tile('本机 :3000', '有程序在监听', 'app'))}</div>`, `<div><h3 class="mini-heading">接收者的设备</h3>${flow(tile('浏览器', browserLogos, 'client'), tile('本机 :3000', '没程序就打不开', 'fault'))}</div>`)}
            ${note('<code>localhost</code> 永远指当前设备自己，IPv4 回环地址常见为 <code>127.0.0.1</code>。')}</div>`, { reserve: true })}
          </div>
        </div>`,
        notes: `<p><strong>25:00–27:00｜</strong>承接第二幕结尾：本机跑起来的网页发给别人，别人能打开吗？先看这组经典梗图，留约 10 秒看大家反应。揭晓后分别指左右两台设备：<code>localhost</code>（IPv4 回环常见 <code>127.0.0.1</code>，IPv6 为 <code>::1</code>）在任何设备上都指这台设备自己。发出去的链接等于让接收者到他自己的电脑上找程序，当然找不到。</p><p>过渡：要让别人连上另一台电脑，数据必须经过网络按地址转发。网络里靠哪几类地址区分访问范围？看下一页。</p>`,
    }),
    // P17（原 P18 + 吸收原 P16 路径直觉）
    teaching({
        chapter: 3,
        title: '127.0.0.1、内网 IP 与公网 IP，差在访问范围',
        arch: [
            { stage: 'S3', focus: ['browser', 'frontend', 'backend'], label: '本机回环：请求不出这台设备' },
            { stage: 'S4', focus: ['frontend', 'network', 'static-origin', 'backend', 'frontend-network', 'network-backend'], label: '内网地址：同局域网设备互相可达' },
            { stage: 'S5a', focus: ['frontend', 'network', 'frontend-network', 'backend'], label: '公网地址：全互联网按地址路由' },
        ],
        body: `<div class="ip-scope-split" data-step-still>
          <figure class="ip-venn-panel">
            <p class="visual-label ip-venn-caption">圆圈表示“哪些设备能访问到它”（非地址包含关系）</p>
            ${ipScopeVennVisual()}
            <figcaption class="caption">请求沿途由路由器按地址逐跳转发（手机 → Wi-Fi → 校园网 / 公网）</figcaption>
          </figure>
          <div class="ip-explain">
            <div class="ip-card ip-card--step0">
              <p class="visual-label">① 本机回环 · <code>127.0.0.1</code></p>
              <p><strong>谁能访问：</strong>只有这台设备自己。</p>
              <p class="caption">数据只在设备内部回转，外部设备无法直接连入。</p>
            </div>
            <div class="ip-card ip-card--step1">
              <p class="visual-label">② 内网 / 私有 IP · 如 <code>192.168.1.42</code></p>
              <p><strong>谁能访问：</strong>同一个局域网（如活动 Wi-Fi、校园网）内的设备。</p>
              <p class="caption">像一栋楼里的房间号，不同 Wi-Fi 里可以重复出现；切到移动数据后，公网路由器不会把它转回教室。</p>
            </div>
            <div class="ip-card ip-card--step2">
              <p class="visual-label">③ 公网 IP · 如 <code>203.0.113.10</code></p>
              <p><strong>谁能访问：</strong>互联网上任何联网设备（未受防火墙阻拦时）。</p>
              <p class="caption">全局唯一、可被公网路由；想让校外设备打开投票站，必须提供公网可达的入口。</p>
            </div>
            <div class="ip-step-notes">
              ${stepOnly(0, note('127.0.0.1 只在本机有效：发给别人只会指回对方自己的电脑。'))}
              ${stepOnly(1, note('内网 IP 只在当前局域网有效：关掉 Wi-Fi 换移动数据就找不到主讲机。'))}
              ${stepOnly(2, note('三类地址的差别在访问范围：本机 → 同局域网 → 全互联网。'))}
            </div>
          </div>
        </div>`,
        notes: `<p><strong>27:00–30:30｜</strong>先一句话补齐网络路径直觉：手机访问服务不是直线跳过去，而是经无线接入点进校园网，访问外部服务还要经校园出口进互联网，沿途设备按地址逐跳转发（路由）。</p><p>再用三层嵌套图区分访问范围（明确提醒圆圈表示“谁能连上来”，不是三类 IP 互相包含）：① 本机 <code>127.0.0.1</code> 只给本机程序互访；② 内网 / 私有 IP（常见如 <code>192.168.x.x</code>，以及 <code>10.x</code>、<code>172.16–31.x</code>）只在同局域网互认，换移动数据公网不路由（彩排确认内网模式时可实切对照）；③ 公网 IP（文档示例 <code>203.0.113.10</code>）全互联网可路由。过渡：找到目标电脑后，一台电脑上跑着很多程序，怎么选对入口？看端口。</p>`,
    }),
    // P18（原 P19）
    teaching({
        chapter: 3,
        title: 'IP 找到哪台设备，端口选定哪个入口',
        arch: { stage: 'S4', focus: ['frontend', 'network', 'backend', 'frontend-network', 'network-backend'], label: '找到目标设备后，端口区分服务入口' },
        body: `<div class="stack">
          <div>${code('<span class="code-flag">http</span>://<span class="code-program">192.168.1.42</span>:<span class="code-number">4173</span>/vote/')}</div>
          <fieldset class="port-diagram"><legend class="visual-label">同一台主讲机 · IP 为示例地址</legend><div class="port-services">${tile('4173', '投票站入口：监听内网，供现场手机访问', 'access')}${tile('8766', '计票后端：只监听 127.0.0.1，内部转交', 'app')}</div></fieldset>
          <p>IP 指向目标设备，端口选定设备上的具体服务入口，<code>/vote/</code> 指明要打开的页面路径。</p>
          ${note('HTTP 默认端口 <code>80</code>，HTTPS 默认端口 <code>443</code>；<code>4173</code> 不是默认端口，需要写出来。')}
        </div>`,
        notes: `<p><strong>30:30–32:30｜</strong>拆解现场内网模式的示例链接：<code>192.168.1.42</code> 定位局域网里的主讲机，<code>4173</code> 定位投票站入口，<code>/vote/</code> 是投票页路径。同一台电脑上的计票后端开在 <code>8766</code>，但只监听刚讲过的 <code>127.0.0.1</code>，所以外部手机无法直连 <code>8766</code>，统一由 <code>4173</code> 接收后在本机内部转交。</p><p>平时网址看不到端口，是因为浏览器默认 HTTP 走 80、HTTPS 走 443。严谨补充：网络层面 IP 定位的是网络接口/通信端点，这里按常见单机场景讲成设备。</p>`,
    }),
    // P19（原 P20）
    teaching({
        chapter: 3,
        title: '域名怎么查地址，HTTPS 在保护什么？',
        arch: [
            { stage: 'S4', focus: ['frontend', 'frontend-network', 'network'], label: '从数字 IP 过渡到好记的域名' },
            { stage: 'S5a', focus: ['frontend', 'frontend-dns', 'dns', 'frontend-network', 'network'], label: 'DNS 查地址；HTTPS 走另一条连接保护传输' },
        ],
        body: `<div class="stack">
          <div><p class="visual-label">① 先查地址（DNS）</p>${flow(tile('浏览器 / 系统', '要访问 vote.example', 'client', 'browser'), tile('DNS / 本地缓存', '查出对应 IP 地址', 'net', 'search'))}</div>
          ${revealAt(1, `<div class="stack"><div><p class="visual-label">② 再建立加密连接（HTTPS）</p>${flow(tile('浏览器', '连向查到的地址', 'client', 'browser'), tile('网站入口 :443', '加密防偷看篡改 · 证书核验域名身份', 'access', 'shield-lock'))}</div>
          ${note('网页数据不经 DNS 转发；DNS 能查出地址，也不代表后面的服务正常运行。')}</div>`, { reserve: true })}
        </div>`,
        notes: `<p><strong>32:30–34:00｜</strong><code>vote.example</code> 为示意域名。先看第一步：浏览器通过 DNS（或本机缓存）把域名查成 IP，之后直接连向目标地址，网页内容不会经过 DNS 转发。</p><p>再看第二步：HTTPS 做两件事——一是加密传输，防止中途被偷看或篡改；二是核验证书（像查身份证），确认对面确实是该域名的服务，浏览器地址栏出现小锁或证书异常警告就与此有关。最后提醒：能查出地址不等于网站一定能用。</p>`,
    }),
    // P20（原 P21）
    teaching({
        chapter: 3,
        title: '写好代码、跑起程序、外网能访问，是三件事',
        layout: 'demo',
        arch: { stage: 'S5', focus: ['frontend', 'frontend-network', 'network', 'network-ingress', 'ingress', 'static-origin', 'ingress-static-origin', 'ingress-backend', 'backend', 'backend-database', 'database'], label: '统一入口对外，后端与数据库留在内部' },
        body: `<div class="stack">
          <div><p class="visual-label">假设把同一套投票应用发布到公网</p>
          ${flow(tile('手机 / 大屏浏览器', '发出请求', 'client'), tile('HTTPS :443', '加密传输', 'net'), tile('公网统一入口', '接收并转发（反向代理）', 'access'))}</div>
          <div class="comparison deployment-routes">
            <div><p class="visual-label">网页请求</p>${tile('返回前端文件', '浏览器渲染界面', 'client', 'file-code')}</div>
            <div><p class="visual-label">业务请求</p>${flow(tile('入口转发', '', 'access', 'router'), tile('常驻后端', '', 'app', 'server'), tile('内部数据库', '', 'data', 'database'))}</div>
          </div>
          <table class="proof-table" aria-label="代码保存、程序运行和外网可访问是三个不同状态"><thead><tr><th scope="col">代码已保存</th><th scope="col">程序正在运行</th><th scope="col">外网可访问</th></tr></thead>
          <tbody><tr><td>代码保存在本机或版本库（如 Git）</td><td>服务进程持续运行并在端口监听</td><td>外部设备能连上入口并收到回应</td></tr></tbody></table>
        </div>`,
        notes: `<p><strong>34:00–36:30｜</strong>假设把这套投票应用发布到公网（不是现场内网部署现状）：变化不在前后端分工，而在入口换成了公网 HTTPS 地址。这个统一前台替后端接收请求再转给内部程序，工程上常叫<strong>反向代理</strong>；计票后端和数据库依然留在内部，不必直接暴露到公网。</p><p>用底部三列收束常见的部署误区：代码保存好了（比如放进了本地目录或 Git），不代表程序已经跑起来；本机跑起来了，也不代表外部手机连得上。过渡到第四幕：假设公网入口已经正常运转，如果突然有几十万人同时访问，哪里会先吃力？</p>`,
    }),
];

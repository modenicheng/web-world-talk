import { teaching, stepOnly, revealAt, compare, flow, tile, note, code } from './_templates.js';
import localhostMeme from '../assets/memes/localhost-vibe-coder.png';
import localhostPost from '../../../assets/localhost-meme.png';
import checkMyWebsite from '../../../assets/memes/check-my-website.jpeg';
import { browserLogos, outlineIcon } from './_icons.js';
import '../../styles/network.css';

function ipScopeVennVisual(): string {
    return `<svg class="ip-venn-svg" viewBox="0 0 560 560" role="img" aria-label="三层 IP 可达范围嵌套维恩图：最内层是本机回环 127.0.0.1，只在本台设备内可达；中间层是局域网私有 IP 如 192.168.1.42，仅同网段内可达；最外层是公网 IP，整个互联网都可路由访问。">
      <!-- 外圈：公网 IP -->
      <g class="ip-ring ip-ring--public">
        <circle cx="280" cy="280" r="262"/>
        <text class="ip-ring-title ip-ring-title--public" x="280" y="64" text-anchor="middle">公网 IP</text>
        <text class="ip-ring-addr" x="280" y="90" text-anchor="middle">203.0.113.10 · 全互联网可达</text>
      </g>

      <!-- 中圈：内网（局域网）IP -->
      <g class="ip-ring ip-ring--private">
        <circle cx="280" cy="316" r="196"/>
        <text class="ip-ring-title ip-ring-title--private" x="280" y="168" text-anchor="middle">内网 / 私有 IP</text>
        <text class="ip-ring-addr" x="280" y="194" text-anchor="middle">192.168.1.42 · 仅同局域网</text>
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
    // P16
    teaching({
        chapter: 3,
        title: '网页没有从手机直接跳到服务器',
        arch: { stage: 'S3', focus: ['browser', 'frontend', 'backend'], label: '设备之间还要经过网络' },
        body: `<div class="stack campus-demo cropped-tile-icons">
          <p class="visual-label">进校园网的共同起点</p>
          ${flow(tile('手机浏览器', '', 'client', 'device-mobile'), tile('无线接入点', '把无线设备接进网络', 'access', 'wifi'), tile('校园网', '在设备间转发', 'net', 'building'))}
          <div class="comparison campus-routes">
            <div class="stack"><h3 class="mini-heading">如果服务在校内</h3>${flow(tile('校园网', '', 'net', 'building'), tile('校内服务器', '', 'app', 'server'))}</div>
            <div class="stack"><h3 class="mini-heading">如果服务在远端</h3>${flow(tile('校园出口', '', 'access', 'router'), tile('互联网', '', 'net', 'world'), tile('远端服务器', '', 'app', 'server'))}</div>
          </div>
          ${note('沿途设备根据地址决定往哪儿转发。')}
        </div>`,
        notes: `<p>先指真实设备：手机经无线接入点进入校园网。校内服务可以留在校园网内，远端服务要再经过出口及互联网。不要用这张教学拓扑冒充学校的布线或网络实测。</p><p>沿途的网络设备根据地址逐跳转发。今天不展开分段、封装和路由协议；下一页看一个根本不会走这条远程路径的地址。</p>`,
    }),
    // P17
    teaching({
        chapter: 3,
        title: '把 localhost 发给其他人，会打开谁的电脑？',
        arch: [
            { stage: 'S3', focus: ['browser', 'frontend'], label: '链接发出后，谁会收到请求？' },
            { stage: 'S3', focus: ['browser', 'browser-frontend', 'frontend'], label: '同一个地址，在每台设备都回到自己' },
        ],
        body: `<div class="stack localhost-demo">
          <div class="localhost-gallery">
            <figure><img src="${localhostPost}" width="556" height="551" alt="发帖请大家查看三个 Web 应用，发出的地址全是 localhost。" /></figure>
            <figure><img src="${checkMyWebsite}" width="729" height="972" alt="梗图：看看我做的网站，网址却是 localhost:8080。" /></figure>
            <figure class="localhost-meme"><img src="${localhostMeme}" width="1080" height="243" alt="梗图：让我的老师能打开 http://localhost:3000/" /></figure>
          </div>
          <div class="localhost-answer">
            ${revealAt(1, `<div class="stack">${compare(`<div><h3 class="mini-heading">作者的电脑</h3>${flow(tile('浏览器', browserLogos, 'client'), tile('本机 :3000', '有程序在监听', 'app'))}</div>`, `<div><h3 class="mini-heading">接收者的设备</h3>${flow(tile('浏览器', browserLogos, 'client'), tile('本机 :3000', '没程序就打不开', 'fault'))}</div>`)}
            ${note('<code>localhost</code> 指当前设备自己，IPv4 回环常见为 <code>127.0.0.1</code>。')}</div>`, { reserve: true })}
          </div>
        </div>`,
        notes: `<p>先读梗图：让老师打开 <code>http://localhost:3000/</code>。给观众约 10 秒猜。揭晓后用手分别指两台设备：同样的地址分别回到各自本机；这个链接没有标识作者的电脑。</p><p><code>localhost</code> 是本机名称；IPv4 回环地址通常用 <code>127.0.0.1</code>，IPv6 也有 <code>::1</code>。哪怕接收者的 3000 端口有服务，也只会打开接收者自己的服务，不会打开作者的程序。</p>`,
    }),
    // P18
    teaching({
        chapter: 3,
        title: '127.0.0.1、内网 IP 与公网 IP，差在谁能找到你',
        arch: [
            { stage: 'S3', focus: ['browser', 'frontend', 'backend'], label: '本机回环：请求不出这台设备' },
            { stage: 'S4', focus: ['frontend', 'network', 'static-origin', 'backend', 'frontend-network', 'network-backend'], label: '内网地址：同局域网设备互相可达' },
            { stage: 'S5a', focus: ['frontend', 'network', 'frontend-network', 'backend'], label: '公网地址：全互联网按地址路由' },
        ],
        body: `<div class="ip-scope-split" data-step-still>
          <figure class="ip-venn-panel">
            ${ipScopeVennVisual()}
            <figcaption class="caption">私有 IPv4 网段：<code>10.x.x.x</code>、<code>172.16–31.x.x</code>、<code>192.168.x.x</code></figcaption>
          </figure>
          <div class="ip-explain">
            <div class="ip-card ip-card--step0">
              <p class="visual-label">① 本机回环 · <code>127.0.0.1</code></p>
              <p><strong>谁能访问：</strong>只有这台设备自己。</p>
              <p class="caption">数据压根不出网卡；只能本机程序互相通信，外部设备直接连不上。</p>
            </div>
            <div class="ip-card ip-card--step1">
              <p class="visual-label">② 内网 / 私有 IP · 如 <code>192.168.1.42</code></p>
              <p><strong>谁能访问：</strong>同一个局域网（如活动 Wi-Fi）里的设备。</p>
              <p class="caption">像同一栋楼里的房间号，换一栋楼也可能有 <code>.42</code>；切到移动数据后公网不会路由它。</p>
            </div>
            <div class="ip-card ip-card--step2">
              <p class="visual-label">③ 公网 IP · 如 <code>203.0.113.10</code></p>
              <p><strong>谁能访问：</strong>互联网上任何联网设备（未受防火墙阻拦时）。</p>
              <p class="caption">全球唯一、可被公网路由；想让校外手机打开投票站，必须把入口挂到公网。</p>
            </div>
            <div class="ip-step-notes">
              ${stepOnly(0, note('127.0.0.1 只在本机有效：发给别人只会指回对方自己的电脑。'))}
              ${stepOnly(1, note('内网 IP 只在当前局域网有效：出 Wi-Fi 换移动数据就找不到主讲机。'))}
              ${stepOnly(2, note('三类地址差在“可达范围”：自己 → 同局域网 → 全互联网。'))}
            </div>
          </div>
        </div>`,
        notes: `<p>紧接上一页的 <code>localhost</code> / <code>127.0.0.1</code>，用三层嵌套维恩图由内向外讲清三类 IP 的核心区别——可达范围（右侧系统地图同步从 S3 本机推进到 S4 局域网，再到 S5a 公网）：</p><p>① 内圈 <code>127.0.0.1</code>（回环地址）：只指向当前设备自己，不出网卡，外部设备无法直接连接。</p><p>② 中圈内网 / 私有 IP（如 <code>192.168.1.42</code>）：只在同一个局域网（同 Wi-Fi / 同一网段）里互相认得，不同局域网可以重复使用相同的私有地址。现场观众连活动 Wi-Fi 扫码能打开，但关掉 Wi-Fi 改用移动数据就访问不到，因为公网路由器不会转发私有地址（只在彩排确认内网模式时实切）。</p><p>③ 外圈公网 IP（示例使用 RFC 5737 文档保留地址 <code>203.0.113.10</code>）：全互联网可路由、全球唯一。要让校外同学访问，就必须提供公网入口。过渡：找到目标电脑之后，同一台电脑上可能跑着很多程序，怎么选对那个入口？看下一页端口。</p>`,
    }),
    // P19
    teaching({
        chapter: 3,
        title: 'IP 找到通信端点，端口选入口',
        arch: { stage: 'S4', focus: ['frontend', 'network', 'backend', 'frontend-network', 'network-backend'], label: '找到目标机器后，端口区分服务入口' },
        body: `<div class="stack">
          <div>${code('<span class="code-flag">http</span>://<span class="code-program">192.168.1.42</span>:<span class="code-number">4173</span>/vote/')}</div>
          <fieldset class="port-diagram"><legend class="visual-label">同一台主讲机 · IP 地址为示例</legend><div class="port-services">${tile('4173', '投票站入口：监听内网，给观众访问', 'access')}${tile('8766', '计票后端：只监听 127.0.0.1', 'app')}</div></fieldset>
          <p>IP 找通信端点，端口选服务入口，<code>/vote/</code> 指投票页。</p>
          ${note('HTTP 默认 <code>80</code>，HTTPS 默认 <code>443</code>；<code>4173</code> 不是默认端口，要写出来。')}
        </div>`,
        notes: `<p>承接上一页的 IP 概念，拆开投票链接：<code>192.168.1.42</code> 是示例内网 IP，<code>4173</code> 是项目的投票站入口，<code>/vote/</code> 是投票页。项目还有一个 <code>8766</code> 端口给计票后端，但后端只监听上一页刚讲过的 <code>127.0.0.1</code>（本机回环），所以手机不能拿内网 IP 直接访问 <code>8766</code>，必须走 <code>4173</code> 转交。</p><p>省略端口不等于没有端口：HTTP 默认为 80，HTTPS 默认为 443。正式二维码用彩排确认的实际地址，不照抄示例 IP。</p>`,
    }),
    // P20
    teaching({
        chapter: 3,
        title: 'DNS 先查地址，HTTPS 再连网站',
        arch: [
            { stage: 'S4', focus: ['frontend', 'frontend-network', 'network'], label: '从已知地址，过渡到用域名找地址' },
            { stage: 'S5a', focus: ['frontend', 'frontend-dns', 'dns', 'frontend-network', 'network'], label: 'DNS 查地址；用 HTTPS 走另一条线' },
        ],
        body: `<div class="stack">
          <div><p class="visual-label">① 查地址（DNS）</p>${flow(tile('浏览器 / 系统', '要访问 vote.example', 'client', 'browser'), tile('DNS / 缓存', '取得对应地址', 'net', 'search'))}</div>
          ${revealAt(1, `<div class="stack"><div><p class="visual-label">② 建立受保护的连接（HTTPS）</p>${flow(tile('浏览器', '去已找到的地址', 'client', 'browser'), tile('网站入口 :443', '证书帮助核验域名', 'access', 'shield-lock'))}</div>
          ${note('DNS 查地址，HTTPS 保护传输。')}</div>`, { reserve: true })}
        </div>`,
        notes: `<p><code>vote.example</code> 是示意域名。先揭开名称找地址的步骤（可能直接用缓存结果），再揭开浏览器朝服务入口建立 HTTPS 连接。不要让图看起来像网页通过 DNS 转发。</p><p>浏览器会核验证书是否与访问的域名匹配等；这有助于确认连接对象并保护传输内容，不等于验证网页业务本身。域名有解析结果也不等于后端能工作。</p>`,
    }),
    // P21
    teaching({
        chapter: 3,
        title: '写好代码、跑起程序、让外网能用，是三件事',
        layout: 'demo',
        arch: { stage: 'S5', focus: ['frontend', 'frontend-network', 'network', 'network-ingress', 'ingress', 'static-origin', 'ingress-static-origin', 'ingress-backend', 'backend', 'backend-database', 'database'], label: '公开入口在外，数据库在内' },
        body: `<div class="stack">
          <div><p class="visual-label">假设把这套投票应用发布到公网</p>
          ${flow(tile('手机 / 大屏浏览器', '发出请求', 'client'), tile('HTTPS :443', '加密传输', 'net'), tile('公网统一入口', '反向代理', 'access'))}</div>
          <div class="comparison deployment-routes">
            <div><p class="visual-label">网页请求</p>${tile('返回前端文件', '浏览器渲染', 'client', 'file-code')}</div>
            <div><p class="visual-label">业务请求</p>${flow(tile('入口转发', '', 'access', 'router'), tile('常驻后端', '', 'app', 'server'), tile('内部数据库', '', 'data', 'database'))}</div>
          </div>
          <table class="proof-table" aria-label="代码、运行和可访问是三个不同状态"><thead><tr><th scope="col">代码已存档</th><th scope="col">程序正在运行</th><th scope="col">外网可访问</th></tr></thead>
          <tbody><tr><td>Git 有可找回的版本</td><td>有进程在监听、能持续运行</td><td>外部设备能访问入口并得到回应</td></tr></tbody></table>
        </div>`,
        notes: `<p>这是把同一套投票应用发布到公网的假设，不是现场部署现状。对照内网版：观众还是只访问一个入口，入口照样发网页、把计票请求转给内部后端。变化是入口从主讲机内网地址换成公网可达的 HTTPS 地址；后端和数据库不用直接对公网开放。</p><p>最后分别问：Git 里有版本吗？服务进程在运行吗？外部设备实际能得到回应吗？有前一项不等于有后一项。接下来把人变多，看看这个最小部署哪里先吃力。</p>`,
    }),
];

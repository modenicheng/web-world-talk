import { teaching, stepOnly, revealAt, compare, flow, tile, note, code } from './_templates.js';
import localhostMeme from '../assets/memes/localhost-vibe-coder.png';
import localhostPost from '../../../assets/localhost-meme.png';
import checkMyWebsite from '../../../assets/memes/check-my-website.jpeg';
import { browserLogos, outlineIcon } from './_icons.js';
import '../../styles/network.css';

function lanVennVisual(): string {
    return `<svg class="lan-venn-svg" viewBox="0 0 880 620" role="img" aria-label="局域网与公网关系维恩图：左侧绿色圆代表活动 Wi-Fi 局域网 192.168.1.0/24，内含观众手机与主讲机；右侧蓝灰圆代表公网互联网，Wi-Fi 路由器位于两圆交界处；切到移动数据时手机进入右侧公网，无法直接路由到左侧内网地址。">
      <defs>
        <clipPath id="venn-lan-clip"><circle cx="290" cy="316" r="248"/></clipPath>
      </defs>
      <!-- 两圆域 -->
      <circle class="venn-circle venn-lan" cx="290" cy="316" r="248"/>
      <circle class="venn-circle venn-pub" cx="614" cy="316" r="248"/>
      <circle class="venn-overlap" cx="614" cy="316" r="248" clip-path="url(#venn-lan-clip)"/>

      <!-- 区域标题 -->
      <text class="venn-region-title venn-region-title--lan" x="225" y="132" text-anchor="middle">活动 Wi-Fi · 局域网</text>
      <text class="venn-region-sub" x="225" y="160" text-anchor="middle">192.168.1.0/24</text>
      <text class="venn-region-title venn-region-title--pub" x="678" y="132" text-anchor="middle">互联网 · 公网</text>
      <text class="venn-region-sub" x="678" y="160" text-anchor="middle">公网可路由地址</text>
      <text class="venn-overlap-label" x="452" y="218" text-anchor="middle">边界交集</text>

      <!-- 局域网内部转发连线（Step 1 高亮） -->
      <g class="venn-lan-route">
        <path class="venn-route-line" d="M 278 262 Q 364 276 410 302" pathLength="1"/>
        <path class="venn-route-arrow" d="M 401 291 L 411 303 L 396 303"/>
        <path class="venn-route-line venn-route-line--second" d="M 412 342 Q 354 398 282 414" pathLength="1"/>
        <path class="venn-route-arrow" d="M 294 405 L 281 414 L 296 419"/>
        <rect x="294" y="246" width="90" height="28" rx="4" fill="var(--slide-bg)" opacity=".92"/>
        <text class="venn-route-text" x="339" y="266" text-anchor="middle">扫码请求</text>
        <rect x="308" y="380" width="90" height="28" rx="4" fill="var(--slide-bg)" opacity=".92"/>
        <text class="venn-route-text" x="353" y="400" text-anchor="middle">内网转发</text>
      </g>

      <!-- 切移动数据后的阻断路径（Step 2 高亮） -->
      <g class="venn-mobile-route">
        <path class="venn-route-blocked" d="M 624 276 Q 584 288 544 306"/>
        <path class="venn-route-blocked-x" d="M 575 280 l 18 18 m 0 -18 l -18 18"/>
        <rect x="556" y="330" width="168" height="32" rx="4" fill="var(--fault-bg)" stroke="var(--fault)"/>
        <text class="venn-blocked-text" x="640" y="352" text-anchor="middle">无法路由私有 IP</text>
      </g>

      <!-- 主讲机 · 投票站（常驻左圆内） -->
      <g class="venn-node tone-app" transform="translate(182 432)">
        <rect x="-102" y="-44" width="204" height="88" rx="6"/>
        ${outlineIcon('device-desktop', -88, -32, 24)}
        <text class="venn-node-title" x="-56" y="-14">主讲机 · 投票站</text>
        <text class="venn-node-ip" x="-88" y="14">192.168.1.42</text>
        <text class="venn-node-sub" x="-88" y="34">:4173/vote/</text>
      </g>

      <!-- Wi-Fi 路由器（常驻两圆交界处） -->
      <g class="venn-node tone-access" transform="translate(452 316)">
        <rect x="-86" y="-44" width="172" height="88" rx="6"/>
        ${outlineIcon('router', -72, -31, 24)}
        <text class="venn-node-title" x="-40" y="-13">Wi-Fi 路由器</text>
        <text class="venn-node-ip" x="-72" y="14">192.168.1.1</text>
        <text class="venn-node-sub" x="-72" y="34">内网 ↔ 公网出口</text>
      </g>

      <!-- 观众手机：随步骤从左圆平滑滑动到右圆 -->
      <g class="venn-phone-mover">
        <g class="venn-node venn-phone tone-client">
          <rect x="-90" y="-38" width="180" height="76" rx="6"/>
          ${outlineIcon('device-mobile', -76, -26, 24)}
          <text class="venn-node-title" x="-44" y="-8">观众手机</text>
          <text class="venn-node-ip venn-phone-ip--lan" x="-76" y="20">192.168.1.23</text>
          <text class="venn-node-ip venn-phone-ip--pub" x="-76" y="20">移动数据（公网）</text>
        </g>
      </g>

      <!-- 远端公网网站示意 -->
      <g class="venn-node tone-net venn-remote" transform="translate(716 446)">
        <rect x="-86" y="-34" width="172" height="68" rx="6"/>
        ${outlineIcon('world', -72, -22, 22)}
        <text class="venn-node-title" x="-42" y="-5">公网网站</text>
        <text class="venn-node-sub" x="-72" y="20">如 bilibili.com</text>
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
        title: 'IP 找到通信端点，端口选入口',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend'], label: '有地址和端口，还要有程序在监听' },
        body: `<div class="stack">
          <div>${code('<span class="code-flag">http</span>://<span class="code-program">192.168.1.42</span>:<span class="code-number">4173</span>/vote/')}</div>
          <fieldset class="port-diagram"><legend class="visual-label">同一台主讲机 · IP 地址为示例</legend><div class="port-services">${tile('4173', '投票站入口：给观众访问', 'access')}${tile('8766', '计票后端：只接收本机连接', 'app')}</div></fieldset>
          <p>IP 找通信端点，端口选服务入口，<code>/vote/</code> 指投票页。</p>
          ${note('HTTP 默认 <code>80</code>，HTTPS 默认 <code>443</code>；<code>4173</code> 不是默认端口，要写出来。')}
        </div>`,
        notes: `<p>指着投票链接拆开：<code>192.168.1.42</code> 是示例内网 IP，<code>4173</code> 是项目的投票站入口，<code>/vote/</code> 是投票页。项目还有一个 <code>8766</code> 端口给计票后端，但后端只监听本机回环地址，不能拿主讲机的内网 IP 直接访问它。</p><p>省略端口不等于没有端口：HTTP 默认为 80，HTTPS 默认为 443。正式二维码用彩排确认的实际地址，不照抄示例 IP。</p>`,
    }),
    // P19
    teaching({
        chapter: 3,
        title: '同一个局域网里，手机怎么找到投票电脑？',
        layout: 'demo',
        body: `<div class="lan-split" data-step-still>
          <figure class="lan-venn-panel">
            ${lanVennVisual()}
            <figcaption class="caption">常见私有 IPv4：<code>10.x.x.x</code>、<code>172.16.x.x</code>～<code>172.31.x.x</code>、<code>192.168.x.x</code></figcaption>
          </figure>
          <div class="lan-explain">
            <div class="lan-card lan-card--step0">
              <p class="visual-label">① 为什么是同一个“圈”？</p>
              <p>手机 <code>192.168.1.23</code>、路由器 <code>.1</code>、主讲机 <code>.42</code> 落在同一网段 <code>192.168.1.0/24</code>。</p>
              <p class="caption">本例 <code>/24</code> 表示前三段相同（像楼号），最后一段 <code>.1</code>～<code>.254</code> 区分设备（像房间号）。</p>
            </div>
            <div class="lan-card lan-card--step1">
              <p class="visual-label">② 路由器踩在交集上</p>
              <p>扫码请求留在左圆：手机 → 路由器 → 主讲机，<strong>不用出门去公网</strong>。</p>
              <p class="caption">只有刷公网网站时，路由器才会替你跨到右边的互联网。</p>
            </div>
            <div class="lan-card lan-card--step2">
              <p class="visual-label">③ 关 Wi-Fi 改用移动数据呢？</p>
              <p>手机跳进了右边的公网，和主讲机不再同圈；公网不会把私有地址 <code>192.168.1.42</code> 路由回教室。</p>
            </div>
            <div class="lan-step-notes">
              ${stepOnly(0, note('先认网段：前三段相同，说明三台设备都在这个局域网里。'))}
              ${stepOnly(1, note('同网扫码不经过公网；路由器同时连着内网和公网。'))}
              ${stepOnly(2, note('切到移动数据后手机离开局域网，必须有公网入口才能连上。'))}
            </div>
          </div>
        </div>`,
        notes: `<p>用三步推进维恩图：① 先看左圆和三台设备，让观众找出共同前缀 <code>192.168.1</code>，再解释本例 <code>/24</code> 固定前三段、最后一段 <code>.1</code>～<code>.254</code> 区分设备（<code>.0</code> 是网段、<code>.255</code> 是广播；别把“看前三段”当成所有网段的通则）。</p><p>② 点下一步：亮出局域网内转发路径，路由器正好踩在局域网与公网的交界处——扫码投票一直在左圆里完成，不需要互联网；顺口提醒同 Wi-Fi 也可能被隔离或防火墙挡住，服务也得监听内网连接。</p><p>③ 再点下一步：手机平滑滑出局域网进入右侧公网（切移动数据），红色阻断提示公网不会路由私有 IP，自然引出下一页的公网入口与域名。只在彩排验证为内网模式时现场切网，否则照图讲。</p>`,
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

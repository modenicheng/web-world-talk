import { teaching, revealAt, compare, flow, tile, note, code } from './_templates.js';
import localhostMeme from '../assets/memes/localhost-vibe-coder.png';
import localhostPost from '../../../assets/localhost-meme.png';
import checkMyWebsite from '../../../assets/memes/check-my-website.jpeg';
import { browserLogos } from './_icons.js';
import '../../styles/network.css';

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
        title: '同一个投票应用，内网和公网从哪进？',
        layout: 'demo',
        arch: { stage: 'S4', focus: ['frontend', 'frontend-network', 'network', 'network-backend', 'backend'], label: '内网模式：手机连主讲机' },
        body: `<div class="stack address-routes">
          <div>
            <h3 class="mini-heading">内网地址：在局域网里找主讲机</h3>
            ${flow(tile('连活动 Wi-Fi 的手机', '', 'client'), tile('局域网', '', 'net'), tile('主讲机的投票站', '<code>192.168.1.42:4173</code><br>示例地址', 'app'))}
            <p class="address-detail">不同内网可以重复使用同一个私有 IP；互联网不会直接转发到它。</p>
          </div>
          <div>
            <h3 class="mini-heading">公网地址：从互联网上找服务入口</h3>
            ${flow(tile('校外 / 移动网络的手机', '', 'client'), tile('互联网', '', 'net'), tile('公网 HTTPS 入口', '转发请求给投票服务', 'access'))}
            <p class="address-detail">公网 IP 可以属于托管平台或代理，不一定在运行应用的电脑上。</p>
          </div>
          ${note('把内网投票链接发给校外同学，不会让它自动变成公网链接。')}
        </div>`,
        notes: `<p>请大家回想开场的二维码：在项目的内网模式下，它指向主讲机的投票页 <code>http://192.168.1.42:4173/vote/</code>（示例 IP）。手机访问主讲机的 <code>4173</code>；投票站将 API 请求转给同机的 <code>127.0.0.1:8766</code>，观众无需直连计票后端。顺口提醒：同 Wi-Fi 不是保证，还得有服务在监听内网接口，网络隔离或防火墙也可能挡住。</p><p>问：关掉 Wi-Fi、改走移动数据，还是这个内网链接，能打开吗？普通公网不能直接路由到私有 IP；你家和学校都可能有一台设备用 <code>192.168.1.42</code>。若想服务校外同学，得另外提供公网可达的入口；有公网 IP 也不等于有网站在回应。只在彩排已验证为内网模式时做切网对照，否则讲图，不改网络配置。</p>`,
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

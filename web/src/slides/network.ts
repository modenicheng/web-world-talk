import { teaching, stepOnly, revealAt, compare, flow, tile, note, code } from './_templates.js';
import localhostMeme from '../assets/memes/localhost-vibe-coder.png';
import localhostPost from '../../../assets/localhost-meme.png';
import checkMyWebsite from '../../../assets/memes/check-my-website.jpeg';
import { outlineIcon } from './_icons.js';
import '../../styles/network.css';

const browserLogos = `<span class="browser-logos" aria-hidden="true">${outlineIcon('brand-chrome')}${outlineIcon('brand-firefox')}${outlineIcon('brand-safari')}</span>`;

const reachabilityFrames = [
    { title: '只监听本机', network: '目标是电脑的局域网地址', service: '只接收 localhost 上的连接', result: '外部设备连不上；这台电脑自己可以通过 localhost 打开。', blocked: 'service' },
    { title: '改为监听局域网接口', network: '目标是电脑的局域网地址', service: '在局域网接口接收连接', result: '监听范围对了，但还没证明别人的请求能送到。', blocked: null },
    { title: '请求被防火墙或网络隔离挡住', network: '防火墙或设备隔离拦住', service: '仍在局域网接口监听', result: '同一个 Wi-Fi，也可能彼此访问不了。', blocked: 'network' },
    { title: '网络与服务都允许', network: '路径和防火墙允许通过', service: '在局域网接口接收并响应', result: '这条局域网路径通了。私有地址仍不能从公网直接路由。', blocked: null },
];

export const networkSlides = [
    // P16
    teaching({
        chapter: 3,
        title: '网页没有从手机直接跳到服务器',
        arch: { stage: 'S3', focus: ['browser', 'frontend', 'backend'], label: '设备之间还要经过网络' },
        body: `<div class="stack">
          <p class="visual-label">进校园网的共同起点</p>
          ${flow(tile('手机浏览器', '', 'client', 'device-mobile'), tile('无线接入点', '把无线设备接进网络', 'access', 'wifi'), tile('校园网', '在设备间转发', 'net', 'network'))}
          <div class="comparison campus-routes">
            <div class="stack"><h3 class="mini-heading">如果服务在校内</h3>${flow(tile('校园网', '', 'net', 'network'), tile('校内服务器', '', 'app', 'server'))}</div>
            <div class="stack"><h3 class="mini-heading">如果服务在远端</h3>${flow(tile('校园出口', '', 'access', 'router'), tile('互联网', '', 'net', 'world'), tile('远端服务器', '', 'app', 'server'))}</div>
          </div>
          ${note('沿途设备根据地址决定往哪儿转发。')}
        </div>`,
        notes: `<p>先指真实设备：手机经无线接入点进入校园网。校内服务可以留在校园网内，远端服务要再经过出口及互联网。不要用这张教学拓扑冒充学校的布线或网络实测。</p><p>沿途的网络设备根据地址逐跳转发。今天不展开分段、封装和路由协议；下一页看一个根本不会走这条远程路径的地址。</p>`,
    }),
    // P17
    teaching({
        chapter: 3,
        title: '把 localhost 发给老师，会打开谁的电脑？',
        arch: [
            { stage: 'S3', focus: ['browser', 'frontend'], label: '想一想：老师打开会怎样？' },
            { stage: 'S3', focus: ['browser', 'browser-frontend', 'frontend'], label: '同一个地址，在每台设备都回到自己' },
        ],
        body: `<div class="stack localhost-demo">
          <div class="localhost-gallery">
            <figure class="localhost-meme"><img src="${localhostMeme}" width="1080" height="243" alt="梗图：让我的老师能打开 http://localhost:3000/" /></figure>
            <figure><img src="${localhostPost}" width="556" height="551" alt="发帖请大家查看三个 Web 应用，发出的地址全是 localhost。" /></figure>
            <figure><img src="${checkMyWebsite}" width="729" height="972" alt="梗图：看看我做的网站，网址却是 localhost:8080。" /></figure>
          </div>
          <div class="localhost-answer">
            ${stepOnly(0, `<p class="mini-heading">老师点同一条链接，会连到哪儿？</p>`)}
            ${revealAt(1, `<div class="stack">${compare(`<div><h3 class="mini-heading">作者的电脑</h3>${flow(tile('浏览器', browserLogos, 'client'), tile('本机 :3000', '有程序在监听', 'app'))}</div>`, `<div><h3 class="mini-heading">老师的设备</h3>${flow(tile('浏览器', browserLogos, 'client'), tile('本机 :3000', '没程序就打不开', 'fault'))}</div>`)}
            ${note('<code>localhost</code> 指当前设备自己，IPv4 回环常见为 <code>127.0.0.1</code>。')}</div>`, { reserve: true })}
          </div>
        </div>`,
        notes: `<p>先读梗图：让老师打开 <code>http://localhost:3000/</code>。给观众约 10 秒猜。揭晓后用手分别指两台设备：同样的地址分别回到各自本机；这个链接没有标识作者的电脑。</p><p><code>localhost</code> 是本机名称；IPv4 回环地址通常用 <code>127.0.0.1</code>，IPv6 也有 <code>::1</code>。哪怕老师自己 3000 有服务，也只会打开老师的服务，不会打开作者的程序。</p>`,
    }),
    // P18
    teaching({
        chapter: 3,
        title: 'IP 找到通信端点，端口选入口',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend'], label: '有地址和端口，还要有程序在监听' },
        body: `<div class="stack">
          <div>${code('<span class="code-flag">http</span>://<span class="code-program">192.168.1.42</span>:<span class="code-number">8000</span>')}</div>
          <fieldset class="port-diagram"><legend class="visual-label">同一台电脑 · 192.168.1.42</legend><div class="port-services">${tile('3000', '界面预览', 'app')}${tile('8000', '投票服务', 'app')}${tile('5000', '测试程序', 'app')}</div></fieldset>
          <p>IP 找到通信端点，端口把连接交给对应的监听程序。</p>
          ${note('HTTP 默认 <code>80</code>，HTTPS 默认 <code>443</code>；使用 <code>8000</code> 等非默认端口时要写出来。')}
        </div>`,
        notes: `<p>用同一个示意 URL 对照 IP 和端口：IP 定位网络通信端点，端口帮助系统把连接交给相应的服务。该局域网地址为写法示例，不要现场尝试访问未知设备。</p><p>省略端口不等于没有端口：HTTP 默认为 80，HTTPS 默认为 443。不要求记所有端口，更不要把地址可见当成服务已经能连。</p>`,
    }),
    // P19
    teaching({
        chapter: 3,
        title: '同一个 Wi-Fi，也不一定连得上',
        layout: 'demo',
        arch: [
            { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend'], label: '程序只听本机' },
            { stage: 'S4', focus: ['network', 'network-backend', 'backend'], label: '程序开始监听局域网接口' },
            { stage: 'S4', focus: ['frontend', 'frontend-network', 'network', 'network-backend', 'backend'], status: { 'network-backend': 'offline' }, label: '请求被防火墙或隔离挡住' },
            { stage: 'S4', focus: ['frontend', 'frontend-network', 'network', 'network-backend', 'backend'], label: '两处都放行，请求抵达' },
        ],
        body: `<div class="stack">
          <p class="visual-label">同一部手机访问同一台电脑　<code>http://192.168.1.42:8000</code></p>
          ${reachabilityFrames.map(({ title, network, service, result, blocked }, step) => stepOnly(step, `<div class="stack reachability">
            <h3 class="mini-heading">${title}</h3>
            ${flow(tile('手机浏览器', '同一 Wi-Fi', 'client'), tile('网络路径', network, blocked === 'network' ? 'fault' : 'net'), tile('电脑上的服务', service, blocked === 'service' ? 'fault' : 'app'))}
            ${note(result)}</div>`)).join('')}
        </div>`,
        notes: `<p>四次演示保持同一手机、同一电脑和地址：只监听本机 → 监听局域网接口（只解决了监听问题）→ 被主机防火墙或网络隔离挡住 → 网络和服务均允许。不要把第 2 步说成已经互通；按需要设置监听范围，不以监听所有接口为唯一办法。</p><p>把私有地址发到公网不能直接访问。只在已验收确实限校内的系统上切换移动网络作对照，否则就逐步讲示意；真实网络和防火墙不用现场修改。</p>`,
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
          <div><p class="visual-label">① 查地址（DNS）</p>${flow(tile('浏览器 / 系统', '要访问 vote.example', 'client'), tile('DNS / 缓存', '取得对应地址', 'net', 'search'))}</div>
          ${revealAt(1, `<div class="stack"><div><p class="visual-label">② 建立受保护的连接（HTTPS）</p>${flow(tile('浏览器', '去已找到的地址', 'client'), tile('网站入口 :443', '证书帮助核验域名', 'access', 'shield-lock'))}</div>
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
          <div><p class="visual-label">案例：投票网站上线</p>
          ${flow(tile('手机 / 大屏浏览器', '', 'client'), tile('HTTPS :443', '', 'net'), tile('公网统一入口', '反向代理', 'access'))}</div>
          <div class="comparison deployment-routes">
            <div><p class="visual-label">网页请求</p>${tile('返回前端文件', '浏览器渲染', 'client', 'file-code')}</div>
            <div><p class="visual-label">业务请求</p>${flow(tile('入口转发', '', 'access', 'router'), tile('常驻后端', '', 'app', 'server'), tile('内部数据库', '', 'data', 'database'))}</div>
          </div>
          <table class="proof-table" aria-label="代码、运行和可访问是三个不同状态"><thead><tr><th scope="col">代码已存档</th><th scope="col">程序正在运行</th><th scope="col">外网可访问</th></tr></thead>
          <tbody><tr><td>Git 有可找回的版本</td><td>有进程在监听、能持续运行</td><td>外部设备能访问入口并得到回应</td></tr></tbody></table>
        </div>`,
        notes: `<p>用手从手机或大屏走到统一的 HTTPS 入口。入口自己提供前端文件或转给静态文件服务，对业务请求则转发给后端；数据库只供内部访问。三个组件可以同机，也可拆开；公网地址可以只在托管或代理入口。</p><p>最后分别问：Git 里有版本吗？服务进程在运行吗？外部设备实际能得到回应吗？有前一项不等于有后一项。接下来把人变多，看看这个最小部署哪里先吃力。</p>`,
    }),
];

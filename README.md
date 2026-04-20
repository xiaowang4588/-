# PNG/JPG/GIF 转 CUR/ANI 光标生成器

一个纯前端（静态）网页工具，可以将 **PNG/JPG** 图片转换为静态 **CUR** 光标，将 **GIF 动图** 转换为动画 **ANI** 光标，并支持生成 **INF 安装脚本**，方便在 Windows 中一键安装指针方案。

本项目专为 **阿里云轻量应用服务器** 部署优化，使用 **FinalShell** 进行连接和文件管理。

---

## ✨ 功能概览

- **多格式输入**：`PNG`、`JPG/JPEG`、`GIF`
- **静态光标**：PNG/JPG → `.cur`
- **动画光标**：GIF → `.ani`，自动提取 10–15 帧
- **GIF 精准解析**：使用 `libgif.js` + `Canvas` 提取帧
- **热点设置**：在预览区域点击即可设置鼠标实际点击位置
- **尺寸可选**：32×32、48×48、64×64
- **动画参数**：
  - 每帧显示时间：50 / 75 / 100ms
  - 循环模式：单次、重复、反弹播放
- **指针类型映射**：支持 Windows 常见指针类型（正常选择、文本、忙、水平/垂直调整大小等）
- **输出模式**：
  - 单个文件：只生成 `.cur` 或 `.ani`
  - 光标文件 + INF：同时生成光标文件和对应的 Windows 安装脚本（INF），右键 INF → 安装 即可
- **完全本地运行**：所有计算在浏览器中完成，不上传图片到服务端

---

## 📂 项目结构

```text
mosue/
├── index.html          # 主页面
├── style.css           # 页面样式
├── converter.js        # 核心逻辑（PNG/JPG→CUR、GIF→ANI、INF 生成）
├── README.md           # 本文件（部署说明）
├── DEPLOY.md           # 通用部署说明（其他平台）
└── 黄泉鼠标指针/        # 示例指针方案（可选，不参与构建）
    ├── *.cur / *.ani
    └── *.inf
```

> 说明：`黄泉鼠标指针` 文件夹只是示例素材，用来参考 INF 结构和命名风格，不是运行必需文件。

---

## 🚀 阿里云轻量应用服务器部署（重点）

> **本部署指南专门针对阿里云轻量应用服务器，使用 FinalShell 进行连接和文件传输。**

### 前置准备

1. **已购买阿里云轻量应用服务器**
   - 推荐配置：1核2G 或更高
   - 系统镜像：Ubuntu 20.04 / CentOS 7 / 或应用镜像（LNMP / LAMP）

2. **已安装 FinalShell**
   - 下载地址：[FinalShell 官网](http://www.hostbuf.com/)
   - 支持 Windows / macOS / Linux

3. **获取服务器信息**
   - 服务器公网 IP
   - 用户名（root 或自定义）
   - 密码（或 SSH 密钥）

---

### 步骤一：使用 FinalShell 连接服务器

1. **打开 FinalShell**，点击左上角「文件夹」图标 → **「新建」 → 「SSH 连接」**

2. **填写连接信息**：
   - **名称**：随意，如「阿里云轻量服务器」
   - **主机**：你的服务器公网 IP
   - **端口**：22（默认）
   - **用户名**：`root`（或你的用户名）
   - **密码**：输入服务器密码（或选择密钥文件）

3. **点击「确定」**，然后双击该连接进行连接

4. **连接成功后**，你会看到终端界面，可以执行命令

---

### 步骤二：检查 Web 服务器环境

#### 情况 A：使用应用镜像（LNMP / LAMP）

如果你的轻量服务器使用的是 **LNMP** 或 **LAMP** 应用镜像，Web 服务器已经预装好了。

**检查 Nginx（LNMP）：**
```bash
nginx -v
systemctl status nginx
```

**检查 Apache（LAMP）：**
```bash
apache2 -v  # Ubuntu
httpd -v    # CentOS 
systemctl status apache2  # Ubuntu
systemctl status httpd    # CentOS
```

#### 情况 B：使用系统镜像（Ubuntu / CentOS）

如果使用的是纯净系统镜像，需要手动安装 Web 服务器。

**Ubuntu 安装 Nginx：**
```bash
sudo apt update
sudo apt install nginx -y
sudo systemctl enable nginx
sudo systemctl start nginx
```

**CentOS 安装 Nginx：**
```bash
sudo yum install epel-release -y
sudo yum install nginx -y
sudo systemctl enable nginx
sudo systemctl start nginx
```

---

### 步骤三：上传项目文件到服务器

#### 方法一：使用 FinalShell 文件管理器（推荐）

1. **在 FinalShell 左侧文件管理器**中，导航到 Web 服务器根目录：
   - **LNMP（Nginx）**：`/home/wwwroot/default/` 或 `/usr/share/nginx/html/`
   - **LAMP（Apache）**：`/home/wwwroot/default/` 或 `/var/www/html/`
   - **自定义 Nginx**：`/var/www/html/` 或 `/usr/share/nginx/html/`

2. **在本地电脑**，找到项目文件夹 `mosue`（包含 `index.html`、`style.css`、`converter.js`）

3. **拖拽上传**：
   - 在 FinalShell 文件管理器中，右键目标目录 → **「上传」**
   - 选择本地 `mosue` 文件夹中的所有文件（`index.html`、`style.css`、`converter.js`）
   - 等待上传完成

4. **或者创建子目录**（推荐）：
   ```bash
   # 在服务器终端执行
   mkdir -p /home/wwwroot/default/cursor  # LNMP 示例路径
   # 或
   mkdir -p /var/www/html/cursor          # 自定义 Nginx 路径
   ```
   然后将文件上传到该子目录

#### 方法二：使用 FinalShell 终端命令

1. **在本地打包项目**：
   ```bash
   # Windows PowerShell
   cd C:\Users\xwct\Desktop\mosue
   Compress-Archive -Path * -DestinationPath mosue.zip
   
   # 或使用 WinRAR / 7-Zip 手动打包
   ```

2. **在 FinalShell 中上传 ZIP 文件**：
   - 使用文件管理器上传 `mosue.zip` 到服务器（如 `/tmp/`）

3. **在服务器终端解压**：
   ```bash
   cd /home/wwwroot/default  # 或你的 Web 根目录
   unzip /tmp/mosue.zip -d cursor  # 解压到 cursor 目录
   # 或直接解压到当前目录
   unzip /tmp/mosue.zip
   ```

4. **设置权限**（如需要）：
   ```bash
   chmod -R 755 /home/wwwroot/default/cursor
   chown -R www:www /home/wwwroot/default/cursor  # LNMP
   # 或
   chown -R www-data:www-data /var/www/html/cursor  # Ubuntu Nginx
   ```

---

### 步骤四：配置 Web 服务器

#### 如果你使用宝塔面板（BT / aaPanel）的 Nginx（你当前这种）

你发的配置属于宝塔环境常见结构：

- **主配置**：`/www/server/nginx/conf/nginx.conf`
- **站点配置目录**：`/www/server/panel/vhost/nginx/*.conf`
- 宝塔面板自身/内部服务可能会有一个 `listen 888;` 的 `server {}`，并且带有：
  - `allow 127.0.0.1; deny all;`
  - 这类配置通常是**只允许本机访问**，不要用它来对外提供网站

✅ **正确做法**：在 `vhost` 目录中新建/修改你的站点配置文件，而不是把站点写进 `nginx.conf` 里。

**1）找到你的站点配置文件**

```bash
ls -la /www/server/panel/vhost/nginx/
```

一般会看到类似 `101.200.128.14.conf` 或 `你的域名.conf` 的文件。编辑它：

```bash
vi /www/server/panel/vhost/nginx/你的站点.conf
```

**2）写入一个静态站点的 server 配置（可直接复制）**

> 注意：`root` 必须是**目录**，不要写成 `.../index.html` 这种文件路径。  
> 你当前的 `root  /www/xwct/mosue/index.html;` 应改为 `root /www/xwct/mosue;`

```nginx
server {
    listen 80;
    server_name 101.200.128.14;  # 或你的域名

    root /www/xwct/mosue;         # 这里写目录
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    # 静态资源缓存（可选）
    location ~* \.(js|css)$ {
        expires 12h;
    }
    location ~* \.(gif|jpg|jpeg|png|svg|ico)$ {
        expires 30d;
    }
}
```

⚠️ **务必确认站点里没有这类限制外网的语句**（否则会只能本机访问）：

```nginx
allow 127.0.0.1;
deny all;
```

如果这是你用于对外访问的网站配置，应该删除/注释掉。

**3）测试配置并重载 Nginx**

宝塔环境常见命令如下（任选其一）：

```bash
/www/server/nginx/sbin/nginx -t
/etc/init.d/nginx reload
```

或（系统服务方式）：

```bash
nginx -t
systemctl reload nginx
```

**4）检查文件是否存在**

```bash
ls -la /www/xwct/mosue
```

确保目录下至少有：
- `index.html`
- `style.css`
- `converter.js`

#### 如果使用 LNMP 应用镜像（Nginx）

1. **编辑 Nginx 配置文件**：
   ```bash
   # LNMP 通常配置文件在
   vi /usr/local/nginx/conf/nginx.conf
   # 或
   vi /etc/nginx/nginx.conf
   ```

2. **在 `http` 块中添加虚拟主机**（或修改现有配置）：
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;  # 你的域名或服务器 IP
       
       root /home/wwwroot/default/cursor;  # 项目路径
       index index.html;
       
       location / {
           try_files $uri $uri/ =404;
       }
       
       # 启用 gzip 压缩
       gzip on;
       gzip_types text/css application/javascript text/html;
   }
   ```

3. **测试配置并重启**：
   ```bash
   nginx -t
   systemctl restart nginx
   # 或
   /etc/init.d/nginx restart
   ```

#### 如果使用 LAMP 应用镜像（Apache）

1. **编辑 Apache 配置文件**：
   ```bash
   vi /etc/httpd/conf/httpd.conf  # CentOS
   # 或
   vi /etc/apache2/apache2.conf   # Ubuntu
   ```

2. **修改 DocumentRoot**（或添加虚拟主机）：
   ```apache
   DocumentRoot "/home/wwwroot/default/cursor"
   <Directory "/home/wwwroot/default/cursor">
       Options Indexes FollowSymLinks
       AllowOverride None
       Require all granted
   </Directory>
   ```

3. **重启 Apache**：
   ```bash
   systemctl restart httpd   # CentOS
   # 或
   systemctl restart apache2 # Ubuntu
   ```

#### 如果使用自定义 Nginx（系统镜像）

1. **创建站点配置文件**：
   ```bash
   sudo nano /etc/nginx/sites-available/cursor.conf  # Ubuntu
   # 或
   sudo nano /etc/nginx/conf.d/cursor.conf            # CentOS
   ```

2. **配置文件内容**：
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;  # 你的域名或服务器 IP
       
       root /var/www/html/cursor;  # 项目路径
       index index.html;
       
       location / {
           try_files $uri $uri/ =404;
       }
       
       # 启用 gzip
       gzip on;
       gzip_types text/css application/javascript text/html;
   }
   ```

3. **启用站点并重启**（Ubuntu）：
   ```bash
   sudo ln -s /etc/nginx/sites-available/cursor.conf /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

4. **重启 Nginx**（CentOS）：
   ```bash
   sudo nginx -t
   sudo systemctl restart nginx
   ```

---

### 步骤五：配置防火墙和安全组

#### 1. 配置阿里云安全组

1. 登录 **阿里云控制台** → **轻量应用服务器**
2. 找到你的服务器实例 → **「防火墙」** 或 **「安全组」**
3. **添加规则**：
   - **端口**：80（HTTP）
   - **协议**：TCP
   - **源**：0.0.0.0/0（允许所有 IP 访问）
4. 如需 HTTPS，再添加 **443** 端口

#### 2. 配置系统防火墙（如已启用）

**Ubuntu（ufw）：**
```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw reload
```

**CentOS（firewalld）：**
```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

---

### 步骤六：访问测试

1. **在浏览器访问**：
   - `http://你的服务器IP`
   - 或 `http://你的服务器IP/cursor`（如果放在子目录）
   - 或 `http://your-domain.com`（如果已绑定域名）

2. **测试功能**：
   - 上传 PNG/JPG 图片，测试 CUR 生成
   - 上传 GIF 动图，测试 ANI 生成
   - 测试 INF 安装脚本生成

---

### 步骤七：配置 HTTPS（可选，推荐）

#### 使用 Let's Encrypt 免费证书

1. **安装 Certbot**：
   ```bash
   # Ubuntu
   sudo apt install certbot python3-certbot-nginx -y
   
   # CentOS
   sudo yum install certbot python3-certbot-nginx -y
   ```

2. **获取证书**：
   ```bash
   sudo certbot --nginx -d your-domain.com
   ```

3. **自动续期**：
   ```bash
   sudo certbot renew --dry-run
   ```

#### 使用阿里云 SSL 证书

1. 在阿里云控制台申请免费 SSL 证书
2. 下载证书文件（Nginx 版本）
3. 上传到服务器并配置 Nginx

---

## 🧪 功能验证清单（部署后）

部署到阿里云轻量服务器后，建议做一轮简单验证：

- [ ] 能正常打开网页（无 404 / 500）
- [ ] 上传 PNG/JPG 能成功生成 `.cur` 并下载
- [ ] 上传 GIF 能成功生成 `.ani` 并下载
- [ ] 设置热点后，光标在 Windows 中点击位置正确
- [ ] 指针类型下拉能改变文件名（如"正常选择.cur"、"水平调整大小.ani"）
- [ ] 输出方式选择：
  - 单个文件模式：只下载 `.cur` / `.ani`
  - 光标 + INF 模式：同时下载 `.cur`/`.ani` 和 `*-安装.inf`
- [ ] 将光标文件和 INF 放同一目录，右键 INF → 安装，鼠标指针可以正常应用

---

## ❓ 常见问题排查

### 1. 访问显示 403 Forbidden

**原因**：文件权限问题

**解决**：
```bash
chmod -R 755 /home/wwwroot/default/cursor
chown -R www:www /home/wwwroot/default/cursor  # LNMP
```

### 2. 访问显示 404 Not Found

**原因**：路径配置错误

**解决**：
- 检查 Nginx/Apache 配置中的 `root` 路径是否正确
- 确认文件已上传到正确位置
- 检查 `index index.html;` 配置是否存在

### 3. GIF 解析失败

**原因**：CDN 资源加载失败

**解决**：
- 检查服务器是否能访问 `cdn.jsdelivr.net`
- 如无法访问，考虑使用国内 CDN 或下载 `libgif.js` 到本地

### 4. FinalShell 上传文件失败

**解决**：
- 检查服务器磁盘空间：`df -h`
- 检查文件权限
- 尝试使用 SCP 命令上传

### 5. 网页打开是空白 / 样式丢失

**解决**：
- 检查 `index.html`、`style.css`、`converter.js` 是否都上传到同一目录
- 确认文件路径与配置中的 `root` 路径一致

---

## 💻 本地使用（开发 / 调试）

### 方式一：直接打开

1. 在本机找到项目目录，例如：`C:\Users\你的用户名\Desktop\mosue`
2. 直接双击 `index.html` 用浏览器打开（建议 Chrome / Edge）
3. 即可在本地使用所有功能（无需服务器）

> 注意：某些浏览器在 `file://` 协议下对外部 CDN 或本地资源有安全限制，如遇到问题，建议使用本地静态服务器方式。

### 方式二：本地静态服务器（推荐）

#### 使用 Python

```bash
cd mosue
python -m http.server 8000  # Python 3
# 或
python -m SimpleHTTPServer 8000  # Python 2
```

访问：`http://localhost:8000`

#### 使用 Node.js（http-server）

```bash
npm install -g http-server
cd mosue
http-server -p 8080
```

访问：`http://localhost:8080`

---

## 📝 使用说明

### 静态光标（PNG/JPG → CUR）

1. 点击或拖拽 PNG/JPG 图片到上传区域
2. 选择光标尺寸（推荐 32×32）
3. 在预览图上点击设置热点位置（鼠标实际点击点）
4. 选择指针类型（如"正常选择"）
5. 选择输出方式（单个文件 或 光标+INF）
6. 点击"生成 CUR / ANI 文件"
7. 点击"下载光标文件"保存文件

### 动画光标（GIF → ANI）

1. 点击或拖拽 GIF 动图到上传区域
2. 等待自动提取 10-15 帧（显示进度）
3. 设置参数：
   - **每帧显示时间**：50ms（快速）/ 75ms（推荐）/ 100ms（慢速）
   - **循环模式**：重复播放 / 单次播放 / 反弹播放
   - **光标尺寸**：32×32 / 48×48 / 64×64
4. 在预览图上点击设置热点位置
5. 选择指针类型
6. 选择输出方式
7. 点击"生成 CUR / ANI 文件"
8. 点击"下载光标文件"保存文件

### 在 Windows 中使用生成的光标

#### 方式一：手动安装

1. 右键桌面 → **个性化** → **主题** → **鼠标指针**（或**指针设置**）
2. 在「鼠标属性」窗口中，切换到 **指针** 选项卡
3. 选择要替换的指针（如"正常选择"）
4. 点击 **浏览**，选择下载的 `.cur` 或 `.ani` 文件
5. 点击 **应用** 和 **确定**

#### 方式二：使用 INF 安装脚本（推荐）

1. 下载时选择 **「光标文件 + INF」** 输出方式
2. 将下载的 `.cur`/`.ani` 文件和 `*-安装.inf` 文件放在**同一文件夹**
3. 右键 `*-安装.inf` 文件 → 选择 **「安装」**
4. Windows 会自动应用指针并打开鼠标属性窗口

---

## 🔧 性能优化建议

1. **启用 Gzip 压缩**（已在配置示例中包含）
2. **配置浏览器缓存**：
   ```nginx
   location ~* \.(js|css|html)$ {
       expires 1h;
       add_header Cache-Control "public";
   }
   ```
3. **使用 CDN 加速**（可选）：配置阿里云 CDN，加速静态资源加载

---

## 🔒 维护与更新

### 更新项目文件

1. 在本地修改文件
2. 使用 FinalShell 重新上传覆盖旧文件
3. 无需重启 Web 服务器（静态文件）

### 查看日志

**Nginx 日志**：
```bash
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

**LNMP 日志**：
```bash
tail -f /home/wwwlogs/access.log
tail -f /home/wwwlogs/error.log
```

---

## 📄 许可证与用途

- 本项目主要用于个人学习与自定义指针制作
- 你可以自由部署在自己的阿里云环境，为自己或朋友提供使用

---

## 🎯 后续扩展方向

- 一键生成「整套」指针方案的 INF（类似 `黄泉鼠标指针`）
- 增加多语言界面（中/英切换）
- 将转换逻辑封装为可复用组件，方便嵌入其他站点

---

**部署完成后，记得测试所有功能是否正常！** ✅

如有问题，请检查 FinalShell 连接、文件路径、Web 服务器配置和防火墙设置。

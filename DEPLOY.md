# 快速部署指南

## 🚀 最简单的部署方式

### 1. GitHub Pages（推荐，免费）

**步骤：**

1. 在 GitHub 创建新仓库（如 `cursor-converter`）
2. 上传所有文件到仓库
3. 进入仓库 Settings → Pages
4. Source 选择 `main` 分支（或 `master`）
5. 点击 Save
6. 几分钟后访问：`https://你的用户名.github.io/cursor-converter`

**优点：**
- ✅ 完全免费
- ✅ 自动 HTTPS
- ✅ 全球 CDN 加速
- ✅ 无需服务器配置

### 2. Netlify（推荐，免费）

**步骤：**

1. 访问 [Netlify](https://app.netlify.com)
2. 注册/登录账号
3. 点击 "Add new site" → "Deploy manually"
4. 直接拖拽项目文件夹到页面
5. 等待部署完成，获得访问链接

**优点：**
- ✅ 完全免费
- ✅ 自动 HTTPS
- ✅ 支持自定义域名
- ✅ 持续部署（连接 Git 仓库）

### 3. Vercel（推荐，免费）

**步骤：**

```bash
# 安装 Vercel CLI
npm install -g vercel

# 在项目目录执行
cd mosue
vercel
```

**优点：**
- ✅ 完全免费
- ✅ 自动 HTTPS
- ✅ 全球 CDN
- ✅ 支持自定义域名

## 🖥️ 传统服务器部署

### Nginx 部署

```bash
# 1. 安装 Nginx
sudo apt update
sudo apt install nginx

# 2. 复制文件
sudo mkdir -p /var/www/cursor-converter
sudo cp -r mosue/* /var/www/cursor-converter/

# 3. 设置权限
sudo chown -R www-data:www-data /var/www/cursor-converter

# 4. 配置 Nginx
sudo nano /etc/nginx/sites-available/cursor-converter
```

**Nginx 配置内容：**

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP
    
    root /var/www/cursor-converter;
    index index.html;
    
    location / {
        try_files $uri $uri/ =404;
    }
    
    # 启用 gzip 压缩
    gzip on;
    gzip_types text/css application/javascript text/html;
    
    # 缓存静态资源
    location ~* \.(js|css|html)$ {
        expires 1h;
        add_header Cache-Control "public";
    }
}
```

```bash
# 5. 启用站点
sudo ln -s /etc/nginx/sites-available/cursor-converter /etc/nginx/sites-enabled/

# 6. 测试并重启
sudo nginx -t
sudo systemctl restart nginx
```

### Apache 部署

```bash
# 1. 安装 Apache
sudo apt install apache2

# 2. 复制文件
sudo cp -r mosue/* /var/www/html/cursor-converter/

# 3. 启用模块（如果需要）
sudo a2enmod rewrite
sudo systemctl restart apache2
```

## 📦 Docker 部署

创建 `Dockerfile`：

```dockerfile
FROM nginx:alpine

# 复制文件到 Nginx 目录
COPY . /usr/share/nginx/html

# 暴露端口
EXPOSE 80

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
```

**构建和运行：**

```bash
# 构建镜像
docker build -t cursor-converter .

# 运行容器
docker run -d -p 8080:80 --name cursor-converter cursor-converter

# 访问 http://localhost:8080
```

**使用 Docker Compose：**

创建 `docker-compose.yml`：

```yaml
version: '3'
services:
  cursor-converter:
    build: .
    ports:
      - "8080:80"
    restart: unless-stopped
```

运行：

```bash
docker-compose up -d
```

## 🔒 HTTPS 配置（重要）

生产环境强烈建议使用 HTTPS：

### 使用 Let's Encrypt（免费）

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书（Nginx）
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

### 使用 Cloudflare（免费）

1. 注册 Cloudflare 账号
2. 添加你的域名
3. 修改 DNS 记录指向 Cloudflare
4. 启用 SSL/TLS（自动模式）

## ⚙️ 性能优化建议

### 1. 启用 Gzip 压缩

**Nginx：**

```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
```

### 2. 设置缓存

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### 3. CDN 加速

- 使用 Cloudflare CDN
- 或使用阿里云/腾讯云 CDN

## 📊 监控和维护

### 日志查看

**Nginx：**
```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

**Apache：**
```bash
sudo tail -f /var/log/apache2/access.log
sudo tail -f /var/log/apache2/error.log
```

### 定期更新

```bash
# 更新系统
sudo apt update && sudo apt upgrade

# 重启服务
sudo systemctl restart nginx  # 或 apache2
```

## 🐛 常见问题

### 1. 403 Forbidden

**原因：** 文件权限问题

**解决：**
```bash
sudo chown -R www-data:www-data /var/www/cursor-converter
sudo chmod -R 755 /var/www/cursor-converter
```

### 2. 404 Not Found

**原因：** 文件路径错误或 Nginx/Apache 配置错误

**解决：** 检查 `root` 路径是否正确

### 3. CDN 资源加载失败

**原因：** 网络问题或 CDN 被墙

**解决：** 
- 检查网络连接
- 考虑使用国内 CDN 或下载到本地

### 4. HTTPS 证书问题

**解决：** 使用 Let's Encrypt 或 Cloudflare 免费证书

## 📝 部署检查清单

- [ ] 所有文件已上传到服务器
- [ ] 文件权限设置正确
- [ ] Web 服务器配置正确
- [ ] 域名 DNS 解析正确
- [ ] HTTPS 证书已配置
- [ ] 防火墙端口已开放（80, 443）
- [ ] 测试访问正常
- [ ] 测试文件上传和转换功能

## 🎯 推荐部署方案

**个人项目/小规模使用：**
- GitHub Pages（最简单）
- Netlify（功能丰富）

**企业/生产环境：**
- Nginx + Let's Encrypt（传统服务器）
- Docker + Kubernetes（容器化）
- Cloudflare CDN（加速和安全）

---

**部署完成后，记得测试所有功能是否正常！** ✅


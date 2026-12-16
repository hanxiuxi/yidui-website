# 易兑 E兑平台 - MVP

这是一个可部署的轻量兑换网站原型：一个兑换链接对应一种商品；顾客输入订单编号和微信号；匹配有效订单后发放百度网盘链接/提取码；同一订单只能兑换一次。

## 重要业务说明

本版本**不连接微信支付或支付宝支付**，因此它无法自行判断某个订单是否真实付款。平台管理员必须先把商家确认收款的订单编号和对应微信号录入后台。顾客提交时，系统只负责匹配这条有效订单并检查是否已兑换。

订单编号和微信号属于个人信息/交易信息。正式商用前应完善隐私告知、数据保留期限、删除机制、访问审计及适用法律合规。不要把 Supabase service-role key 放在网页前端。

## 目录

- `index.html`：顾客兑换页
- `admin.html`：平台管理员后台
- `config.js`：Supabase 项目 URL 和 anon key
- `supabase/schema.sql`：数据库表、权限策略和一次性核销函数
- `supabase/functions/redeem/index.ts`：安全兑换接口

## 部署步骤

### 1. 创建 Supabase 项目
在 Supabase 新建项目。打开 SQL Editor，执行 `supabase/schema.sql` 全部内容。

### 2. 创建管理员账号
在 Supabase Dashboard 的 Authentication / Users 中创建管理员用户（邮箱+密码）。
复制该用户的 UUID，然后在 SQL Editor 执行：

```sql
insert into public.admins(user_id) values ('替换成管理员用户UUID');
```

只有 `admins` 表中登记的账号可以使用管理后台。

### 3. 配置前端
在 Supabase Project Settings / API 中复制 Project URL 和 anon public key。
填入 `config.js` 的 `SUPABASE_URL` 和 `SUPABASE_ANON_KEY`。
**只能填写 anon public key；绝不能把 service_role key 放进前端。**

### 4. 部署 Edge Function
安装 Supabase CLI 并登录后，在项目目录关联 Supabase 项目，然后部署：

```bash
supabase functions deploy redeem
```

Supabase 项目通常会自动为 Edge Function 提供 `SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY` 环境变量。请在 Functions 的 Secrets 设置中确认这两个值存在。service role key 只允许在服务端使用。

### 5. 部署网页
把项目文件（`index.html`、`admin.html`、`styles.css`、`config.js`、`app.js`、`admin.js`）放入 GitHub 仓库根目录，再将仓库连接到 Cloudflare Pages，Build command 留空，Output directory 设为 `/`。

### 6. 使用方式
- 打开 `admin.html`，管理员登录。
- 创建商家。
- 创建兑换网站，设置商品名、百度网盘链接、提取码和 slug。
- 在“添加可兑换订单”中录入已确认付款的订单编号及对应微信号。
- 将顾客链接发给顾客：`https://你的域名/index.html?site=slug值`

## 当前原型限制
- 目前只有平台管理员后台；商家由平台方代建，符合第一阶段的 B 模式。
- 订单先逐笔手动录入；后续可增加 CSV/Excel 批量导入。
- 当前只支持百度网盘分享链接和提取码。
- 顾客兑换成功后系统只保证“兑换凭证只能核销一次”；拿到网盘链接的人仍可能转发链接。
- 正式商用前建议增加登录失败限流、验证码/风控、操作日志、商家数据管理、备份和隐私政策。

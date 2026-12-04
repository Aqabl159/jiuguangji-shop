# 商品图片库（仅毕业设计演示用途）

本目录存放「旧光集」12 件演示商品的图片素材。定稿图片已复制到 `server/uploads/products/`，数据库只存 `/uploads/products/...` 路径。

**版权说明**：绝大部分图片来自维基共享资源（Wikimedia Commons），遵循 CC 自由许可（逐张许可见 [sources.md](sources.md)）；个别图片来自商业网站（如 P6-1 盒装图），仅用于毕业设计系统演示与论文截图，不用于任何商业用途。如后续公开发布，需替换为自有素材。

## 命名约定

- 定稿图：`server/uploads/products/p{商品ID}-{序号}.jpg`，序号 1 为主图
- 候选图：`_candidates/p{商品ID}_c{序号}.jpg`（搜索下载的原始候选，供人工复查挑选）

## 图片缺口

| 商品 | 缺口 | 说明 |
| --- | --- | --- |
| P9 富士 Velvia 100（120 反转片） | 实拍图 2 张 | 目前用自绘 SVG 占位（`p9-1.svg`/`p9-2.svg`）；Wikimedia Commons 无可用的 Velvia 100 商品图（仅有 Velvia 50 盒装与 Velvia 100 暗盒），下载时被 Commons 反爬临时封禁，待解封后补抓或改从电商图源补 |
| P6 柯达 Portra 400 | 135 盒装图仅 480px | `p6-1.jpg` 为商店缩略图（原图请求被拒），前端卡片可正常显示，详情大图略软；如需要可后续替换 |

## 更新流程

1. 把新图放到 `_candidates/` 或直接覆盖 `server/uploads/products/` 中对应文件
2. 若文件名/路径变化：改 `server/src/seed.js` 中的 images 路径并重新 seed，或直接 UPDATE `product_image` 表
3. 更新本文件与 sources.md

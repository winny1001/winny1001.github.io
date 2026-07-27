---
title: hexo折腾实录
date: '2024-06-11'
description: 记录一下在折腾hexo的时候遇到的问题
category: Tinker
tags:
  - hexo
slug: hexo-tinkering
---

戳👉[hexo官方文档](https://hexo.io/docs/)阅读官方文档。

### 使用next模板

[官方教程](https://theme-next.js.org/docs/getting-started/)
为了方便后续配置，可以使用如下命令建立符号连接

```sh
ln -s node_modules/hexo-theme-next/_config.yml _config.next.yml
```

### 自定义新建post文章的yaml

修改scaffold中的post.md.

### 设置hexo首页只显示文章部分摘要

针对next主题，有两种方法。

1. 添加文章概述

   在开头的yaml中加入`description: xxx`，这样的话就只会显示`description`了。

2. 在文章中想截断的部分加入`<!--more-->`

### 让hexo支持数学公式

有问题先看[官方教程](https://theme-next.js.org/docs/third-party-services/math-equations.html)！找了很多博客都不行。


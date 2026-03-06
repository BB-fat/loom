#!/bin/bash
# Website 自动部署脚本
# 用法: ./deploy.sh [--build]

set -e

WEBSITE_DIR="/root/loom/website"
DEPLOY_DIR="/var/www/loom.basebit.top"

echo "🚀 开始部署 website 到 loom.basebit.top"

# 是否需要重新构建
if [[ "$1" == "--build" ]] || [[ "$1" == "-b" ]]; then
    echo "📦 构建项目..."
    cd "$WEBSITE_DIR"
    npm run build
    echo "✅ 构建完成"
fi

# 检查构建产物是否存在
if [[ ! -d "$WEBSITE_DIR/dist" ]]; then
    echo "❌ 错误: 构建产物不存在，请使用 --build 参数先构建项目"
    exit 1
fi

# 部署文件
echo "📁 部署文件到 $DEPLOY_DIR ..."
mkdir -p "$DEPLOY_DIR"
rm -rf "$DEPLOY_DIR"/*
cp -r "$WEBSITE_DIR/dist"/* "$DEPLOY_DIR/"

echo "✅ 部署完成!"
echo "🌐 访问地址: https://loom.basebit.top"

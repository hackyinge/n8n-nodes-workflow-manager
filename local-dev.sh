#!/bin/bash
# ============================================
# n8n 本地开发环境 - 用于测试社区节点
# 适配 Node 20+ (n8n v2.x 要求)
# ============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 配置
N8N_PORT=${N8N_PORT:-5679}
N8N_DATA_DIR="${HOME}/.n8n-dev"
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

# NVM 支持
if [ -f "$HOME/.nvm/nvm.sh" ]; then
    source "$HOME/.nvm/nvm.sh"
fi

# 确保使用 Node 20
ensure_node_20() {
    if command -v nvm &> /dev/null; then
        echo -e "${YELLOW}检测到 nvm，尝试切换到 Node 20...${NC}"
        nvm use 20 || nvm install 20
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 20 ]; then
        echo -e "${RED}❌ n8n v2.x 需要 Node.js v20+，当前: $(node -v)${NC}"
        echo -e "${YELLOW}请升级 Node.js 或使用 nvm use 20${NC}"
        exit 1
    fi
}

echo -e "${BLUE}============================================${NC}"
echo -e "${BLUE}  n8n 本地开发环境 (Node 20+)${NC}"
echo -e "${BLUE}============================================${NC}"

# 函数：安装 n8n
install_n8n() {
    ensure_node_20
    echo -e "${YELLOW}📦 安装 n8n@2.1.4...${NC}"
    npm install -g n8n@2.1.4
    echo -e "${GREEN}✓ n8n 安装完成: $(n8n --version)${NC}"
    mkdir -p "$N8N_DATA_DIR"
}

# 函数：构建社区节点
build_node() {
    echo -e "${YELLOW}🔨 构建社区节点...${NC}"
    cd "$PROJECT_DIR"
    npm install
    npm run build
    echo -e "${GREEN}✓ 构建完成${NC}"
}

# 函数：链接社区节点
link_node() {
    echo -e "${YELLOW}🔗 链接社区节点...${NC}"
    mkdir -p "$N8N_DATA_DIR/nodes/node_modules"
    rm -rf "$N8N_DATA_DIR/nodes/node_modules/n8n-nodes-workflow-manager"
    ln -sf "$PROJECT_DIR" "$N8N_DATA_DIR/nodes/node_modules/n8n-nodes-workflow-manager"
    echo -e "${GREEN}✓ 链接成功: $N8N_DATA_DIR/nodes/node_modules/n8n-nodes-workflow-manager${NC}"
}

# 导出环境变量
export_n8n_vars() {
    export N8N_USER_FOLDER="$N8N_DATA_DIR"
    export N8N_CUSTOM_EXTENSIONS="$N8N_DATA_DIR/nodes"
    export N8N_PORT="$N8N_PORT"
    export N8N_DEFAULT_LOCALE="zh-CN"
    export N8N_SECURE_COOKIE="false"
    export N8N_RUNNERS_ENABLED="false"
}

# 函数：停止 n8n
stop_n8n() {
    echo -e "${YELLOW}🛑 停止 n8n...${NC}"
    PID=$(lsof -t -i :$N8N_PORT 2>/dev/null || true)
    if [ -n "$PID" ]; then
        kill -9 $PID
        echo -e "${GREEN}✓ 已停止端口 $N8N_PORT 上的进程${NC}"
    fi
}

# 函数：启动 n8n
start_n8n() {
    ensure_node_20
    stop_n8n
    export_n8n_vars
    echo -e "${GREEN}🚀 启动 n8n 开发服务器 (http://localhost:$N8N_PORT)...${NC}"
    n8n start
}

# 函数：后台启动 n8n
start_n8n_bg() {
    ensure_node_20
    stop_n8n
    export_n8n_vars
    echo -e "${GREEN}🚀 后台启动 n8n...${NC}"
    nohup n8n start > "$N8N_DATA_DIR/n8n.log" 2>&1 &
    echo $! > "$N8N_DATA_DIR/n8n.pid"
    echo -e "${GREEN}✓ 已启动 (PID: $(cat $N8N_DATA_DIR/n8n.pid))，日志: $N8N_DATA_DIR/n8n.log${NC}"
}

# 主逻辑
case "${1:-help}" in
    install) install_n8n ;;
    build) build_node ;;
    link) link_node ;;
    start) start_n8n ;;
    start-bg) start_n8n_bg ;;
    stop) stop_n8n ;;
    dev) build_node && link_node && start_n8n ;;
    *) echo "用法: $0 {install|build|link|start|start-bg|stop|dev}" ;;
esac

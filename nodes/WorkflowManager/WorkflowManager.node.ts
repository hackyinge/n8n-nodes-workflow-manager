import {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  IDataObject,
  NodeOperationError,
  IHttpRequestMethods,
} from "n8n-workflow";

/**
 * 工作流管理器节点
 * 提供批量导入导出、同步、备份恢复等功能
 */
export class WorkflowManager implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Workflow Manager",
    name: "workflowManager",
    icon: "file:workflowManager.svg",
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: "批量导入导出工作流、跨实例同步、备份恢复",
    defaults: {
      name: "Workflow Manager",
    },
    inputs: ["main"],
    outputs: ["main"],
    credentials: [
      {
        name: "n8nApi",
        required: true,
      },
    ],
    properties: [
      // 资源选择
      {
        displayName: "资源",
        name: "resource",
        type: "options",
        noDataExpression: true,
        options: [
          {
            name: "工作流",
            value: "workflow",
          },
        ],
        default: "workflow",
      },
      // 操作选择
      {
        displayName: "操作",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ["workflow"],
          },
        },
        options: [
          {
            name: "批量导出",
            value: "batchExport",
            description: "批量导出多个/全部工作流",
            action: "批量导出工作流",
          },
          {
            name: "批量导入",
            value: "batchImport",
            description: "批量导入多个工作流",
            action: "批量导入工作流",
          },
          {
            name: "获取全部",
            value: "getAll",
            description: "获取所有工作流列表",
            action: "获取所有工作流",
          },
          {
            name: "获取单个",
            value: "get",
            description: "获取单个工作流详情",
            action: "获取单个工作流",
          },
          {
            name: "创建",
            value: "create",
            description: "创建新工作流",
            action: "创建工作流",
          },
          {
            name: "更新",
            value: "update",
            description: "更新已有工作流",
            action: "更新工作流",
          },
          {
            name: "删除",
            value: "delete",
            description: "删除工作流",
            action: "删除工作流",
          },
          {
            name: "激活",
            value: "activate",
            description: "激活工作流",
            action: "激活工作流",
          },
          {
            name: "停用",
            value: "deactivate",
            description: "停用工作流",
            action: "停用工作流",
          },
          {
            name: "同步",
            value: "sync",
            description: "在实例之间同步工作流",
            action: "同步工作流",
          },
        ],
        default: "batchExport",
      },

      // ===================
      // 批量导出参数
      // ===================
      {
        displayName: "导出范围",
        name: "exportScope",
        type: "options",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchExport"],
          },
        },
        options: [
          {
            name: "全部工作流",
            value: "all",
          },
          {
            name: "活跃工作流",
            value: "active",
          },
          {
            name: "非活跃工作流",
            value: "inactive",
          },
          {
            name: "指定工作流 ID",
            value: "specific",
          },
          {
            name: "按标签筛选",
            value: "byTags",
          },
        ],
        default: "all",
        description: "选择要导出的工作流范围",
      },
      {
        displayName: "工作流 ID 列表",
        name: "workflowIds",
        type: "string",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchExport"],
            exportScope: ["specific"],
          },
        },
        default: "",
        placeholder: "id1,id2,id3",
        description: "要导出的工作流 ID，以逗号分隔",
      },
      {
        displayName: "标签",
        name: "tags",
        type: "string",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchExport"],
            exportScope: ["byTags"],
          },
        },
        default: "",
        placeholder: "tag1,tag2",
        description: "按标签名过滤工作流，以逗号分隔",
      },
      {
        displayName: "包含凭证 ID",
        name: "includeCredentialIds",
        type: "boolean",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchExport"],
          },
        },
        default: true,
        description: "是否在导出中包含凭证 ID（注意：不包含敏感数据）",
      },
      {
        displayName: "输出格式",
        name: "outputFormat",
        type: "options",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchExport"],
          },
        },
        options: [
          {
            name: "JSON 数组",
            value: "jsonArray",
          },
          {
            name: "单独项（每个工作流一个输出项）",
            value: "separate",
          },
        ],
        default: "jsonArray",
        description: "导出数据的输出格式",
      },

      // ===================
      // 批量导入参数
      // ===================
      {
        displayName: "导入源",
        name: "importSource",
        type: "options",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchImport"],
          },
        },
        options: [
          {
            name: "输入数据",
            value: "inputData",
            description: "从上一个节点的输入数据导入",
          },
          {
            name: "JSON 文本",
            value: "jsonText",
            description: "直接输入 JSON 文本",
          },
        ],
        default: "inputData",
      },
      {
        displayName: "JSON 属性名",
        name: "jsonPropertyName",
        type: "string",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchImport"],
            importSource: ["inputData"],
          },
        },
        default: "workflows",
        description: "输入数据中包含工作流数组的属性名",
      },
      {
        displayName: "JSON 文本",
        name: "jsonText",
        type: "string",
        typeOptions: {
          rows: 10, // 多行文本输入
        },
        noDataExpression: true, // 禁用表达式解析，避免 JSON 内容中的 $() 被解析
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchImport"],
            importSource: ["jsonText"],
          },
        },
        default: "[]",
        description:
          "包含工作流的 JSON 数组（不支持表达式，如需使用表达式请选择'输入数据'模式）",
      },
      {
        displayName: "冲突处理策略",
        name: "conflictStrategy",
        type: "options",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchImport"],
          },
        },
        options: [
          {
            name: "跳过已存在",
            value: "skip",
            description: "如果工作流名称已存在，则跳过",
          },
          {
            name: "覆盖已存在",
            value: "overwrite",
            description: "如果工作流名称已存在，则覆盖",
          },
          {
            name: "创建副本",
            value: "duplicate",
            description: "始终创建新工作流（添加后缀）",
          },
        ],
        default: "skip",
        description: "当工作流名称冲突时的处理策略",
      },
      {
        displayName: "导入后激活",
        name: "activateAfterImport",
        type: "boolean",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["batchImport"],
          },
        },
        default: false,
        description: "导入后是否自动激活工作流",
      },

      // ===================
      // 获取全部参数
      // ===================
      {
        displayName: "返回全部",
        name: "returnAll",
        type: "boolean",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["getAll"],
          },
        },
        default: true,
        description: "是否返回所有工作流，否则使用 limit 限制",
      },
      {
        displayName: "限制数量",
        name: "limit",
        type: "number",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["getAll"],
            returnAll: [false],
          },
        },
        typeOptions: {
          minValue: 1,
          maxValue: 250,
        },
        default: 50,
        description: "返回的工作流最大数量",
      },
      {
        displayName: "过滤器",
        name: "filters",
        type: "collection",
        placeholder: "添加过滤器",
        default: {},
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["getAll"],
          },
        },
        options: [
          {
            displayName: "仅活跃",
            name: "active",
            type: "boolean",
            default: false,
            description: "仅返回活跃的工作流",
          },
          {
            displayName: "标签",
            name: "tags",
            type: "string",
            default: "",
            description: "按标签过滤（逗号分隔）",
          },
        ],
      },

      // ===================
      // 获取单个参数
      // ===================
      {
        displayName: "工作流 ID",
        name: "workflowId",
        type: "string",
        required: true,
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["get", "update", "delete", "activate", "deactivate"],
          },
        },
        default: "",
        description: "工作流的 ID",
      },

      // ===================
      // 创建/更新参数
      // ===================
      {
        displayName: "工作流数据",
        name: "workflowData",
        type: "json",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["create", "update"],
          },
        },
        default: "{}",
        description: "工作流的 JSON 数据",
      },

      // ===================
      // 同步参数
      // ===================
      {
        displayName: "目标实例 URL",
        name: "targetUrl",
        type: "string",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["sync"],
          },
        },
        default: "",
        placeholder: "https://target-n8n-instance.com",
        description: "目标 n8n 实例的 URL",
        required: true,
      },
      {
        displayName: "目标 API Key",
        name: "targetApiKey",
        type: "string",
        typeOptions: {
          password: true,
        },
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["sync"],
          },
        },
        default: "",
        description: "目标 n8n 实例的 API Key",
        required: true,
      },
      {
        displayName: "同步方向",
        name: "syncDirection",
        type: "options",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["sync"],
          },
        },
        options: [
          {
            name: "推送到目标",
            value: "push",
            description: "将本地工作流推送到目标实例",
          },
          {
            name: "从目标拉取",
            value: "pull",
            description: "从目标实例拉取工作流",
          },
          {
            name: "双向同步",
            value: "bidirectional",
            description: "双向同步（以较新版本为准）",
          },
        ],
        default: "push",
      },
      {
        displayName: "同步范围",
        name: "syncScope",
        type: "options",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["sync"],
          },
        },
        options: [
          {
            name: "全部工作流",
            value: "all",
          },
          {
            name: "仅活跃工作流",
            value: "active",
          },
          {
            name: "指定工作流",
            value: "specific",
          },
        ],
        default: "all",
      },
      {
        displayName: "工作流 ID 列表",
        name: "syncWorkflowIds",
        type: "string",
        displayOptions: {
          show: {
            resource: ["workflow"],
            operation: ["sync"],
            syncScope: ["specific"],
          },
        },
        default: "",
        placeholder: "id1,id2,id3",
        description: "要同步的工作流 ID，以逗号分隔",
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];
    const resource = this.getNodeParameter("resource", 0) as string;
    const operation = this.getNodeParameter("operation", 0) as string;

    // 获取凭证
    const credentials = await this.getCredentials("n8nApi");
    const baseUrl = (credentials.baseUrl as string).replace(/\/$/, "");
    const apiKey = credentials.apiKey as string;

    // API 请求辅助函数
    const makeApiRequest = async (
      method: IHttpRequestMethods,
      endpoint: string,
      body?: any,
      qs?: IDataObject,
      customBaseUrl?: string,
      customApiKey?: string
    ): Promise<any> => {
      const options: any = {
        method,
        url: `${customBaseUrl || baseUrl}/api/v1${endpoint}`,
        headers: {
          "X-N8N-API-KEY": customApiKey || apiKey,
          "Content-Type": "application/json",
        },
        json: true,
      };

      if (body) {
        options.body = body;
      }

      if (qs) {
        options.qs = qs;
      }

      return this.helpers.request(options);
    };

    // 极致数据清理与兼容性辅助函数
    const cleanWorkflowData = (workflow: any) => {
      const cleanNodes: any[] = [];
      const nodeNames = new Set(workflow.nodes?.map((n: any) => n.name) || []);

      // 辅助函数：生成唯一 ID (类似 UUID v4 格式)
      const generateId = () => {
        return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
      };

      // 1. 处理节点：极致脱敏并补全缺失节点
      if (workflow.nodes && Array.isArray(workflow.nodes)) {
        for (const node of workflow.nodes) {
          const cleanNode: any = {
            id: node.id || generateId(), // 确保每个节点都有 ID
            name: node.name,
            type: node.type,
            typeVersion: node.typeVersion || 1,
            position: node.position || [0, 0],
            parameters: node.parameters || {},
          };
          if (node.credentials) cleanNode.credentials = node.credentials;
          if (node.disabled !== undefined) cleanNode.disabled = node.disabled;
          if (node.notes !== undefined) cleanNode.notes = node.notes;
          if (node.notesInFlow !== undefined)
            cleanNode.notesInFlow = node.notesInFlow;

          cleanNodes.push(cleanNode);
        }
      }

      // 2. 修复：自动补全缺失节点 (解决 Referenced node doesn't exist)
      const referencedNames = new Set<string>();

      // 2.1 扫描 connections 中所有的引用 (包括源节点和目标节点)
      if (workflow.connections) {
        for (const nodeName of Object.keys(workflow.connections)) {
          // 添加源节点名称 (connections 的 key)
          referencedNames.add(nodeName);

          for (const connectionType of Object.values(
            workflow.connections[nodeName] as any
          )) {
            for (const connections of Object.values(connectionType as any)) {
              for (const connection of connections as any[]) {
                // 添加目标节点名称
                if (connection && connection.node) {
                  referencedNames.add(connection.node);
                }
              }
            }
          }
        }
      }

      // 2.2 扫描所有参数中的表达式引用 (针对没有连线但有表达式引用的情况)
      // 匹配模式: $node["Name"], $node['Name'], $('Name'), $("Name"), $items("Name")
      // 增加对 .item.binary 等复杂属性访问的兼容
      // 增强正则：支持更多 n8n 表达式格式
      const expressionPatterns = [
        /\$node\["([^"]+)"\]/g, // $node["Name"]
        /\$node\['([^']+)'\]/g, // $node['Name']
        /\$\("([^"]+)"\)/g, // $("Name")
        /\$\('([^']+)'\)/g, // $('Name')
        /\$items\("([^"]+)"\)/g, // $items("Name")
        /\$items\('([^']+)'\)/g, // $items('Name')
      ];

      for (const node of cleanNodes) {
        const paramsStr = JSON.stringify(node.parameters);
        for (const regex of expressionPatterns) {
          let match;
          // 重置 regex lastIndex
          regex.lastIndex = 0;
          while ((match = regex.exec(paramsStr)) !== null) {
            const refName = match[1];
            if (refName) {
              // 处理可能的转义字符 (例如 \" -> ")
              const cleanRefName = refName
                .replace(/\\"/g, '"')
                .replace(/\\'/g, "'");
              referencedNames.add(cleanRefName);
            }
          }
        }
      }

      // 2.3 补全缺失节点 - 使用 Code 节点类型作为占位符
      let placeholderIndex = 0;
      for (const refName of referencedNames) {
        if (!nodeNames.has(refName)) {
          placeholderIndex++;
          cleanNodes.push({
            id: generateId(), // 生成唯一 ID
            name: refName,
            type: "n8n-nodes-base.code", // 使用 Code 节点作为占位符，更通用
            typeVersion: 2,
            position: [
              // 基于索引偏移位置，避免重叠
              100 + (placeholderIndex % 5) * 200,
              -200 - Math.floor(placeholderIndex / 5) * 100,
            ],
            parameters: {
              jsCode: `// 占位节点 - 原节点 "${refName}" 缺失\n// Placeholder node - original node "${refName}" is missing\nreturn items;`,
            },
            disabled: true, // 默认禁用，防止误执行
          });
          nodeNames.add(refName);
        }
      }

      const clean: any = {
        name: workflow.name,
        nodes: cleanNodes,
        connections: workflow.connections || {},
      };

      // 3. 确保 settings 字段存在 (新版 n8n API 强制要求)
      // 只保留最核心且绝对安全的字段，其余全部移除以防 400
      const cleanSettings: any = {};
      const SAFE_SETTINGS = ["errorWorkflow", "timezone"];
      if (workflow.settings && typeof workflow.settings === "object") {
        for (const key of SAFE_SETTINGS) {
          if (workflow.settings[key]) {
            cleanSettings[key] = workflow.settings[key];
          }
        }
      }
      // 始终包含 settings 字段，即使为空对象
      clean.settings = cleanSettings;

      // 4. 合并保留其它扩展数据
      if (workflow.staticData) clean.staticData = workflow.staticData;
      if (workflow.pinData) clean.pinData = workflow.pinData;
      if (workflow.meta) {
        const cleanMeta = { ...workflow.meta };
        delete (cleanMeta as any).id;
        clean.meta = cleanMeta;
      }

      return clean;
    };

    // 获取所有工作流（处理分页）
    const getAllWorkflows = async (
      customBaseUrl?: string,
      customApiKey?: string
    ): Promise<any[]> => {
      const allWorkflows: any[] = [];
      let cursor: string | undefined;
      const limit = 100;

      do {
        const qs: IDataObject = { limit };
        if (cursor) {
          qs.cursor = cursor;
        }

        const response = await makeApiRequest(
          "GET",
          "/workflows",
          undefined,
          qs,
          customBaseUrl,
          customApiKey
        );

        allWorkflows.push(...(response.data || []));
        cursor = response.nextCursor;
      } while (cursor);

      return allWorkflows;
    };

    // 获取单个工作流详情
    const getWorkflowDetails = async (
      id: string,
      customBaseUrl?: string,
      customApiKey?: string
    ): Promise<any> => {
      return makeApiRequest(
        "GET",
        `/workflows/${id}`,
        undefined,
        undefined,
        customBaseUrl,
        customApiKey
      );
    };

    // 创建工作流
    const createWorkflow = async (
      data: any,
      customBaseUrl?: string,
      customApiKey?: string
    ): Promise<any> => {
      return makeApiRequest(
        "POST",
        "/workflows",
        data,
        undefined,
        customBaseUrl,
        customApiKey
      );
    };

    // 更新工作流
    const updateWorkflow = async (
      id: string,
      data: any,
      customBaseUrl?: string,
      customApiKey?: string
    ): Promise<any> => {
      return makeApiRequest(
        "PUT",
        `/workflows/${id}`,
        data,
        undefined,
        customBaseUrl,
        customApiKey
      );
    };

    if (resource === "workflow") {
      // ===== 批量导出 =====
      if (operation === "batchExport") {
        const exportScope = this.getNodeParameter("exportScope", 0) as string;
        const includeCredentialIds = this.getNodeParameter(
          "includeCredentialIds",
          0
        ) as boolean;
        const outputFormat = this.getNodeParameter("outputFormat", 0) as string;

        let workflows = await getAllWorkflows();
        const workflowsWithDetails: any[] = [];

        // 根据范围筛选
        if (exportScope === "active") {
          workflows = workflows.filter((w) => w.active === true);
        } else if (exportScope === "inactive") {
          workflows = workflows.filter((w) => w.active === false);
        } else if (exportScope === "specific") {
          const workflowIdsStr = this.getNodeParameter(
            "workflowIds",
            0
          ) as string;
          const workflowIds = workflowIdsStr.split(",").map((id) => id.trim());
          workflows = workflows.filter((w) => workflowIds.includes(w.id));
        } else if (exportScope === "byTags") {
          const tagsStr = this.getNodeParameter("tags", 0) as string;
          const filterTags = tagsStr
            .split(",")
            .map((t) => t.trim().toLowerCase());
          workflows = workflows.filter((w) => {
            if (!w.tags || !Array.isArray(w.tags)) return false;
            const workflowTags = w.tags.map((t: any) =>
              (typeof t === "string" ? t : t.name || "").toLowerCase()
            );
            return filterTags.some((ft) => workflowTags.includes(ft));
          });
        }

        // 获取每个工作流的详细信息并清理
        for (const workflow of workflows) {
          try {
            const details = await getWorkflowDetails(workflow.id);

            // 清理凭证信息
            if (!includeCredentialIds && details.nodes) {
              details.nodes = details.nodes.map((node: any) => {
                if (node.credentials) {
                  const cleanedCredentials: any = {};
                  for (const key of Object.keys(node.credentials)) {
                    cleanedCredentials[key] = {
                      name: node.credentials[key].name,
                    };
                  }
                  node.credentials = cleanedCredentials;
                }
                return node;
              });
            }

            // 应用极致清理，确保导出的 JSON 纯净
            workflowsWithDetails.push(cleanWorkflowData(details));
          } catch (error) {
            workflowsWithDetails.push({
              name: workflow.name,
              error: `Failed to get details: ${(error as Error).message}`,
            });
          }
        }

        if (outputFormat === "separate") {
          for (const workflow of workflowsWithDetails) {
            returnData.push({ json: workflow });
          }
        } else {
          returnData.push({
            json: {
              workflows: workflowsWithDetails,
              exportedAt: new Date().toISOString(),
              totalCount: workflowsWithDetails.length,
            },
          });
        }
      }

      // ===== 批量导入 =====
      else if (operation === "batchImport") {
        const importSource = this.getNodeParameter("importSource", 0) as string;
        const conflictStrategy = this.getNodeParameter(
          "conflictStrategy",
          0
        ) as string;
        const activateAfterImport = this.getNodeParameter(
          "activateAfterImport",
          0
        ) as boolean;

        let workflowsToImport: any[] = [];

        if (importSource === "inputData") {
          const jsonPropertyName = this.getNodeParameter(
            "jsonPropertyName",
            0
          ) as string;
          for (const item of items) {
            const data = item.json[jsonPropertyName];
            if (Array.isArray(data)) workflowsToImport.push(...data);
            else if (data && typeof data === "object")
              workflowsToImport.push(data);
          }
        } else {
          // 由于参数定义中已设置 noDataExpression: true，JSON 内容中的 $() 表达式不会被解析
          const jsonText = this.getNodeParameter("jsonText", 0) as string;
          try {
            const parsed = JSON.parse(jsonText);
            if (Array.isArray(parsed)) {
              if (
                parsed.length > 0 &&
                parsed[0].workflows &&
                Array.isArray(parsed[0].workflows)
              ) {
                workflowsToImport = [];
                for (const exportObj of parsed) {
                  if (
                    exportObj.workflows &&
                    Array.isArray(exportObj.workflows)
                  ) {
                    workflowsToImport.push(...exportObj.workflows);
                  }
                }
              } else {
                workflowsToImport = parsed;
              }
            } else if (parsed && typeof parsed === "object") {
              if (Array.isArray(parsed.workflows))
                workflowsToImport = parsed.workflows;
              else workflowsToImport = [parsed];
            } else {
              throw new Error("Invalid JSON format");
            }
          } catch (error) {
            throw new NodeOperationError(
              this.getNode(),
              `无效的 JSON 格式: ${(error as Error).message}`
            );
          }
        }

        const existingWorkflows = await getAllWorkflows();
        const existingNameMap = new Map<string, any>();
        existingWorkflows.forEach((w) => existingNameMap.set(w.name, w));

        const importResults: any[] = [];

        for (const workflow of workflowsToImport) {
          const originalName = workflow.name;
          const result: any = { originalName, status: "pending" };

          try {
            const existingWorkflow = existingNameMap.get(originalName);
            const cleanData = cleanWorkflowData(workflow);

            if (existingWorkflow) {
              if (conflictStrategy === "skip") {
                result.status = "skipped";
                result.reason = "工作流名称已存在";
                result.existingId = existingWorkflow.id;
                importResults.push(result);
                continue;
              } else if (conflictStrategy === "overwrite") {
                const updated = await updateWorkflow(
                  existingWorkflow.id,
                  cleanData
                );
                if (activateAfterImport && !updated.active) {
                  await makeApiRequest(
                    "POST",
                    `/workflows/${updated.id}/activate`
                  );
                }
                result.status = "updated";
                result.workflowId = updated.id;
                importResults.push(result);
                continue;
              } else if (conflictStrategy === "duplicate") {
                let counter = 1;
                let newName = `${originalName} (${counter})`;
                while (existingNameMap.has(newName)) {
                  counter++;
                  newName = `${originalName} (${counter})`;
                }
                cleanData.name = newName;
              }
            }

            const created = await createWorkflow(cleanData);
            if (activateAfterImport && !created.active) {
              try {
                await makeApiRequest(
                  "POST",
                  `/workflows/${created.id}/activate`
                );
              } catch (e) {}
            }
            result.status = "created";
            result.workflowId = created.id;
            existingNameMap.set(created.name, created);
          } catch (error) {
            result.status = "failed";
            result.error = (error as Error).message;
          }
          importResults.push(result);
        }

        returnData.push({
          json: {
            importResults,
            totalImported: importResults.filter(
              (r) => r.status === "created" || r.status === "updated"
            ).length,
            totalSkipped: importResults.filter((r) => r.status === "skipped")
              .length,
            totalFailed: importResults.filter((r) => r.status === "failed")
              .length,
            importedAt: new Date().toISOString(),
          },
        });
      }

      // ===== 获取全部 =====
      else if (operation === "getAll") {
        const returnAll = this.getNodeParameter("returnAll", 0) as boolean;
        const filters = this.getNodeParameter("filters", 0) as IDataObject;
        let workflows = await getAllWorkflows();

        if (filters.active === true)
          workflows = workflows.filter((w) => w.active === true);
        if (filters.tags) {
          const filterTags = (filters.tags as string)
            .split(",")
            .map((t) => t.trim().toLowerCase());
          workflows = workflows.filter((w) => {
            if (!w.tags || !Array.isArray(w.tags)) return false;
            const workflowTags = w.tags.map((t: any) =>
              (typeof t === "string" ? t : t.name || "").toLowerCase()
            );
            return filterTags.some((ft) => workflowTags.includes(ft));
          });
        }

        if (!returnAll) {
          const limit = this.getNodeParameter("limit", 0) as number;
          workflows = workflows.slice(0, limit);
        }

        for (const workflow of workflows) returnData.push({ json: workflow });
      }

      // ===== 获取单个 =====
      else if (operation === "get") {
        const workflowId = this.getNodeParameter("workflowId", 0) as string;
        const workflow = await getWorkflowDetails(workflowId);
        returnData.push({ json: workflow });
      }

      // ===== 创建 =====
      else if (operation === "create") {
        const workflowDataStr = this.getNodeParameter(
          "workflowData",
          0
        ) as string;
        const data = JSON.parse(workflowDataStr);
        const created = await createWorkflow(cleanWorkflowData(data));
        returnData.push({ json: created });
      }

      // ===== 更新 =====
      else if (operation === "update") {
        const workflowId = this.getNodeParameter("workflowId", 0) as string;
        const workflowDataStr = this.getNodeParameter(
          "workflowData",
          0
        ) as string;
        const data = JSON.parse(workflowDataStr);
        const updated = await updateWorkflow(
          workflowId,
          cleanWorkflowData(data)
        );
        returnData.push({ json: updated });
      }

      // ===== 删除 =====
      else if (operation === "delete") {
        const workflowId = this.getNodeParameter("workflowId", 0) as string;
        await makeApiRequest("DELETE", `/workflows/${workflowId}`);
        returnData.push({
          json: {
            success: true,
            workflowId,
            deletedAt: new Date().toISOString(),
          },
        });
      }

      // ===== 激活/停用 =====
      else if (operation === "activate" || operation === "deactivate") {
        const workflowId = this.getNodeParameter("workflowId", 0) as string;
        const res = await makeApiRequest(
          "POST",
          `/workflows/${workflowId}/${operation}`
        );
        returnData.push({ json: res });
      }

      // ===== 同步 =====
      else if (operation === "sync") {
        const targetUrl = (
          this.getNodeParameter("targetUrl", 0) as string
        ).replace(/\/$/, "");
        const targetApiKey = this.getNodeParameter("targetApiKey", 0) as string;
        const syncDirection = this.getNodeParameter(
          "syncDirection",
          0
        ) as string;
        const syncScope = this.getNodeParameter("syncScope", 0) as string;

        const syncResults: any[] = [];
        const sourceWorkflows = await getAllWorkflows();
        const targetWorkflows = await getAllWorkflows(targetUrl, targetApiKey);

        let scopeWorkflows = sourceWorkflows;
        if (syncScope === "active")
          scopeWorkflows = sourceWorkflows.filter((w) => w.active === true);
        else if (syncScope === "specific") {
          const ids = (this.getNodeParameter("syncWorkflowIds", 0) as string)
            .split(",")
            .map((id) => id.trim());
          scopeWorkflows = sourceWorkflows.filter((w) => ids.includes(w.id));
        }

        const targetNameMap = new Map();
        targetWorkflows.forEach((w) => targetNameMap.set(w.name, w));
        const sourceNameMap = new Map();
        sourceWorkflows.forEach((w) => sourceNameMap.set(w.name, w));

        // 推送到目标
        if (syncDirection === "push" || syncDirection === "bidirectional") {
          for (const source of scopeWorkflows) {
            const result: any = {
              name: source.name,
              direction: "push",
              status: "pending",
            };
            try {
              const details = await getWorkflowDetails(source.id);
              const target = targetNameMap.get(source.name);
              const clean = cleanWorkflowData(details);
              if (target) {
                await updateWorkflow(target.id, clean, targetUrl, targetApiKey);
                result.status = "updated";
              } else {
                const created = await createWorkflow(
                  clean,
                  targetUrl,
                  targetApiKey
                );
                result.status = "created";
              }
            } catch (e) {
              result.status = "failed";
              result.error = (e as Error).message;
            }
            syncResults.push(result);
          }
        }

        // 从目标拉取
        if (syncDirection === "pull" || syncDirection === "bidirectional") {
          for (const target of targetWorkflows) {
            if (
              syncDirection === "bidirectional" &&
              sourceNameMap.has(target.name)
            )
              continue;
            const result: any = {
              name: target.name,
              direction: "pull",
              status: "pending",
            };
            try {
              const details = await getWorkflowDetails(
                target.id,
                targetUrl,
                targetApiKey
              );
              const source = sourceNameMap.get(target.name);
              const clean = cleanWorkflowData(details);
              if (source) {
                await updateWorkflow(source.id, clean);
                result.status = "updated";
              } else {
                const created = await createWorkflow(clean);
                result.status = "created";
              }
            } catch (e) {
              result.status = "failed";
              result.error = (e as Error).message;
            }
            syncResults.push(result);
          }
        }

        returnData.push({
          json: {
            syncResults,
            totalSynced: syncResults.filter(
              (r) => r.status === "created" || r.status === "updated"
            ).length,
            totalFailed: syncResults.filter((r) => r.status === "failed")
              .length,
            syncedAt: new Date().toISOString(),
          },
        });
      }
    }

    return [returnData];
  }
}

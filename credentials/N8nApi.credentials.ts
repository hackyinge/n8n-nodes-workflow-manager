import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

/**
 * n8n API 凭证
 * 用于连接 n8n 实例的 REST API
 */
export class N8nApi implements ICredentialType {
	name = 'n8nApi';
	displayName = 'n8n API';
	documentationUrl = 'https://docs.n8n.io/api/';
	properties: INodeProperties[] = [
		{
			displayName: 'n8n 实例 URL',
			name: 'baseUrl',
			type: 'string',
			default: 'http://localhost:5678',
			placeholder: 'https://your-n8n-instance.com',
			description: 'n8n 实例的基础 URL（不包含 /api/v1）',
			required: true,
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			description: '从 n8n 设置中生成的 API Key',
			required: true,
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-N8N-API-KEY': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/api/v1/workflows?limit=1',
			method: 'GET',
		},
	};
}

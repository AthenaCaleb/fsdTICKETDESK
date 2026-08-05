import swaggerJsdoc from 'swagger-jsdoc';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'TicketDesk API',
      version: '1.0.0',
      description:
        'Internal support ticket / issue management system. Three roles (Admin, Agent, Requester), ' +
        'an enforced workflow state machine, real-time chat, attachments, and in-app notifications.',
    },
    servers: [{ url: '/api', description: 'API root (mounted under /api)' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ApiSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            details: { type: 'object', nullable: true },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['Admin', 'Agent', 'Requester'] },
          },
        },
        Ticket: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            status: {
              type: 'string',
              enum: ['Open', 'Assigned', 'InProgress', 'Resolved', 'Closed', 'Reopened'],
            },
            priority: { type: 'string', enum: ['Low', 'Medium', 'High'] },
            category: { type: 'string' },
            createdBy: { type: 'string' },
            assignedTo: { type: 'string', nullable: true },
            attachments: { type: 'array', items: { type: 'object' } },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [path.join(__dirname, '../routes/*.js')],
};

export default swaggerJsdoc(options);

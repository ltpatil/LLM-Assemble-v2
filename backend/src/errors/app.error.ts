export interface AppError extends Error {
    statusCode: number;
}

export class BadRequestError implements AppError {
    statusCode = 400;
    name = 'Bad Request';
    message: string;
    constructor(message: string) {
        this.message = message;
    }
}

export class UnauthorizedError implements AppError {
    statusCode = 401;
    name = 'Unauthorized';
    message: string;
    constructor(message: string) {
        this.message = message;
    }
}

export class NotFoundError implements AppError {
    statusCode = 404;
    name = 'Not Found';
    message: string;
    constructor(message: string) {
        this.message = message;
    }
}

export class ServiceUnavailableError implements AppError {
    statusCode = 503;
    name = 'Service Unavailable';
    message: string;
    constructor(message: string) {
        this.message = message;
    }
}

export class InternalServerError implements AppError {
    statusCode = 500;
    name = 'Internal Server Error';
    message: string;
    constructor(message: string) {
        this.message = message;
    }
}

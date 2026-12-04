
export interface ApiEndpoint {
    path: string;
    action: string;
    description: string;
}

export interface ApiEndpoints {
    [key: string]: ApiEndpoint;
}

export interface ApiResult {
    success: boolean;
    status: number;
    message: string;
    data: any;
}

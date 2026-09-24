/**
 * Утилиты для работы с API
 */

import { API_BASE_URL } from './apiBaseUrl';

export interface ApiError {
  detail: string;
  type?: string;
}

export class AuthRequiredError extends Error {
  constructor(message: string = 'Not authenticated') {
    super(message);
    this.name = 'AuthRequiredError';
  }
}

const AUTH_REQUIRED_EVENT = 'astro:auth_required';

export interface ApiOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: ApiOptions = {},
    retryCount: number = 0
  ): Promise<T> {
    // Обработка query параметров из options.params
    let finalEndpoint = endpoint;
    if (options.params) {
      const searchParams = new URLSearchParams();
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        finalEndpoint += (finalEndpoint.includes('?') ? '&' : '?') + queryString;
      }
    }

    const url = `${this.baseUrl}${finalEndpoint}`;
    const maxRetries = 5; // Увеличиваем количество попыток
    const baseDelay = 1000; // 1 секунда базовая задержка
    const method = (options.method || 'GET').toUpperCase();
    const isGenerateBatch = endpoint.includes('/generate-batch');
    // generate-batch — тяжелый НЕ идемпотентный POST: ретраи создают дубли и “рекурсию” в логах.
    const allowRetries = !(isGenerateBatch && method === 'POST');
    
    const defaultHeaders: HeadersInit = {
      'Content-Type': 'application/json',
    };

    // Добавляем токен авторизации, если он есть
    // Публичные эндпоинты не требуют токена
    const publicEndpoints = ['/auth/login', '/auth/register', '/auth/send-sms', '/auth/verify-sms', '/auth/set-password', '/auth/refresh'];
    const isPublicEndpoint = publicEndpoints.some(publicPath => endpoint.includes(publicPath));
    
    // ВСЕГДА получаем токен из localStorage для каждого запроса
    const token = localStorage.getItem('auth_token');
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    } else if (!isPublicEndpoint) {
      // Если нет токена для НЕ публичного эндпоинта — считаем, что требуется авторизация.
      // Важно: не спамим console.error, а корректно триггерим глобальный logout/redirect.
      try {
        window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT, { detail: { endpoint } }));
      } catch {
        // no-op
      }
      throw new AuthRequiredError('Not authenticated');
    }

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      // Логируем запрос для отладки
      if (endpoint.includes('/situations')) {
        const token = localStorage.getItem('auth_token');
        console.log('[API] Request:', {
          method: options.method || 'GET',
          url,
          hasToken: !!token,
          tokenPreview: token ? `${token.substring(0, 20)}...` : 'none',
          headers: {
            'Content-Type': defaultHeaders['Content-Type'],
            'Authorization': defaultHeaders['Authorization'] ? 'Bearer ***' : 'none'
          },
          body: options.body ? JSON.parse(options.body as string) : undefined
        });
      }

      // ТОЛЬКО для /generate-batch создаем автоматический таймаут
      // Для остальных запросов - полагаемся на встроенный timeout браузера
      let timeoutId: NodeJS.Timeout | undefined;
      if (!config.signal && endpoint.includes('/generate-batch')) {
        const controller = new AbortController();
        const timeoutMs = 30 * 60 * 1000; // 30 минут для генерации
        timeoutId = setTimeout(() => {
          console.log(`[API] ⏱️ Таймаут ${timeoutMs/1000}с для ${endpoint}`);
          controller.abort();
        }, timeoutMs);
        config.signal = controller.signal;
        console.log('[API] 🕐 Создан extended timeout для generate-batch');
      }
      
      const response = await fetch(url, {
        ...config,
        // Не используем кэш для API запросов
        cache: 'no-store',
        // Keep-alive для поддержания соединения
        keepalive: false,
      });
      
      if (timeoutId) clearTimeout(timeoutId);

      if (!response.ok) {
        // 503: retry only for transient outages (proxy/backend restart), not config errors
        if (response.status === 503 && retryCount < maxRetries && allowRetries && method === 'GET') {
          const noRetry = response.headers.get('X-Retry') === 'false';
          let detailSaysNoRetry = false;
          if (!noRetry) {
            try {
              const peek = await response.clone().json();
              const detail = typeof peek.detail === 'string' ? peek.detail : '';
              detailSaysNoRetry =
                detail.includes('Test Runner') ||
                detail.includes('TEST_RUNNER') ||
                peek.retry === false;
            } catch {
              // ignore parse errors
            }
          }
          if (!noRetry && !detailSaysNoRetry) {
            const retryAfter = response.headers.get('Retry-After');
            const retryDelay = retryAfter ? parseInt(retryAfter) * 1000 : baseDelay * Math.pow(2, retryCount);

            console.log(`[API] ⚠️ Backend перезапускается (503), повтор через ${retryDelay}ms (attempt ${retryCount + 1}/${maxRetries})...`);

            await new Promise(resolve => setTimeout(resolve, retryDelay));

            return this.request<T>(endpoint, options, retryCount + 1);
          }
        }
        
        // Логируем ошибку для отладки
        const currentToken = localStorage.getItem('auth_token');
        console.error(`[API] ❌ Request failed: ${response.status} ${response.statusText}`, {
          endpoint,
          url,
          hasToken: !!currentToken,
          tokenPreview: currentToken ? `${currentToken.substring(0, 30)}...` : 'none',
          authorizationHeader: defaultHeaders['Authorization'] ? 'Bearer ***' : 'none'
        });

        // Если ошибка 401 или 403 (неавторизован/запрещено)
        if ((response.status === 401 || response.status === 403) && !isPublicEndpoint) {
          // Получаем детали ошибки от сервера
          let errorDetail = '';
          try {
            const errorData = await response.clone().json();
            errorDetail = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail);
            console.error(`[API] Server error detail:`, errorDetail);
          } catch {
            errorDetail = response.statusText;
          }
          
          const normalized = (errorDetail || '').toLowerCase();
          const isAuthProblem =
            normalized.includes('not authenticated') ||
            normalized.includes('could not validate credentials') ||
            response.status === 401;

          if (isAuthProblem) {
            try {
              window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT, { detail: { endpoint, status: response.status } }));
            } catch {
              // no-op
            }
            throw new AuthRequiredError(errorDetail || 'Not authenticated');
          }

          // Иначе это может быть проблема прав/доступа — пробрасываем как обычную ошибку
          throw new Error(errorDetail || `HTTP ${response.status}: ${response.statusText}`);
        }
        
        let errorData: ApiError;
        try {
          errorData = await response.json();
          if (endpoint.includes('/situations')) {
            console.error('[API] Error details:', errorData);
          }
        } catch {
          errorData = {
            detail: `HTTP ${response.status}: ${response.statusText}`,
          };
        }
        
        // Если detail - это строка, используем её, иначе преобразуем объект в строку
        const errorMessage = typeof errorData.detail === 'string' 
          ? errorData.detail 
          : JSON.stringify(errorData.detail);
        
        throw new Error(errorMessage || `HTTP ${response.status}`);
      }

      // Если ответ пустой, возвращаем пустой объект
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {} as T;
      }

      return await response.json();
    } catch (error) {
      // Обрабатываем ошибки сети (бэкенд недоступен) с автоматическим retry
      // ВАЖНО: Сначала проверяем, был ли запрос отменен пользователем
      const isAborted = 
        (error instanceof Error && error.name === 'AbortError') ||
        (error instanceof DOMException && error.name === 'AbortError');
      
      if (isAborted) {
        console.log('[API] 🛑 Запрос отменен пользователем - пропускаем retry');
        throw error;
      }
      
      const isNetworkError = 
        (error instanceof TypeError && 
         (error.message.includes('Failed to fetch') || 
          error.message.includes('NetworkError') ||
          error.message.includes('ERR_CONNECTION_REFUSED') ||
          error.message.includes('ERR_CONNECTION_RESET') ||
          error.message.includes('ERR_NETWORK_CHANGED')));
      
      // Если это ошибка сети и мы еще не превысили лимит попыток
      if (isNetworkError && retryCount < maxRetries && allowRetries && method === 'GET') {
        // Проверяем, не был ли signal отменен во время ожидания
        if (config.signal && (config.signal as AbortSignal).aborted) {
          console.log('[API] 🛑 Signal был отменен во время retry - прерываем');
          throw error;
        }
        
        // Экспоненциальная задержка: 1s, 2s, 4s, 8s, 16s
        const delay = baseDelay * Math.pow(2, retryCount);
        console.log(`[API] ⚠️ Network error (backend may be restarting), retrying in ${delay}ms (attempt ${retryCount + 1}/${maxRetries})...`);
        
        // Ждем перед повторной попыткой
        await new Promise(resolve => setTimeout(resolve, delay));
        
        // Повторяем запрос
        return this.request<T>(endpoint, options, retryCount + 1);
      }
      
      // Если это ошибка сети, но мы превысили лимит попыток (или ретраи выключены)
      if (isNetworkError) {
        if (!allowRetries) {
          console.error('[API] ❌ Network error (retries disabled for this endpoint)');
          throw new Error('Потеряно соединение с сервером во время запуска генерации. Похоже, генерация могла продолжиться на сервере — проверьте логи/БД и попробуйте позже без повторных кликов.');
        }
        console.error(`[API] ❌ Network error after ${maxRetries} attempts`);
        throw new Error('Сервер временно недоступен. Пожалуйста, попробуйте еще раз через несколько секунд.');
      }
      
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Неизвестная ошибка при запросе к API');
    }
  }

  async get<T>(endpoint: string, options?: ApiOptions): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  async post<T>(endpoint: string, data?: unknown, customOptions?: ApiOptions): Promise<T> {
    // Логируем данные для отладки
    if (endpoint.includes('/situations')) {
      console.log('[API] POST data:', data);
    }
    
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...customOptions,
    });
  }

  async put<T>(endpoint: string, data?: unknown, options?: ApiOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });
  }

  async patch<T>(endpoint: string, data?: unknown, options?: ApiOptions): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });
  }

  async delete<T>(endpoint: string, options?: ApiOptions): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  async upload<T>(endpoint: string, formData: FormData, options?: ApiOptions): Promise<T> {
    let finalEndpoint = endpoint;
    if (options?.params) {
      const searchParams = new URLSearchParams();
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        finalEndpoint += (finalEndpoint.includes('?') ? '&' : '?') + queryString;
      }
    }

    const url = `${this.baseUrl}${finalEndpoint}`;
    const token = localStorage.getItem('auth_token');
    if (!token) {
      try {
        window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT, { detail: { endpoint } }));
      } catch {
        // no-op
      }
      throw new AuthRequiredError('Not authenticated');
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options?.headers ?? {}),
      },
      body: formData,
      cache: 'no-store',
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errorData = (await response.json()) as ApiError;
        if (typeof errorData.detail === 'string') {
          errorMessage = errorData.detail;
        } else if (errorData.detail) {
          errorMessage = JSON.stringify(errorData.detail);
        }
      } catch {
        // ignore parse errors
      }
      throw new Error(errorMessage);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return {} as T;
    }
    return (await response.json()) as T;
  }
}

// Экспортируем экземпляр клиента по умолчанию
export const apiClient = new ApiClient();

// Экспортируем функции-хелперы для удобства
export const api = {
  get: <T>(endpoint: string, options?: ApiOptions) => apiClient.get<T>(endpoint, options),
  post: <T>(endpoint: string, data?: unknown, customOptions?: ApiOptions) =>
    apiClient.post<T>(endpoint, data, customOptions),
  put: <T>(endpoint: string, data?: unknown, options?: ApiOptions) => 
    apiClient.put<T>(endpoint, data, options),
  patch: <T>(endpoint: string, data?: unknown, options?: ApiOptions) =>
    apiClient.patch<T>(endpoint, data, options),
  delete: <T>(endpoint: string, options?: ApiOptions) => 
    apiClient.delete<T>(endpoint, options),
  upload: <T>(endpoint: string, formData: FormData, options?: ApiOptions) =>
    apiClient.upload<T>(endpoint, formData, options),
};


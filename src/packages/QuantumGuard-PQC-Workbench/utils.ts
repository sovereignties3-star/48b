
export const generateUniqueId = (prefix: string = 'id') => `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

export const mockApiCall = <T,>(data: T, delay: number = 1500, success: boolean = true): Promise<T> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (success) {
        resolve(data);
      } else {
        reject(new Error('Mock API Error: Operation failed as simulated.'));
      }
    }, delay);
  });
};
